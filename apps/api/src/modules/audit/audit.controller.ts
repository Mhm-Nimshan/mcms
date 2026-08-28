import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { RolesGuard } from "../auth/guards/roles.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { resolveMosqueId } from "../../common/tenancy/resolve-mosque-id.util";
import { AuditService } from "./audit.service";
import { QueryAuditLogDto } from "./dto/query-audit-log.dto";

/**
 * Read-only browsing of the audit trail. There is deliberately no write
 * endpoint here — `AuditService.record()` is called internally by other
 * services as they perform mutations, never directly from an HTTP request.
 */
@Controller("audit-logs")
@UseGuards(RolesGuard)
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN)
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() dto: QueryAuditLogDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.audit.list(resolveMosqueId(user, mosqueId), dto);
  }
}
