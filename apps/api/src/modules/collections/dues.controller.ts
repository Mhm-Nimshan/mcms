import { BadRequestException, Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { RolesGuard } from "../auth/guards/roles.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { resolveMosqueId } from "../../common/tenancy/resolve-mosque-id.util";
import { DuesService } from "./dues.service";
import { UpsertDuesPledgeDto } from "./dto/upsert-dues-pledge.dto";

const VIEW_ROLES = [
  Role.SUPER_ADMIN,
  Role.MOSQUE_ADMIN,
  Role.REGISTRATION_OFFICER,
  Role.FINANCE_OFFICER,
  Role.VIEWER,
];

@Controller("collections/dues")
@UseGuards(RolesGuard)
export class DuesController {
  constructor(private readonly dues: DuesService) {}

  @Get("pledges")
  @Roles(...VIEW_ROLES)
  listPledges(
    @CurrentUser() user: AuthenticatedUser,
    @Query("familyId") familyId: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    if (!familyId) throw new BadRequestException("familyId is required");
    return this.dues.listPledgesForFamily(resolveMosqueId(user, mosqueId), familyId);
  }

  @Post("pledges")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER, Role.FINANCE_OFFICER)
  upsertPledge(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpsertDuesPledgeDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.dues.upsertPledge(resolveMosqueId(user, mosqueId), dto);
  }

  /** Month-wise paid/pending breakdown for `year` — one row per family with
   * a pledge, or a single row when `familyId` is given. */
  @Get("ledger")
  @Roles(...VIEW_ROLES)
  getLedger(
    @CurrentUser() user: AuthenticatedUser,
    @Query("collectionTypeId") collectionTypeId: string,
    @Query("year") year: string,
    @Query("familyId") familyId?: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    if (!collectionTypeId) throw new BadRequestException("collectionTypeId is required");
    const parsedYear = year ? Number(year) : new Date().getFullYear();
    if (!Number.isInteger(parsedYear)) throw new BadRequestException("year must be an integer");
    return this.dues.getLedger(resolveMosqueId(user, mosqueId), {
      collectionTypeId,
      year: parsedYear,
      familyId,
    });
  }
}
