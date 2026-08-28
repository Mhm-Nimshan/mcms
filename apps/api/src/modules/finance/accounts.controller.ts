import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { RolesGuard } from "../auth/guards/roles.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { resolveMosqueId } from "../../common/tenancy/resolve-mosque-id.util";
import { AccountsService } from "./accounts.service";
import { CreateAccountDto } from "./dto/create-account.dto";
import { UpdateAccountDto } from "./dto/update-account.dto";

@Controller("finance/accounts")
@UseGuards(RolesGuard)
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Get()
  @Roles(
    Role.SUPER_ADMIN,
    Role.MOSQUE_ADMIN,
    Role.REGISTRATION_OFFICER,
    Role.FINANCE_OFFICER,
    Role.VIEWER,
  )
  list(@CurrentUser() user: AuthenticatedUser, @Query("mosqueId") mosqueId?: string) {
    return this.accounts.list(resolveMosqueId(user, mosqueId));
  }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.FINANCE_OFFICER)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateAccountDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.accounts.create(resolveMosqueId(user, mosqueId), dto);
  }

  @Patch(":id")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.FINANCE_OFFICER)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() dto: UpdateAccountDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.accounts.update(resolveMosqueId(user, mosqueId), id, dto);
  }
}
