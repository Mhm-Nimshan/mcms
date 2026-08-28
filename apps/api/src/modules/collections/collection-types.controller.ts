import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { RolesGuard } from "../auth/guards/roles.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { resolveMosqueId } from "../../common/tenancy/resolve-mosque-id.util";
import { CollectionTypesService } from "./collection-types.service";
import { CreateCollectionTypeDto } from "./dto/create-collection-type.dto";
import { UpdateCollectionTypeDto } from "./dto/update-collection-type.dto";

@Controller("collections/types")
@UseGuards(RolesGuard)
export class CollectionTypesController {
  constructor(private readonly collectionTypes: CollectionTypesService) {}

  @Get()
  @Roles(
    Role.SUPER_ADMIN,
    Role.MOSQUE_ADMIN,
    Role.REGISTRATION_OFFICER,
    Role.FINANCE_OFFICER,
    Role.VIEWER,
  )
  list(@CurrentUser() user: AuthenticatedUser, @Query("mosqueId") mosqueId?: string) {
    return this.collectionTypes.list(resolveMosqueId(user, mosqueId));
  }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCollectionTypeDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.collectionTypes.create(resolveMosqueId(user, mosqueId), dto);
  }

  @Patch(":id")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() dto: UpdateCollectionTypeDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.collectionTypes.update(resolveMosqueId(user, mosqueId), id, dto);
  }
}
