import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import * as path from "path";
import { Env } from "../../../config/env.schema";
import { SavedFile, StorageProvider } from "./storage-provider.interface";

/**
 * Stores uploaded files on the local filesystem under `UPLOAD_DIR`
 * (resolved relative to `process.cwd()` when configured as a relative
 * path, e.g. the default `./uploads`). Files are named with a random UUID
 * plus a sanitized extension derived from the original filename — never
 * the original filename itself — so nothing about storage layout is
 * guessable and path traversal via a crafted `originalFilename` is not
 * possible.
 */
@Injectable()
export class LocalDiskStorageProvider implements StorageProvider {
  private readonly uploadDir: string;

  constructor(config: ConfigService<Env, true>) {
    const configuredDir = config.get("UPLOAD_DIR", { infer: true });
    this.uploadDir = path.isAbsolute(configuredDir)
      ? configuredDir
      : path.join(process.cwd(), configuredDir);
  }

  async save(buffer: Buffer, originalFilename: string): Promise<SavedFile> {
    const storedFilename = `${randomUUID()}${this.extractExtension(originalFilename)}`;
    await fs.mkdir(this.uploadDir, { recursive: true });
    await fs.writeFile(path.join(this.uploadDir, storedFilename), buffer);
    return { storedFilename, sizeBytes: buffer.length };
  }

  getAbsolutePath(storedFilename: string): string {
    return path.join(this.uploadDir, storedFilename);
  }

  async delete(storedFilename: string): Promise<void> {
    try {
      await fs.unlink(this.getAbsolutePath(storedFilename));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    }
  }

  /** Derives a safe `.ext` (lowercase, alphanumeric only) from the last
   * dot-segment of the original filename; returns "" if there is none. */
  private extractExtension(originalFilename: string): string {
    const lastDot = originalFilename.lastIndexOf(".");
    if (lastDot === -1 || lastDot === originalFilename.length - 1) return "";
    const sanitized = originalFilename
      .slice(lastDot + 1)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    return sanitized ? `.${sanitized}` : "";
  }
}
