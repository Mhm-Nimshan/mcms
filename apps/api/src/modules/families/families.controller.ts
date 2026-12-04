import { Body, Controller, Get, Param, Patch, Post, Query, Res, UseGuards } from "@nestjs/common";
import { Response } from "express";
import { HomeOwnershipType, Role } from "@prisma/client";
import type { UtilityType } from "@mcms/shared";
import { Roles } from "../auth/decorators/roles.decorator";
import { RolesGuard } from "../auth/guards/roles.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { resolveMosqueId } from "../../common/tenancy/resolve-mosque-id.util";
import { FamiliesService } from "./families.service";
import { FamilyRegistrationDto } from "./dto/family-registration.dto";
import { LinkMemberDto } from "./dto/link-member.dto";
import { CreateNewHouseholdDto } from "./dto/create-new-household.dto";
import { UpdateFamilyDto } from "./dto/update-family.dto";

@Controller("families")
@UseGuards(RolesGuard)
export class FamiliesController {
  constructor(private readonly families: FamiliesService) {}

  @Get()
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER, Role.FINANCE_OFFICER, Role.VIEWER)
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query("search") search?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.families.listFamilies(resolveMosqueId(user, mosqueId), {
      search,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  /**
   * Filterable report over families' recorded utilities/appliances/home
   * ownership. Declared before ":id" so "report" isn't swallowed as an id.
   */
  @Get("report")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER, Role.FINANCE_OFFICER, Role.VIEWER)
  getUtilitiesReport(
    @CurrentUser() user: AuthenticatedUser,
    @Query("utilities") utilities?: string,
    @Query("appliances") appliances?: string,
    @Query("homeOwnership") homeOwnership?: HomeOwnershipType,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.families.listUtilitiesReport(resolveMosqueId(user, mosqueId), {
      utilities: utilities ? (utilities.split(",").filter(Boolean) as UtilityType[]) : undefined,
      appliances: appliances ? appliances.split(",").filter(Boolean) : undefined,
      homeOwnership,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get(":id")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER, Role.FINANCE_OFFICER, Role.VIEWER)
  getProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.families.getProfile(resolveMosqueId(user, mosqueId), id);
  }

  /** PNG QR code that deep-links to this family's profile page. */
  @Get(":id/qr")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER, Role.FINANCE_OFFICER, Role.VIEWER)
  async getQr(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Res({ passthrough: false }) res: Response,
    @Query("mosqueId") mosqueId?: string,
  ): Promise<void> {
    const png = await this.families.getQrCode(resolveMosqueId(user, mosqueId), id);
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "private, max-age=3600");
    // Helmet's default same-origin CORP would otherwise block the web app
    // (a different origin/port) from embedding this image in an <img> tag.
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.send(png);
  }

  /** The 8-step wizard's final submit. */
  @Post("register")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER)
  register(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: FamilyRegistrationDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.families.submitRegistration(resolveMosqueId(user, mosqueId), dto, user);
  }

  /**
   * Standalone demonstration/direct-use endpoint for the atomic
   * "existing person -> new household" transfer, independent of the full
   * wizard submission (see FamiliesService.createNewFamilyFromExistingPerson).
   */
  @Post("transfer/:personId")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER)
  transfer(
    @CurrentUser() user: AuthenticatedUser,
    @Param("personId") personId: string,
    @Body() dto: CreateNewHouseholdDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.families.createNewFamilyFromExistingPerson(
      resolveMosqueId(user, mosqueId),
      personId,
      dto,
      user.userId,
    );
  }

  /** Edit a registered family's notes / active flag / address / financials. */
  @Patch(":id")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER)
  update(
    @Param("id") familyId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateFamilyDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.families.updateFamily(resolveMosqueId(user, mosqueId), familyId, dto, user);
  }

  /** The intercept modal's "Link to Existing Family" action. */
  @Post(":id/members")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER)
  linkMember(@Param("id") familyId: string, @CurrentUser() user: AuthenticatedUser, @Body() dto: LinkMemberDto, @Query("mosqueId") mosqueId?: string) {
    return this.families.linkToExistingFamily(resolveMosqueId(user, mosqueId), familyId, dto, user.userId);
  }
}
