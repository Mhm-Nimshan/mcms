import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { Role } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { RolesGuard } from "../auth/guards/roles.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { MosquesService } from "./mosques.service";
import { CreateMosqueDto } from "./dto/create-mosque.dto";
import { UpdateMosqueDto } from "./dto/update-mosque.dto";

/** A MOSQUE_ADMIN may only view/edit their own mosque; SUPER_ADMIN may act on any. */
function assertCanAccessMosque(user: AuthenticatedUser, id: string): void {
  if (user.role === Role.SUPER_ADMIN) return;
  if (user.role === Role.MOSQUE_ADMIN && user.mosqueId === id) return;
  throw new ForbiddenException("You may only view or edit your own mosque");
}

@Controller("mosques")
@UseGuards(RolesGuard)
export class MosquesController {
  constructor(private readonly mosques: MosquesService) {}

  @Get()
  @Roles(Role.SUPER_ADMIN)
  list() {
    return this.mosques.list();
  }

  @Post()
  @Roles(Role.SUPER_ADMIN)
  create(@Body() dto: CreateMosqueDto) {
    return this.mosques.create(dto);
  }

  @Get(":id")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN)
  findOne(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string) {
    assertCanAccessMosque(user, id);
    return this.mosques.findById(id);
  }

  @Patch(":id")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() dto: UpdateMosqueDto,
  ) {
    assertCanAccessMosque(user, id);
    return this.mosques.update(id, dto);
  }
}
