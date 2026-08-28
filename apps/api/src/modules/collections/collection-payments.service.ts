import { BadRequestException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PaymentMethod, PaymentStatus, Prisma } from "@prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";
import { SequenceService } from "../../common/prisma/sequence.service";
import { CancelCollectionPaymentDto } from "./dto/cancel-collection-payment.dto";
import { CreateCollectionPaymentDto } from "./dto/create-collection-payment.dto";

export interface ListCollectionPaymentsFilters {
  familyId?: string;
  personId?: string;
  status?: PaymentStatus;
  page?: number;
  pageSize?: number;
}

/** Strips the Prisma `Decimal` off `amount` in favour of a plain `number`,
 * preserving every other field (including nested relations) as-is — see the
 * module spec's note that Decimal fields must never cross the wire raw. */
function withNumericAmount<T extends { amount: Prisma.Decimal }>(
  row: T,
): Omit<T, "amount"> & { amount: number } {
  return { ...row, amount: row.amount.toNumber() };
}

@Injectable()
export class CollectionPaymentsService {
  private readonly logger = new Logger(CollectionPaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly sequence: SequenceService,
  ) {}

  /**
   * Records a payment, issues its serial receipt, and — only when the
   * collection type has a `defaultIncomeAccountId` configured — auto-posts
   * the matching double-entry CashTransaction. Missing chart-of-accounts
   * setup (no account row, or no `defaultIncomeAccountId`) never blocks
   * collecting the money; it just skips the ledger posting and logs a
   * warning, per the module spec.
   */
  async create(mosqueId: string, dto: CreateCollectionPaymentDto, collectedById: string) {
    return this.prisma.client.$transaction(async (tx) => {
      const collectionType = await tx.collectionType.findFirst({
        where: { id: dto.collectionTypeId, mosqueId },
      });
      if (!collectionType) throw new NotFoundException("Collection type not found");

      const payment = await tx.collectionPayment.create({
        data: {
          mosqueId,
          collectionTypeId: collectionType.id,
          familyId: dto.familyId,
          personId: dto.personId,
          amount: dto.amount,
          paymentMethod: dto.paymentMethod,
          paidAt: dto.paidAt ?? new Date(),
          notes: dto.notes,
          collectedById,
          status: PaymentStatus.COMPLETED,
        },
      });

      const year = new Date().getFullYear();
      const seq = await this.sequence.nextValue(tx, `MCR-${year}`);
      const receiptNumber = this.sequence.formatCode("MCR", year, seq);
      await tx.receipt.create({
        data: { receiptNumber, collectionPaymentId: payment.id },
      });

      if (collectionType.defaultIncomeAccountId) {
        const cashAccountCode = dto.paymentMethod === PaymentMethod.CASH ? "CASH" : "BANK";
        const cashAccount = await tx.account.findFirst({
          where: { mosqueId, code: cashAccountCode },
        });

        if (cashAccount) {
          await tx.cashTransaction.create({
            data: {
              mosqueId,
              debitAccountId: cashAccount.id,
              creditAccountId: collectionType.defaultIncomeAccountId,
              amount: payment.amount,
              description: `Collection: ${collectionType.name} (${receiptNumber})`,
              isInternalTransfer: false,
              collectionPaymentId: payment.id,
              createdById: collectedById,
              status: PaymentStatus.COMPLETED,
            },
          });
        } else {
          this.logger.warn(
            `Skipped ledger posting for collection payment ${payment.id}: no '${cashAccountCode}' account configured for mosque ${mosqueId}`,
          );
        }
      }

      const full = await tx.collectionPayment.findUnique({
        where: { id: payment.id },
        include: { receipt: true, collectionType: true },
      });
      return withNumericAmount(full!);
    });
  }

  async list(mosqueId: string, filters: ListCollectionPaymentsFilters) {
    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize = filters.pageSize && filters.pageSize > 0 ? Math.min(filters.pageSize, 100) : 20;

    const where: Prisma.CollectionPaymentWhereInput = {
      mosqueId,
      ...(filters.familyId ? { familyId: filters.familyId } : {}),
      ...(filters.personId ? { personId: filters.personId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
    };

    const [total, payments] = await this.prisma.client.$transaction([
      this.prisma.client.collectionPayment.count({ where }),
      this.prisma.client.collectionPayment.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { paidAt: "desc" },
        include: { collectionType: true, receipt: true },
      }),
    ]);

    return {
      items: payments.map((p) => withNumericAmount(p)),
      total,
      page,
      pageSize,
    };
  }

