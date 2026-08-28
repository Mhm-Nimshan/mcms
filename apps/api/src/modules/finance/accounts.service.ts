import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";
import { CreateAccountDto } from "./dto/create-account.dto";
import { UpdateAccountDto } from "./dto/update-account.dto";

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  list(mosqueId: string) {
    return this.prisma.client.account.findMany({
      where: { mosqueId },
      include: {
        parentAccount: { select: { id: true, name: true, code: true } },
        childAccounts: { select: { id: true, name: true, code: true } },
      },
      orderBy: [{ type: "asc" }, { code: "asc" }],
    });
  }

  async findByIdOrThrow(mosqueId: string, id: string) {
    const account = await this.prisma.client.account.findFirst({ where: { id, mosqueId } });
    if (!account) throw new NotFoundException("Account not found");
    return account;
  }

  async create(mosqueId: string, dto: CreateAccountDto) {
    if (dto.parentAccountId) {
      await this.findByIdOrThrow(mosqueId, dto.parentAccountId);
    }
    try {
      return await this.prisma.client.account.create({
        data: {
          mosqueId,
          name: dto.name,
          code: dto.code,
          type: dto.type,
          isInternal: dto.isInternal ?? false,
          parentAccountId: dto.parentAccountId,
        },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new ConflictException("An account with this code already exists for this mosque");
      }
      throw err;
    }
  }

  async update(mosqueId: string, id: string, dto: UpdateAccountDto) {
    await this.findByIdOrThrow(mosqueId, id);
    if (dto.parentAccountId) {
      await this.findByIdOrThrow(mosqueId, dto.parentAccountId);
    }
    return this.prisma.client.account.update({
      where: { id },
      data: dto,
    });
  }
}
