import { Module } from "@nestjs/common";
import { GnDivisionsController } from "./gn-divisions.controller";
import { GnDivisionsService } from "./gn-divisions.service";

@Module({
  controllers: [GnDivisionsController],
  providers: [GnDivisionsService],
  exports: [GnDivisionsService],
})
export class GnDivisionsModule {}
