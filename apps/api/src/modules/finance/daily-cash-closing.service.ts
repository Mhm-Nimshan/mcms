import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { DailyCashClosing, PaymentStatus } from "@prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";
import { CreateDailyCashClosingDto } from "./dto/create-daily-cash-closing.dto";
import { endOfDateOnly, toDateOnly } from "./utils/date-only.util";

@Injectable()
export class DailyCashClosingService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Closes the CASH account for one calendar day: computes opening balance
   * (from the previous closing, or 0), totals receipts/payments touching
   * CASH that day, derives the closing balance, and locks the day —
   * `CashTransactionsService.assertDateNotLocked` then refuses any further
   * postings dated on or before this day once `isLocked` is set here.
   */
  async create(mosqueId: string, dto: CreateDailyCashClosingDto, closedById: string) {
    const date = toDateOnly(dto.date);

    return this.prisma.client.$transaction(async (tx) => {
      const existing = await tx.dailyCashClosing.findUnique({
        where: { mosqueId_date: { mosqueId, date } },
      });
      if (existing) {
        throw new ConflictException("This date is already closed");
      }

      const cashAccount = await tx.account.findFirst({ where: { mosqueId, code: "CASH" } });
      if (!cashAccount) {
        throw new NotFoundException(
          'No account with code "CASH" found for this mosque; set up the chart of accounts first',
        );
      }

      const priorClosing = await tx.dailyCashClosing.findFirst({
        where: { mosqueId, date: { lt: date } },
        orderBy: { date: "desc" },
      });
      const openingBalance = priorClosing ? priorClosing.closingBalance.toNumber() : 0;

      const dayStart = date;
      const dayEnd = endOfDateOnly(date);

      const [receiptsAgg, paymentsAgg] = await Promise.all([
        tx.cashTransaction.aggregate({
          _sum: { amount: true },
          where: {
            mosqueId,
            debitAccountId: cashAccount.id,
            status: { not: PaymentStatus.CANCELLED },
            date: { gte: dayStart, lte: dayEnd },
          },
        }),
        tx.cashTransaction.aggregate({
          _sum: { amount: true },
          where: {
            mosqueId,
            creditAccountId: cashAccount.id,
            status: { not: PaymentStatus.CANCELLED },
            date: { gte: dayStart, lte: dayEnd },
          },
        }),
      ]);

      const totalReceipts = receiptsAgg._sum.amount?.toNumber() ?? 0;
      const totalPayments = paymentsAgg._sum.amount?.toNumber() ?? 0;
      const closingBalance = openingBalance + totalReceipts - totalPayments;

      const closing = await tx.dailyCashClosing.create({
        data: {
          mosqueId,
          date,
          openingBalance,
          totalReceipts,
          totalPayments,
          closingBalance,
          isLocked: true,
          notes: dto.notes,
          closedById,
        },
      });

      return this.toDto(closing);
    });
  }

  async list(mosqueId: string, filters: { from?: Date; to?: Date }) {
    const closings = await this.prisma.client.dailyCashClosing.findMany({
      where: {
        mosqueId,
        ...(filters.from || filters.to
          ? {
              date: {
                ...(filters.from ? { gte: toDateOnly(filters.from) } : {}),
                ...(filters.to ? { lte: toDateOnly(filters.to) } : {}),
              },
            }
          : {}),
      },
      orderBy: { date: "desc" },
    });
    return closings.map((c) => this.toDto(c));
  }

  async findByDate(mosqueId: string, date: Date) {
    const closing = await this.prisma.client.dailyCashClosing.findUnique({
      where: { mosqueId_date: { mosqueId, date: toDateOnly(date) } },
    });
    if (!closing) throw new NotFoundException("No cash closing recorded for this date");
    return this.toDto(closing);
  }

  private toDto(c: DailyCashClosing) {
    return {
      id: c.id,
      mosqueId: c.mosqueId,
      date: c.date,
      openingBalance: c.openingBalance.toNumber(),
      totalReceipts: c.totalReceipts.toNumber(),
      totalPayments: c.totalPayments.toNumber(),
      closingBalance: c.closingBalance.toNumber(),
      isLocked: c.isLocked,
      notes: c.notes,
      closedById: c.closedById,
      createdAt: c.createdAt,
    };
  }
}
