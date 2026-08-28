import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { RolesGuard } from "../auth/guards/roles.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { resolveMosqueId } from "../../common/tenancy/resolve-mosque-id.util";
import { PersonsService } from "./persons.service";
import { CreatePersonDto } from "./dto/create-person.dto";
import { UpdatePersonDto } from "./dto/update-person.dto";
import { SearchDuplicateDto } from "./dto/search-duplicate.dto";

@Controller("persons")
@UseGuards(RolesGuard)
export class PersonsController {
  constructor(private readonly persons: PersonsService) {}

  @Get("search-duplicate")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER)
  searchDuplicate(
    @CurrentUser() user: AuthenticatedUser,
    @Query() dto: SearchDuplicateDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.persons.searchDuplicate(resolveMosqueId(user, mosqueId), dto);
  }

  @Get(":id")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER, Role.FINANCE_OFFICER, Role.VIEWER)
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.persons.findByIdOrThrow(resolveMosqueId(user, mosqueId), id);
  }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePersonDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.persons.create(resolveMosqueId(user, mosqueId), dto);
  }

  @Patch(":id")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() dto: UpdatePersonDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.persons.update(resolveMosqueId(user, mosqueId), id, dto);
  }
}
