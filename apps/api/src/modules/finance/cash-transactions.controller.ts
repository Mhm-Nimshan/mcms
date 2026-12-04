import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { RolesGuard } from "../auth/guards/roles.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { resolveMosqueId } from "../../common/tenancy/resolve-mosque-id.util";
import { CashTransactionsService } from "./cash-transactions.service";
import { CreateCashTransactionDto } from "./dto/create-cash-transaction.dto";
import { UpdateCashTransactionDto } from "./dto/update-cash-transaction.dto";

@Controller("finance/cash-transactions")
@UseGuards(RolesGuard)
export class CashTransactionsController {
  constructor(private readonly cashTransactions: CashTransactionsService) {}

  @Get()
  @Roles(
    Role.SUPER_ADMIN,
    Role.MOSQUE_ADMIN,
    Role.REGISTRATION_OFFICER,
    Role.FINANCE_OFFICER,
    Role.VIEWER,
  )
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query("accountId") accountId?: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.cashTransactions.list(resolveMosqueId(user, mosqueId), {
      accountId,
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.FINANCE_OFFICER)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCashTransactionDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.cashTransactions.create(resolveMosqueId(user, mosqueId), dto, user.userId);
  }

  /** Admin correction of a manual transaction (audited, day-lock enforced). */
  @Patch(":id")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() dto: UpdateCashTransactionDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.cashTransactions.update(resolveMosqueId(user, mosqueId), id, dto, user);
  }

  @Post(":id/reverse")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.FINANCE_OFFICER)
  reverse(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.cashTransactions.reverse(resolveMosqueId(user, mosqueId), id, user.userId);
  }
}
