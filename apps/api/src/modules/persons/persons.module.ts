import { Module } from "@nestjs/common";
import { PersonsController } from "./persons.controller";
import { PersonsService } from "./persons.service";
import { PersonCryptoMapper } from "./person-crypto.mapper";

@Module({
  controllers: [PersonsController],
  providers: [PersonsService, PersonCryptoMapper],
  exports: [PersonsService, PersonCryptoMapper],
})
export class PersonsModule {}
