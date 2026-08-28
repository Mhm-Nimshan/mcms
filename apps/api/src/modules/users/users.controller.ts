import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { RolesGuard } from "../auth/guards/roles.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { resolveMosqueId } from "../../common/tenancy/resolve-mosque-id.util";
import { UsersService } from "./users.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";

/**
 * Admin-facing management of users (list/create/update). Authentication
 * itself (login/refresh) lives in AuthModule, which depends on the parts of
 * UsersService defined alongside this controller in users.service.ts.
 */
@Controller("users")
@UseGuards(RolesGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN)
  list(@CurrentUser() user: AuthenticatedUser, @Query("mosqueId") mosqueId?: string) {
    return this.users.list(resolveMosqueId(user, mosqueId));
  }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN)
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateUserDto) {
    const mosqueId = resolveMosqueId(user, dto.mosqueId);
    return this.users.create({ ...dto, mosqueId });
  }

  @Patch(":id")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN)
  update(@Param("id") id: string, @Body() dto: UpdateUserDto) {
    return this.users.update(id, dto);
  }
}
