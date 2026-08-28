import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { RolesGuard } from "../auth/guards/roles.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { resolveMosqueId } from "../../common/tenancy/resolve-mosque-id.util";
import { EducationService } from "./education.service";
import { CreateEducationRequirementDto } from "./dto/create-education-requirement.dto";
import { UpdateEducationRequirementDto } from "./dto/update-education-requirement.dto";

@Controller("education-requirements")
@UseGuards(RolesGuard)
export class EducationController {
  constructor(private readonly education: EducationService) {}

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
    return this.education.list(resolveMosqueId(user, mosqueId), { familyId });
  }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateEducationRequirementDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.education.create(resolveMosqueId(user, mosqueId), dto);
  }

  @Patch(":id")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() dto: UpdateEducationRequirementDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.education.update(resolveMosqueId(user, mosqueId), id, dto);
  }

  @Delete(":id")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.education.remove(resolveMosqueId(user, mosqueId), id);
  }
}
