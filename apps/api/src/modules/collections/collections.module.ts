import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module";
import { CollectionTypesController } from "./collection-types.controller";
import { CollectionTypesService } from "./collection-types.service";
import { CollectionPaymentsController } from "./collection-payments.controller";
import { CollectionPaymentsService } from "./collection-payments.service";
import { DuesController } from "./dues.controller";
import { DuesService } from "./dues.service";

@Module({
  imports: [AuditModule],
  controllers: [CollectionTypesController, CollectionPaymentsController, DuesController],
  providers: [CollectionTypesService, CollectionPaymentsService, DuesService],
  exports: [CollectionTypesService, CollectionPaymentsService, DuesService],
})
export class CollectionsModule {}
