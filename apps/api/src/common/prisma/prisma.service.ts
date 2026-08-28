import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { EncryptionService } from "../encryption/encryption.service";
import { createFieldEncryptionExtension } from "./field-encryption.extension";

function buildExtendedClient(encryption: EncryptionService) {
  const base = new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
  return base.$extends(createFieldEncryptionExtension(encryption));
}

export type ExtendedPrismaClient = ReturnType<typeof buildExtendedClient>;

/**
 * The exact `tx` type passed into an `ExtendedPrismaClient.$transaction(async (tx) => ...)`
 * callback. Prisma's `$extends` threads the extension's type arguments through
 * every model delegate, so the base `Prisma.TransactionClient` type is NOT
 * assignable here — helper functions that receive `tx` from one of our
 * transactions must use this type instead.
 */
export type ExtendedTransactionClient = Parameters<
  Parameters<ExtendedPrismaClient["$transaction"]>[0]
>[0];

/**
 * Wraps the field-encryption-extended Prisma client. Services depend on
 * `PrismaService` and call `this.prisma.client.<model>...` (NOT
 * `this.prisma.<model>`) — the extended client is a distinct object from
 * `PrismaService` itself, see field-encryption.extension.ts for why.
 */
@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  readonly client: ExtendedPrismaClient;

  constructor(encryption: EncryptionService) {
    this.client = buildExtendedClient(encryption);
  }

  async onModuleInit(): Promise<void> {
    await this.client.$connect();
    this.logger.log("Connected to PostgreSQL");
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.$disconnect();
  }
}
