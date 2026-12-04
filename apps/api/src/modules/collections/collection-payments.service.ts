import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PaymentMethod, PaymentStatus, Prisma, Role } from "@prisma/client";
import { AUDIT_ACTIONS } from "@mcms/shared";
import { ExtendedTransactionClient, PrismaService } from "../../common/prisma/prisma.service";
import { SequenceService } from "../../common/prisma/sequence.service";
import { AuditService } from "../audit/audit.service";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { toDateOnly } from "../finance/utils/date-only.util";
import { CancelCollectionPaymentDto } from "./dto/cancel-collection-payment.dto";
import { CreateCollectionPaymentDto } from "./dto/create-collection-payment.dto";
import { UpdateCollectionPaymentDto } from "./dto/update-collection-payment.dto";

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
    private readonly audit: AuditService,
  ) {}

  /** A closed-and-locked cash-book day rejects edits, except from SUPER_ADMIN. */
  private async assertDayEditable(
    tx: ExtendedTransactionClient,
    mosqueId: string,
    date: Date,
    actingUser: AuthenticatedUser,
  ): Promise<void> {
    if (actingUser.role === Role.SUPER_ADMIN) return;
    const closing = await tx.dailyCashClosing.findUnique({
      where: { mosqueId_date: { mosqueId, date: toDateOnly(date) } },
    });
    if (closing?.isLocked) {
      throw new ConflictException(
        "This date's cash book is closed and locked; only a Super Admin can edit entries on it",
      );
    }
  }

  /**
   * Admin correction of a COMPLETED payment (amount, type, method, date,
   * notes). The auto-posted ledger entry, if any, is updated in the same
   * transaction so payment and cash book can never disagree, and the change
   * is audited with before/after values. The receipt number is kept.
   */
  async update(
    mosqueId: string,
    id: string,
    dto: UpdateCollectionPaymentDto,
    actingUser: AuthenticatedUser,
  ) {
    return this.prisma.client.$transaction(async (tx) => {
      const payment = await tx.collectionPayment.findFirst({
        where: { id, mosqueId },
        include: { receipt: true, collectionType: true },
      });
      if (!payment) throw new NotFoundException("Collection payment not found");
      if (payment.status !== PaymentStatus.COMPLETED) {
        throw new BadRequestException(
          `Only COMPLETED payments can be edited (current status: ${payment.status})`,
        );
      }

      const collectionType = dto.collectionTypeId
        ? await tx.collectionType.findFirst({ where: { id: dto.collectionTypeId, mosqueId } })
        : payment.collectionType;
      if (!collectionType) throw new NotFoundException("Collection type not found");

      const newPaidAt = dto.paidAt ?? payment.paidAt;
      await this.assertDayEditable(tx, mosqueId, payment.paidAt, actingUser);
      if (dto.paidAt) await this.assertDayEditable(tx, mosqueId, newPaidAt, actingUser);

      const newMethod = dto.paymentMethod ?? payment.paymentMethod;
      const newAmount = dto.amount ?? payment.amount.toNumber();

      await tx.collectionPayment.update({
        where: { id },
        data: {
          collectionTypeId: collectionType.id,
          amount: newAmount,
          paymentMethod: newMethod,
          paidAt: newPaidAt,
          ...(dto.notes !== undefined ? { notes: dto.notes.trim() || null } : {}),
        },
      });

      // Keep the auto-posted double-entry in step with the payment.
      const ledgerEntry = await tx.cashTransaction.findFirst({
        where: { collectionPaymentId: id, status: PaymentStatus.COMPLETED, reversalOfId: null },
      });
      if (ledgerEntry) {
        const cashAccount = await tx.account.findFirst({
          where: { mosqueId, code: newMethod === PaymentMethod.CASH ? "CASH" : "BANK" },
        });
        await tx.cashTransaction.update({
          where: { id: ledgerEntry.id },
          data: {
            amount: newAmount,
            date: newPaidAt,
            debitAccountId: cashAccount?.id ?? ledgerEntry.debitAccountId,
            creditAccountId: collectionType.defaultIncomeAccountId ?? ledgerEntry.creditAccountId,
            description: `Collection: ${collectionType.name} (${payment.receipt?.receiptNumber ?? id})`,
          },
        });
      }

      const full = await tx.collectionPayment.findUnique({
        where: { id },
        include: { collectionType: true, receipt: true, family: true, person: true },
      });

      await this.audit.record(
        {
          mosqueId,
          actorId: actingUser.userId,
          action: AUDIT_ACTIONS.UPDATE,
          entityType: "CollectionPayment",
          entityId: id,
          beforeState: {
            collectionTypeId: payment.collectionTypeId,
            amount: payment.amount.toNumber(),
            paymentMethod: payment.paymentMethod,
            paidAt: payment.paidAt,
            notes: payment.notes,
          },
          afterState: {
            collectionTypeId: full!.collectionTypeId,
            amount: full!.amount.toNumber(),
            paymentMethod: full!.paymentMethod,
            paidAt: full!.paidAt,
            notes: full!.notes,
          },
        },
        tx,
      );

      return withNumericAmount(full!);
    });
  }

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
