import { Module } from "@nestjs/common";
import { WelfareCryptoMapper } from "./welfare-crypto.mapper";
import { WelfareController } from "./welfare.controller";
import { WelfareService } from "./welfare.service";

@Module({
  controllers: [WelfareController],
  providers: [WelfareCryptoMapper, WelfareService],
  exports: [WelfareCryptoMapper, WelfareService],
})
export class WelfareModule {}
