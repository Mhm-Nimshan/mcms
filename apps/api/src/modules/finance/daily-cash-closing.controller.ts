import { BadRequestException, Body, Controller, Get, Param, Post, Query, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { RolesGuard } from "../auth/guards/roles.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { resolveMosqueId } from "../../common/tenancy/resolve-mosque-id.util";
import { DailyCashClosingService } from "./daily-cash-closing.service";
import { CreateDailyCashClosingDto } from "./dto/create-daily-cash-closing.dto";

function parseDateParam(raw: string): Date {
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException(`"${raw}" is not a valid ISO date`);
  }
  return parsed;
}

@Controller("finance/daily-closings")
@UseGuards(RolesGuard)
export class DailyCashClosingController {
  constructor(private readonly closings: DailyCashClosingService) {}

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
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.closings.list(resolveMosqueId(user, mosqueId), {
      from: from ? parseDateParam(from) : undefined,
      to: to ? parseDateParam(to) : undefined,
    });
  }

  @Get(":date")
  @Roles(
    Role.SUPER_ADMIN,
    Role.MOSQUE_ADMIN,
    Role.REGISTRATION_OFFICER,
    Role.FINANCE_OFFICER,
    Role.VIEWER,
  )
  findByDate(
    @CurrentUser() user: AuthenticatedUser,
    @Param("date") date: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.closings.findByDate(resolveMosqueId(user, mosqueId), parseDateParam(date));
  }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.FINANCE_OFFICER)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateDailyCashClosingDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.closings.create(resolveMosqueId(user, mosqueId), dto, user.userId);
  }
}
