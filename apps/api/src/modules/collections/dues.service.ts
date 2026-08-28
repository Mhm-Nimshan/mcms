import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";
import { UpsertDuesPledgeDto } from "./dto/upsert-dues-pledge.dto";

function startOfMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

function withNumericAmount<T extends { monthlyAmount: Prisma.Decimal }>(
  row: T,
): Omit<T, "monthlyAmount"> & { monthlyAmount: number } {
  return { ...row, monthlyAmount: row.monthlyAmount.toNumber() };
}

export type DuesMonthStatus = "PENDING" | "PARTIAL" | "PAID" | "OVERPAID" | "NOT_APPLICABLE";

export interface DuesMonthEntry {
  month: number;
  expected: number;
  paid: number;
  status: DuesMonthStatus;
}

export interface DuesLedgerRow {
  familyId: string;
  registrationCode: string;
  headName: string | null;
  monthlyAmount: number;
  effectiveFrom: Date;
  isActive: boolean;
  months: DuesMonthEntry[];
  yearExpected: number;
  yearPaid: number;
  yearPending: number;
}

/**
 * "Palli Vari"-style recurring dues: a family's standing monthly commitment
 * for a collection type, and the paid-vs-pending picture derived by
 * comparing it against CollectionPayment rows month by month.
 */
@Injectable()
export class DuesService {
  constructor(private readonly prisma: PrismaService) {}

  async upsertPledge(mosqueId: string, dto: UpsertDuesPledgeDto) {
    const family = await this.prisma.client.family.findFirst({
      where: { id: dto.familyId, mosqueId },
      select: { id: true },
    });
    if (!family) throw new NotFoundException("Family not found");

    const collectionType = await this.prisma.client.collectionType.findFirst({
      where: { id: dto.collectionTypeId, mosqueId },
      select: { id: true },
    });
    if (!collectionType) throw new NotFoundException("Collection type not found");

    const pledge = await this.prisma.client.familyDuesPledge.upsert({
      where: {
        familyId_collectionTypeId: { familyId: dto.familyId, collectionTypeId: dto.collectionTypeId },
      },
      update: {
        monthlyAmount: dto.monthlyAmount,
        ...(dto.effectiveFrom ? { effectiveFrom: startOfMonth(dto.effectiveFrom) } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
      create: {
        mosqueId,
        familyId: dto.familyId,
        collectionTypeId: dto.collectionTypeId,
        monthlyAmount: dto.monthlyAmount,
        effectiveFrom: startOfMonth(dto.effectiveFrom ?? new Date()),
        isActive: dto.isActive ?? true,
      },
      include: { collectionType: true },
    });

    return withNumericAmount(pledge);
  }

  async listPledgesForFamily(mosqueId: string, familyId: string) {
    const pledges = await this.prisma.client.familyDuesPledge.findMany({
      where: { mosqueId, familyId },
      include: { collectionType: true },
      orderBy: { createdAt: "asc" },
    });
    return pledges.map(withNumericAmount);
  }

  /**
   * One row per family with a pledge for this collection type, with a
   * 12-entry paid/expected breakdown for `year`. Pass `familyId` to scope to
   * a single family (the family profile's Dues tab); omit it for the
   * mosque-wide dues report.
   */
  async getLedger(
    mosqueId: string,
    opts: { collectionTypeId: string; year: number; familyId?: string },
  ): Promise<DuesLedgerRow[]> {
    const collectionType = await this.prisma.client.collectionType.findFirst({
      where: { id: opts.collectionTypeId, mosqueId },
      select: { id: true },
    });
    if (!collectionType) throw new NotFoundException("Collection type not found");

    const pledges = await this.prisma.client.familyDuesPledge.findMany({
      where: {
        mosqueId,
        collectionTypeId: opts.collectionTypeId,
        ...(opts.familyId ? { familyId: opts.familyId } : {}),
      },
      include: {
        family: {
          select: {
            id: true,
            registrationCode: true,
            members: {
              where: { isHead: true, isCurrent: true },
              include: { person: { select: { fullName: true } } },
              take: 1,
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });
    if (pledges.length === 0) return [];

    const familyIds = pledges.map((p) => p.familyId);
    const yearStart = new Date(Date.UTC(opts.year, 0, 1));
    const yearEnd = new Date(Date.UTC(opts.year + 1, 0, 1));

    const payments = await this.prisma.client.collectionPayment.findMany({
      where: {
        mosqueId,
        collectionTypeId: opts.collectionTypeId,
        familyId: { in: familyIds },
        status: "COMPLETED",
        paidAt: { gte: yearStart, lt: yearEnd },
      },
      select: { familyId: true, amount: true, paidAt: true },
    });

    const paidByFamily = new Map<string, number[]>();
    for (const id of familyIds) paidByFamily.set(id, Array(12).fill(0));
    for (const payment of payments) {
      if (!payment.familyId) continue;
      const months = paidByFamily.get(payment.familyId);
      if (months) months[payment.paidAt.getUTCMonth()] += payment.amount.toNumber();
    }

    return pledges.map((pledge) => {
      const paid = paidByFamily.get(pledge.familyId) ?? Array(12).fill(0);
      const effectiveYear = pledge.effectiveFrom.getUTCFullYear();
      const effectiveMonthIndex = pledge.effectiveFrom.getUTCMonth();
      const monthlyAmount = pledge.monthlyAmount.toNumber();

      const months: DuesMonthEntry[] = Array.from({ length: 12 }, (_, i) => {
        const applicable =
          pledge.isActive &&
          (effectiveYear < opts.year || (effectiveYear === opts.year && effectiveMonthIndex <= i));
        const expected = applicable ? monthlyAmount : 0;
        const paidAmount = paid[i];
        let status: DuesMonthStatus;
        if (!applicable) status = "NOT_APPLICABLE";
        else if (paidAmount <= 0) status = "PENDING";
        else if (paidAmount < expected) status = "PARTIAL";
        else if (paidAmount > expected) status = "OVERPAID";
        else status = "PAID";
        return { month: i + 1, expected, paid: paidAmount, status };
      });

      const yearExpected = months.reduce((sum, m) => sum + m.expected, 0);
      const yearPaid = months.reduce((sum, m) => sum + m.paid, 0);

      return {
        familyId: pledge.familyId,
        registrationCode: pledge.family.registrationCode,
        headName: pledge.family.members[0]?.person.fullName ?? null,
        monthlyAmount,
        effectiveFrom: pledge.effectiveFrom,
        isActive: pledge.isActive,
        months,
        yearExpected,
        yearPaid,
        yearPending: Math.max(0, yearExpected - yearPaid),
      };
    });
  }
}
