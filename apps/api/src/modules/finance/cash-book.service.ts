import { Injectable, NotFoundException } from "@nestjs/common";
import { AccountType, PaymentStatus, Prisma } from "@prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";

export interface CashBookOptions {
  /** Defaults to "CASH" — the mosque's main cash-on-hand account. */
  accountCode?: string;
  from?: Date;
  to?: Date;
}

export interface SummaryOptions {
  from: Date;
  to: Date;
}

@Injectable()
export class CashBookService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Real-time cash-book for one account (default "CASH"): every non
   * -cancelled transaction touching it, in date order, with a running
   * balance. REVERSED entries are intentionally included — the reversing
   * entry is what nets them out, so excluding the original would double
   * -count the reversal's effect.
   */
  async getCashBook(mosqueId: string, opts: CashBookOptions) {
    const code = opts.accountCode ?? "CASH";
    const account = await this.prisma.client.account.findFirst({
      where: { mosqueId, code },
    });
    if (!account) {
      throw new NotFoundException(`Account with code "${code}" not found for this mosque`);
    }

    const where: Prisma.CashTransactionWhereInput = {
      mosqueId,
      status: { not: PaymentStatus.CANCELLED },
      OR: [{ debitAccountId: account.id }, { creditAccountId: account.id }],
      ...(opts.from || opts.to
        ? {
            date: {
              ...(opts.from ? { gte: opts.from } : {}),
              ...(opts.to ? { lte: opts.to } : {}),
            },
          }
        : {}),
    };

    const transactions = await this.prisma.client.cashTransaction.findMany({
      where,
      orderBy: { date: "asc" },
      include: { debitAccount: true, creditAccount: true },
    });

    // Opening balance: the closingBalance of the most recent prior daily
    // closing before `from`, if one exists; otherwise 0 (no recorded
    // history yet for this account/mosque).
    let openingBalance = 0;
    if (opts.from) {
      const priorClosing = await this.prisma.client.dailyCashClosing.findFirst({
        where: { mosqueId, date: { lt: opts.from } },
        orderBy: { date: "desc" },
      });
      if (priorClosing) openingBalance = priorClosing.closingBalance.toNumber();
    }

    let runningBalance = openingBalance;
    const entries = transactions.map((t) => {
      const amount = t.amount.toNumber();
      // A debit to THIS account increases its balance (money in); a
      // credit decreases it (money out) — standard for an ASSET account.
      const isDebit = t.debitAccountId === account.id;
      runningBalance += isDebit ? amount : -amount;
      return {
        id: t.id,
        date: t.date,
        description: t.description,
        debitAccountId: t.debitAccountId,
        debitAccount: t.debitAccount,
        creditAccountId: t.creditAccountId,
        creditAccount: t.creditAccount,
        amount,
        direction: isDebit ? ("DEBIT" as const) : ("CREDIT" as const),
        status: t.status,
        isInternalTransfer: t.isInternalTransfer,
        runningBalance,
      };
    });

    return {
      account,
      openingBalance,
      entries,
      closingBalance: runningBalance,
    };
  }

  /**
   * Income/expense/net-surplus for a date range. Internal bank<->cash
   * transfers (isInternalTransfer === true) are excluded, per spec, so
   * moving money between the mosque's own accounts never shows up as
   * income or expense.
   */
  async getSummary(mosqueId: string, opts: SummaryOptions) {
    const [incomeAgg, expenseAgg] = await Promise.all([
      this.prisma.client.cashTransaction.aggregate({
        _sum: { amount: true },
        where: {
          mosqueId,
          // Strictly COMPLETED, not just "not CANCELLED": a REVERSED
          // transaction's original leg must drop out of this sum entirely,
          // since (unlike the cash-book, which nets both legs of a
          // reversal against the same account) this aggregation only ever
          // looks at one side — the credit leg — so a reversed original
          // would otherwise keep counting as income forever.
          status: PaymentStatus.COMPLETED,
          isInternalTransfer: false,
          date: { gte: opts.from, lte: opts.to },
          creditAccount: { type: AccountType.INCOME },
        },
      }),
      this.prisma.client.cashTransaction.aggregate({
        _sum: { amount: true },
        where: {
          mosqueId,
          status: PaymentStatus.COMPLETED,
          isInternalTransfer: false,
          date: { gte: opts.from, lte: opts.to },
          debitAccount: { type: AccountType.EXPENSE },
        },
      }),
    ]);

    const totalIncome = incomeAgg._sum.amount?.toNumber() ?? 0;
    const totalExpense = expenseAgg._sum.amount?.toNumber() ?? 0;

    return {
      totalIncome,
      totalExpense,
      netSurplus: totalIncome - totalExpense,
    };
  }
}
