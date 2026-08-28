import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { RolesGuard } from "../auth/guards/roles.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { resolveMosqueId } from "../../common/tenancy/resolve-mosque-id.util";
import { WelfareService } from "./welfare.service";
import { CreateWelfareRecordDto } from "./dto/create-welfare-record.dto";
import { UpdateWelfareRecordDto } from "./dto/update-welfare-record.dto";

@Controller("welfare-records")
@UseGuards(RolesGuard)
export class WelfareController {
  constructor(private readonly welfare: WelfareService) {}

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
    @Query("familyId") familyId?: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.welfare.list(resolveMosqueId(user, mosqueId), { familyId });
  }

  @Get(":id")
  @Roles(
    Role.SUPER_ADMIN,
    Role.MOSQUE_ADMIN,
    Role.REGISTRATION_OFFICER,
    Role.FINANCE_OFFICER,
    Role.VIEWER,
  )
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.welfare.findByIdOrThrow(resolveMosqueId(user, mosqueId), id);
  }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateWelfareRecordDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.welfare.create(resolveMosqueId(user, mosqueId), dto);
  }

  @Patch(":id")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() dto: UpdateWelfareRecordDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.welfare.update(resolveMosqueId(user, mosqueId), id, dto);
  }
}