  async findByIdOrThrow(mosqueId: string, id: string) {
    const payment = await this.prisma.client.collectionPayment.findFirst({
      where: { id, mosqueId },
      include: { collectionType: true, receipt: true, family: true, person: true },
    });
    if (!payment) throw new NotFoundException("Collection payment not found");
    return withNumericAmount(payment);
  }

  /**
   * Never deletes the payment — flips it to CANCELLED in place. The one
   * thing that DOES need an actual counter-entry is the ledger: if a
   * CashTransaction was auto-posted for this payment, a reversing
   * CashTransaction (debit/credit swapped) is created and linked via
   * `reversalOfId`, and the original transaction is marked REVERSED — so
   * postings always net to zero instead of ever being deleted or edited.
   */
  async cancel(mosqueId: string, id: string, dto: CancelCollectionPaymentDto, cancelledById: string) {
    return this.prisma.client.$transaction(async (tx) => {
      const payment = await tx.collectionPayment.findFirst({ where: { id, mosqueId } });
      if (!payment) throw new NotFoundException("Collection payment not found");
      if (payment.status !== PaymentStatus.COMPLETED) {
        throw new BadRequestException(
          `Cannot cancel a payment with status ${payment.status} — only COMPLETED payments can be cancelled`,
        );
      }

      await tx.collectionPayment.update({
        where: { id },
        data: {
          status: PaymentStatus.CANCELLED,
          cancelledReason: dto.reason,
          cancelledAt: new Date(),
        },
      });

      const originalTx = await tx.cashTransaction.findFirst({
        where: { collectionPaymentId: id, status: PaymentStatus.COMPLETED },
      });

      if (originalTx) {
        await tx.cashTransaction.create({
          data: {
            mosqueId,
            debitAccountId: originalTx.creditAccountId,
            creditAccountId: originalTx.debitAccountId,
            amount: originalTx.amount,
            description: `Reversal of ${originalTx.description}`,
            isInternalTransfer: originalTx.isInternalTransfer,
            collectionPaymentId: id,
            createdById: cancelledById,
            status: PaymentStatus.COMPLETED,
            reversalOfId: originalTx.id,
          },
        });

        await tx.cashTransaction.update({
          where: { id: originalTx.id },
          data: { status: PaymentStatus.REVERSED },
        });
      }

      const full = await tx.collectionPayment.findUnique({
        where: { id },
        include: { collectionType: true, receipt: true, family: true, person: true },
      });
      return withNumericAmount(full!);
    });
  }

  /** Enough context (payment + collection type + family/person + collector)
   * to render a printable receipt, alongside the Receipt row itself. */
  async getReceipt(mosqueId: string, id: string) {
    const payment = await this.prisma.client.collectionPayment.findFirst({
      where: { id, mosqueId },
      include: {
        receipt: true,
        collectionType: true,
        family: true,
        person: true,
        collectedBy: true,
      },
    });
    if (!payment) throw new NotFoundException("Collection payment not found");
    if (!payment.receipt) throw new NotFoundException("Receipt not found for this payment");

    return {
      receiptNumber: payment.receipt.receiptNumber,
      issuedAt: payment.receipt.issuedAt,
      payment: {
        id: payment.id,
        amount: payment.amount.toNumber(),
        paymentMethod: payment.paymentMethod,
        status: payment.status,
        paidAt: payment.paidAt,
        notes: payment.notes,
      },
      collectionType: {
        id: payment.collectionType.id,
        name: payment.collectionType.name,
        code: payment.collectionType.code,
      },
      family: payment.family
        ? { id: payment.family.id, registrationCode: payment.family.registrationCode }
        : null,
      person: payment.person ? { id: payment.person.id, fullName: payment.person.fullName } : null,
      collectedBy: { id: payment.collectedBy.id, fullName: payment.collectedBy.fullName },
    };
  }
}
