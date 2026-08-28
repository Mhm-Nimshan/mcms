import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { ExtendedTransactionClient, PrismaService } from "../../common/prisma/prisma.service";
import { QueryAuditLogDto } from "./dto/query-audit-log.dto";

export interface RecordAuditEventInput {
  mosqueId?: string | null;
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  beforeState?: unknown; // JSON-serializable
  afterState?: unknown; // JSON-serializable
  ipAddress?: string | null;
}

export interface AuditLogListResult {
  items: Array<
    Prisma.AuditLogGetPayload<{
      include: {
        actor: { select: { id: true; fullName: true; email: true; role: true } };
      };
    }>
  >;
  total: number;
  page: number;
  pageSize: number;
}

/** Undefined means "field omitted" to Prisma (leaves the column untouched /
 * unset on create); anything else — including `null` — is passed through as
 * the JSON value the caller asked to store. */
function toJsonInput(value: unknown): Prisma.InputJsonValue | undefined {
  if (value === undefined) return undefined;
  return value as Prisma.InputJsonValue;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Writes an audit event. Pass `tx` when this call must be part of an
   * existing transaction (e.g. the same transaction that performs the
   * mutation being audited) so the audit row and the mutation commit or
   * roll back together — omit it to write standalone via the default client.
   */
  record(input: RecordAuditEventInput, tx?: ExtendedTransactionClient) {
    const client = tx ?? this.prisma.client;
    return client.auditLog.create({
      data: {
        mosqueId: input.mosqueId ?? null,
        actorId: input.actorId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        beforeState: toJsonInput(input.beforeState),
        afterState: toJsonInput(input.afterState),
        ipAddress: input.ipAddress ?? null,
      },
    });
  }

  /** Paginated, tenant-scoped browsing of the audit trail for admins. */
  async list(mosqueId: string, filters: QueryAuditLogDto): Promise<AuditLogListResult> {
    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0 ? Math.min(filters.pageSize, 100) : 20;

    const where: Prisma.AuditLogWhereInput = {
      mosqueId,
      ...(filters.entityType && { entityType: filters.entityType }),
      ...(filters.entityId && { entityId: filters.entityId }),
      ...(filters.actorId && { actorId: filters.actorId }),
      ...((filters.from || filters.to) && {
        createdAt: {
          ...(filters.from && { gte: filters.from }),
          ...(filters.to && { lte: filters.to }),
        },
      }),
    };

    const [total, items] = await this.prisma.client.$transaction([
      this.prisma.client.auditLog.count({ where }),
      this.prisma.client.auditLog.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: "desc" },
        include: {
          actor: { select: { id: true, fullName: true, email: true, role: true } },
        },
      }),
    ]);

    return { items, total, page, pageSize };
  }
}
