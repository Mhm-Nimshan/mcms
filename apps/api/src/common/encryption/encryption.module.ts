import { Global, Module } from "@nestjs/common";
import { EncryptionService } from "./encryption.service";
import { BlindIndexService } from "./blind-index.service";

@Global()
@Module({
  providers: [EncryptionService, BlindIndexService],
  exports: [EncryptionService, BlindIndexService],
})
export class EncryptionModule {}
