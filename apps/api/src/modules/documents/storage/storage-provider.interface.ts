export interface SavedFile {
  storedFilename: string;
  sizeBytes: number;
}

/**
 * Abstraction over "where document bytes physically live". The only
 * implementation today is `LocalDiskStorageProvider`, but service code
 * depends on this interface so a future S3/GCS-backed provider can be
 * swapped in without touching `DocumentsService`.
 */
export interface StorageProvider {
  save(buffer: Buffer, originalFilename: string): Promise<SavedFile>;
  getAbsolutePath(storedFilename: string): string;
  delete(storedFilename: string): Promise<void>;
}
