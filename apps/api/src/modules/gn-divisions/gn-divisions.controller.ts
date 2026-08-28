import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { RolesGuard } from "../auth/guards/roles.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { resolveMosqueId } from "../../common/tenancy/resolve-mosque-id.util";
import { GnDivisionsService } from "./gn-divisions.service";
import { CreateGnDivisionDto } from "./dto/create-gn-division.dto";
import { UpdateGnDivisionDto } from "./dto/update-gn-division.dto";

@Controller("gn-divisions")
@UseGuards(RolesGuard)
export class GnDivisionsController {
  constructor(private readonly gnDivisions: GnDivisionsService) {}

  @Get()
  @Roles(
    Role.SUPER_ADMIN,
    Role.MOSQUE_ADMIN,
    Role.REGISTRATION_OFFICER,
    Role.FINANCE_OFFICER,
    Role.VIEWER,
  )
  list(@CurrentUser() user: AuthenticatedUser, @Query("mosqueId") mosqueId?: string) {
    return this.gnDivisions.list(resolveMosqueId(user, mosqueId));
  }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateGnDivisionDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.gnDivisions.create(resolveMosqueId(user, mosqueId), dto);
  }

  @Patch(":id")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() dto: UpdateGnDivisionDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.gnDivisions.update(resolveMosqueId(user, mosqueId), id, dto);
  }

  @Delete(":id")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.gnDivisions.remove(resolveMosqueId(user, mosqueId), id);
  }
}
