import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Document } from "@prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";
import { Env } from "../../config/env.schema";
import { assertValidUpload } from "./documents.constants";
import { UploadDocumentDto } from "./dto/upload-document.dto";
import { LocalDiskStorageProvider } from "./storage/local-disk-storage.provider";

export interface DocumentListFilters {
  familyId?: string;
  personId?: string;
}

export interface DocumentDownload {
  absolutePath: string;
  mimeType: string;
  originalFilename: string;
}

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
    private readonly storage: LocalDiskStorageProvider,
  ) {}

  /**
   * Persists an uploaded file's bytes via the storage provider and records
   * its metadata. `familyId`/`personId` are intentionally left unset here —
   * a document may be uploaded standalone during the registration wizard
   * before the family/person exists, and gets attached later (see
   * `FamiliesService.submitRegistration`).
   */
  async upload(
    mosqueId: string,
    uploadedById: string,
    file: Express.Multer.File,
    dto: UploadDocumentDto,
  ): Promise<Document> {
    const maxUploadMb = this.config.get("MAX_UPLOAD_MB", { infer: true });
    assertValidUpload({ mimetype: file.mimetype, size: file.size }, maxUploadMb);

    const saved = await this.storage.save(file.buffer, file.originalname);

    return this.prisma.client.document.create({
      data: {
        mosqueId,
        category: dto.category,
        originalFilename: file.originalname,
        storedFilename: saved.storedFilename,
        mimeType: file.mimetype,
        sizeBytes: saved.sizeBytes,
        description: dto.description,
        uploadedById,
      },
    });
  }

  async findByIdOrThrow(mosqueId: string, id: string): Promise<Document> {
    const document = await this.prisma.client.document.findFirst({ where: { id, mosqueId } });
    if (!document) throw new NotFoundException("Document not found");
    return document;
  }

  async list(mosqueId: string, filters: DocumentListFilters): Promise<Document[]> {
    return this.prisma.client.document.findMany({
      where: {
        mosqueId,
        ...(filters.familyId ? { familyId: filters.familyId } : {}),
        ...(filters.personId ? { personId: filters.personId } : {}),
      },
      orderBy: { createdAt: "desc" },
    });
  }

  /** Deletes the DB row, then best-effort deletes the physical file — a
   * failure to unlink the file is logged, not thrown, so a filesystem
   * hiccup doesn't leave the DB and disk in conflicting states from the
   * caller's perspective (the metadata is gone either way). */
  async remove(mosqueId: string, id: string): Promise<void> {
    const document = await this.findByIdOrThrow(mosqueId, id);
    await this.prisma.client.document.delete({ where: { id: document.id } });
    try {
      await this.storage.delete(document.storedFilename);
    } catch (err) {
      this.logger.warn(
        `Failed to delete physical file "${document.storedFilename}" for document ${document.id}: ${
          (err as Error).message
        }`,
      );
    }
  }

  async getFileForDownload(mosqueId: string, id: string): Promise<DocumentDownload> {
    const document = await this.findByIdOrThrow(mosqueId, id);
    return {
      absolutePath: this.storage.getAbsolutePath(document.storedFilename),
      mimeType: document.mimeType,
      originalFilename: document.originalFilename,
    };
  }
}
