import { Module } from "@nestjs/common";
import { CollectionTypesController } from "./collection-types.controller";
import { CollectionTypesService } from "./collection-types.service";
import { CollectionPaymentsController } from "./collection-payments.controller";
import { CollectionPaymentsService } from "./collection-payments.service";
import { DuesController } from "./dues.controller";
import { DuesService } from "./dues.service";

@Module({
  controllers: [CollectionTypesController, CollectionPaymentsController, DuesController],
  providers: [CollectionTypesService, CollectionPaymentsService, DuesService],
  exports: [CollectionTypesService, CollectionPaymentsService, DuesService],
})
export class CollectionsModule {}
