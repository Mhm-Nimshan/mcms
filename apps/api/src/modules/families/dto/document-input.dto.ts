import { DocumentCategory } from "@prisma/client";
import { IsEnum, IsOptional, IsString, IsUUID } from "class-validator";

/** Step 7: references a file already uploaded via POST /documents. */
export class DocumentInputDto {
  @IsUUID()
  documentId!: string;

  @IsEnum(DocumentCategory)
  category!: DocumentCategory;

  @IsOptional()
  @IsString()
  description?: string;
}
