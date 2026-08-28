import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, Role } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../../common/prisma/prisma.service";

export interface CreateUserInput {
  email: string;
  password: string;
  fullName: string;
  role: Role;
  mosqueId?: string | null;
}

export interface UpdateUserInput {
  fullName?: string;
  role?: Role;
  isActive?: boolean;
}

/** Fields that must never leave the service: password/refresh-token hashes. */
const SAFE_USER_SELECT = {
  id: true,
  mosqueId: true,
  email: true,
  fullName: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export type SafeUser = Prisma.UserGetPayload<{ select: typeof SAFE_USER_SELECT }>;

/**
 * Core lookups/mutations needed by AuthModule. The full admin-facing CRUD
 * (list/update/deactivate users) lives in users.controller.ts alongside
 * this service — see that file for the @Roles(SUPER_ADMIN, MOSQUE_ADMIN)
 * management endpoints.
 */
@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string) {
    return this.prisma.client.user.findUnique({ where: { email } });
  }

  findById(id: string) {
    return this.prisma.client.user.findUnique({ where: { id } });
  }

  async create(input: CreateUserInput) {
    const passwordHash = await bcrypt.hash(input.password, 12);
    try {
      return await this.prisma.client.user.create({
        data: {
          email: input.email,
          passwordHash,
          fullName: input.fullName,
          role: input.role,
          mosqueId: input.mosqueId ?? null,
        },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new ConflictException("A user with this email already exists");
      }
      throw err;
    }
  }

  /** Admin-facing list — see users.controller.ts. Never includes password/refresh hashes. */
  list(mosqueId: string): Promise<SafeUser[]> {
    return this.prisma.client.user.findMany({
      where: { mosqueId },
      select: SAFE_USER_SELECT,
      orderBy: { fullName: "asc" },
    });
  }

  /** Admin-facing update — see users.controller.ts. Never includes password/refresh hashes. */
  async update(id: string, dto: UpdateUserInput): Promise<SafeUser> {
    const existing = await this.prisma.client.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException("User not found");

    return this.prisma.client.user.update({
      where: { id },
      data: dto,
      select: SAFE_USER_SELECT,
    });
  }

  setRefreshTokenHash(userId: string, hash: string | null) {
    return this.prisma.client.user.update({
      where: { id: userId },
      data: { refreshTokenHash: hash },
    });
  }

  touchLastLogin(userId: string) {
    return this.prisma.client.user.update({
      where: { id: userId },
      data: { lastLoginAt: new Date() },
    });
  }
}
