import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { PaymentStatus, Prisma } from "@prisma/client";
import { ExtendedPrismaClient, ExtendedTransactionClient, PrismaService } from "../../common/prisma/prisma.service";
import { CreateCashTransactionDto } from "./dto/create-cash-transaction.dto";
import { toDateOnly } from "./utils/date-only.util";

type CashTransactionWithAccounts = Prisma.CashTransactionGetPayload<{
  include: { debitAccount: true; creditAccount: true };
}>;

export interface ListCashTransactionsFilters {
  accountId?: string;
  from?: Date;
  to?: Date;
  page?: number;
  pageSize?: number;
}

@Injectable()
export class CashTransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Throws ConflictException if `date`'s cash book is already closed &
   * locked for this mosque. Accepts either the top-level client or a
   * transaction's `tx` so callers running inside their own $transaction
   * (e.g. reverse()) can perform the check against a consistent snapshot.
   */
  async assertDateNotLocked(
    mosqueId: string,
    date: Date,
    client: ExtendedPrismaClient | ExtendedTransactionClient = this.prisma.client,
  ): Promise<void> {
    const closing = await client.dailyCashClosing.findUnique({
      where: { mosqueId_date: { mosqueId, date: toDateOnly(date) } },
    });
    if (closing?.isLocked) {
      throw new ConflictException(
        "This date's cash book is closed and locked; postings are no longer allowed",
      );
    }
  }

  async create(mosqueId: string, dto: CreateCashTransactionDto, createdById: string) {
    if (dto.debitAccountId === dto.creditAccountId) {
      throw new BadRequestException("debitAccountId and creditAccountId must be different accounts");
    }

    const date = dto.date ?? new Date();
    await this.assertDateNotLocked(mosqueId, date);

    const [debitAccount, creditAccount] = await Promise.all([
      this.prisma.client.account.findFirst({ where: { id: dto.debitAccountId, mosqueId } }),
      this.prisma.client.account.findFirst({ where: { id: dto.creditAccountId, mosqueId } }),
    ]);
    if (!debitAccount) throw new NotFoundException("Debit account not found");
    if (!creditAccount) throw new NotFoundException("Credit account not found");

    const created = await this.prisma.client.cashTransaction.create({
      data: {
        mosqueId,
        debitAccountId: dto.debitAccountId,
        creditAccountId: dto.creditAccountId,
        amount: dto.amount,
        date,
        description: dto.description,
        isInternalTransfer: dto.isInternalTransfer ?? false,
        createdById,
        status: PaymentStatus.COMPLETED,
      },
      include: { debitAccount: true, creditAccount: true },
    });

    return this.toDto(created);
  }

  async list(mosqueId: string, filters: ListCashTransactionsFilters) {
    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize = filters.pageSize && filters.pageSize > 0 ? Math.min(filters.pageSize, 100) : 20;

    const where: Prisma.CashTransactionWhereInput = {
      mosqueId,
      ...(filters.accountId
        ? { OR: [{ debitAccountId: filters.accountId }, { creditAccountId: filters.accountId }] }
        : {}),
      ...(filters.from || filters.to
        ? {
            date: {
              ...(filters.from ? { gte: filters.from } : {}),
              ...(filters.to ? { lte: filters.to } : {}),
            },
          }
        : {}),
    };

    const [total, transactions] = await this.prisma.client.$transaction([
      this.prisma.client.cashTransaction.count({ where }),
      this.prisma.client.cashTransaction.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { date: "desc" },
        include: { debitAccount: true, creditAccount: true },
      }),
    ]);

    return {
      items: transactions.map((t) => this.toDto(t)),
      total,
      page,
      pageSize,
    };
  }

  /**
   * Never deletes. Creates a brand-new offsetting entry (debit/credit
   * swapped from the original) and flags the original as REVERSED.
   *
   * The reversal is dated "today" (it's a new posting happening now), so
   * the lock check below is against TODAY's cash book, not the original
   * transaction's date. Reversing doesn't retroactively rewrite an already
   * -closed day's frozen totals in DailyCashClosing — it just posts a new,
   * independent entry that nets the original out going forward. If today
   * itself happens to be locked, the reversal has to wait like any other
   * manual posting would.
   */
  async reverse(mosqueId: string, id: string, reversedById: string) {
    try {
      return await this.prisma.client.$transaction(async (tx) => {
        const original = await tx.cashTransaction.findFirst({ where: { id, mosqueId } });
        if (!original) throw new NotFoundException("Cash transaction not found");
        if (original.status !== PaymentStatus.COMPLETED) {
          throw new BadRequestException(
            `Only COMPLETED transactions can be reversed (current status: ${original.status})`,
          );
        }

        const reversalDate = new Date();
        await this.assertDateNotLocked(mosqueId, reversalDate, tx);

        const reversal = await tx.cashTransaction.create({
          data: {
            mosqueId,
            debitAccountId: original.creditAccountId,
            creditAccountId: original.debitAccountId,
            amount: original.amount,
            date: reversalDate,
            description: `Reversal of: ${original.description}`,
            isInternalTransfer: original.isInternalTransfer,
            reversalOfId: original.id,
            createdById: reversedById,
            status: PaymentStatus.COMPLETED,
          },
          include: { debitAccount: true, creditAccount: true },
        });

        await tx.cashTransaction.update({
          where: { id: original.id },
          data: { status: PaymentStatus.REVERSED },
        });

        return this.toDto(reversal);
      });
    } catch (err) {
      // Defense-in-depth against a race between two concurrent reversal
      // requests for the same original transaction: the status check above
      // can't fully prevent it under READ COMMITTED, but the schema's
      // `reversalOfId @unique` constraint does, surfacing as P2002 here.
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new ConflictException("This transaction has already been reversed");
      }
      throw err;
    }
  }

  private toDto(t: CashTransactionWithAccounts) {
    return {
      id: t.id,
      mosqueId: t.mosqueId,
      debitAccountId: t.debitAccountId,
      debitAccount: t.debitAccount,
      creditAccountId: t.creditAccountId,
      creditAccount: t.creditAccount,
      amount: t.amount.toNumber(),
      date: t.date,
      description: t.description,
      isInternalTransfer: t.isInternalTransfer,
      collectionPaymentId: t.collectionPaymentId,
      status: t.status,
      reversalOfId: t.reversalOfId,
      createdById: t.createdById,
      createdAt: t.createdAt,
    };
  }
}
