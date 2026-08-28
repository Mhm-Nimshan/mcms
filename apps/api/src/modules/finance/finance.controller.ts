import { BadRequestException, Controller, Get, Query, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { RolesGuard } from "../auth/guards/roles.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { resolveMosqueId } from "../../common/tenancy/resolve-mosque-id.util";
import { CashBookService } from "./cash-book.service";

const ALL_ROLES = [
  Role.SUPER_ADMIN,
  Role.MOSQUE_ADMIN,
  Role.REGISTRATION_OFFICER,
  Role.FINANCE_OFFICER,
  Role.VIEWER,
] as const;

@Controller("finance")
@UseGuards(RolesGuard)
export class FinanceController {
  constructor(private readonly cashBook: CashBookService) {}

  @Get("cash-book")
  @Roles(...ALL_ROLES)
  getCashBook(
    @CurrentUser() user: AuthenticatedUser,
    @Query("accountCode") accountCode?: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.cashBook.getCashBook(resolveMosqueId(user, mosqueId), {
      accountCode,
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
    });
  }

  @Get("summary")
  @Roles(...ALL_ROLES)
  getSummary(
    @CurrentUser() user: AuthenticatedUser,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    if (!from || !to) {
      throw new BadRequestException("Both `from` and `to` query params are required");
    }
    return this.cashBook.getSummary(resolveMosqueId(user, mosqueId), {
      from: new Date(from),
      to: new Date(to),
    });
  }
}
