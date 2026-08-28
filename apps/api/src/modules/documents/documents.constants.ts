import { BadRequestException } from "@nestjs/common";

export const ALLOWED_MIME_TYPES = ["application/pdf", "image/jpeg", "image/png"];

/** Throws `BadRequestException` if the upload's mimetype isn't whitelisted
 * or its size exceeds `maxUploadMb`. */
export function assertValidUpload(
  file: { mimetype: string; size: number },
  maxUploadMb: number,
): void {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    throw new BadRequestException(
      `Unsupported file type "${file.mimetype}". Allowed types: ${ALLOWED_MIME_TYPES.join(", ")}`,
    );
  }

  const maxBytes = maxUploadMb * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new BadRequestException(`File exceeds the maximum allowed size of ${maxUploadMb}MB`);
  }
}
