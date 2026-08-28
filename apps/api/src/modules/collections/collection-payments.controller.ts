import { Body, Controller, Get, Param, Post, Query, UseGuards } from "@nestjs/common";
import { PaymentStatus, Role } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { RolesGuard } from "../auth/guards/roles.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { resolveMosqueId } from "../../common/tenancy/resolve-mosque-id.util";
import { CollectionPaymentsService } from "./collection-payments.service";
import { CreateCollectionPaymentDto } from "./dto/create-collection-payment.dto";
import { CancelCollectionPaymentDto } from "./dto/cancel-collection-payment.dto";

@Controller("collections/payments")
@UseGuards(RolesGuard)
export class CollectionPaymentsController {
  constructor(private readonly collectionPayments: CollectionPaymentsService) {}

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
    @Query("personId") personId?: string,
    @Query("status") status?: PaymentStatus,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.collectionPayments.list(resolveMosqueId(user, mosqueId), {
      familyId,
      personId,
      status,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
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
    return this.collectionPayments.findByIdOrThrow(resolveMosqueId(user, mosqueId), id);
  }

  @Get(":id/receipt")
  @Roles(
    Role.SUPER_ADMIN,
    Role.MOSQUE_ADMIN,
    Role.REGISTRATION_OFFICER,
    Role.FINANCE_OFFICER,
    Role.VIEWER,
  )
  getReceipt(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.collectionPayments.getReceipt(resolveMosqueId(user, mosqueId), id);
  }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER, Role.FINANCE_OFFICER)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCollectionPaymentDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.collectionPayments.create(resolveMosqueId(user, mosqueId), dto, user.userId);
  }

  @Post(":id/cancel")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.FINANCE_OFFICER)
  cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() dto: CancelCollectionPaymentDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.collectionPayments.cancel(resolveMosqueId(user, mosqueId), id, dto, user.userId);
  }
}
