import { Module } from "@nestjs/common";
import { PersonsModule } from "../persons/persons.module";
import { WelfareModule } from "../welfare/welfare.module";
import { AuditModule } from "../audit/audit.module";
import { FamiliesController } from "./families.controller";
import { FamiliesService } from "./families.service";

@Module({
  imports: [PersonsModule, WelfareModule, AuditModule],
  controllers: [FamiliesController],
  providers: [FamiliesService],
  exports: [FamiliesService],
})
export class FamiliesModule {}
