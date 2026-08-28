import { DocumentCategory } from "@prisma/client";
import { IsEnum, IsOptional, IsString, MaxLength } from "class-validator";

/**
 * Non-file fields of the multipart upload form. The file itself is bound
 * separately via `@UploadedFile()` / `FileInterceptor("file")` in the
 * controller — multer strips it from `req.body` before class-validator
 * ever sees this DTO.
 */
export class UploadDocumentDto {
  @IsEnum(DocumentCategory)
  category!: DocumentCategory;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;
}
