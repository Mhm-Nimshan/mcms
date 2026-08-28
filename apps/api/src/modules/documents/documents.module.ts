import { Module } from "@nestjs/common";
import { DocumentsController } from "./documents.controller";
import { DocumentsService } from "./documents.service";
import { LocalDiskStorageProvider } from "./storage/local-disk-storage.provider";

@Module({
  controllers: [DocumentsController],
  providers: [DocumentsService, LocalDiskStorageProvider],
  exports: [DocumentsService],
})
export class DocumentsModule {}
