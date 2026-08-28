import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";
import { CreateGnDivisionDto } from "./dto/create-gn-division.dto";
import { UpdateGnDivisionDto } from "./dto/update-gn-division.dto";

@Injectable()
export class GnDivisionsService {
  constructor(private readonly prisma: PrismaService) {}

  list(mosqueId: string) {
    return this.prisma.client.gnDivision.findMany({
      where: { mosqueId },
      orderBy: { name: "asc" },
    });
  }

  async findByIdOrThrow(mosqueId: string, id: string) {
    const division = await this.prisma.client.gnDivision.findFirst({
      where: { id, mosqueId },
    });
    if (!division) throw new NotFoundException("GN Division not found");
    return division;
  }

  async create(mosqueId: string, dto: CreateGnDivisionDto) {
    try {
      return await this.prisma.client.gnDivision.create({
        data: { ...dto, mosqueId },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new ConflictException("A GN Division with this name already exists for this mosque");
      }
      throw err;
    }
  }

  async update(mosqueId: string, id: string, dto: UpdateGnDivisionDto) {
    await this.findByIdOrThrow(mosqueId, id);
    try {
      return await this.prisma.client.gnDivision.update({
        where: { id },
        data: dto,
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new ConflictException("A GN Division with this name already exists for this mosque");
      }
      throw err;
    }
  }

  async remove(mosqueId: string, id: string) {
    await this.findByIdOrThrow(mosqueId, id);
    try {
      await this.prisma.client.gnDivision.delete({ where: { id } });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2003") {
        throw new ConflictException(
          "This GN Division is still in use by one or more family addresses",
        );
      }
      throw err;
    }
  }
}
