import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";
import { CreateCollectionTypeDto } from "./dto/create-collection-type.dto";
import { UpdateCollectionTypeDto } from "./dto/update-collection-type.dto";

@Injectable()
export class CollectionTypesService {
  constructor(private readonly prisma: PrismaService) {}

  list(mosqueId: string) {
    return this.prisma.client.collectionType.findMany({
      where: { mosqueId },
      orderBy: { name: "asc" },
    });
  }

  async findByIdOrThrow(mosqueId: string, id: string) {
    const type = await this.prisma.client.collectionType.findFirst({ where: { id, mosqueId } });
    if (!type) throw new NotFoundException("Collection type not found");
    return type;
  }

  async create(mosqueId: string, dto: CreateCollectionTypeDto) {
    try {
      return await this.prisma.client.collectionType.create({
        data: { ...dto, mosqueId },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new ConflictException(
          "A collection type with this code already exists for this mosque",
        );
      }
      throw err;
    }
  }

  async update(mosqueId: string, id: string, dto: UpdateCollectionTypeDto) {
    await this.findByIdOrThrow(mosqueId, id);
    try {
      return await this.prisma.client.collectionType.update({
        where: { id },
        data: dto,
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new ConflictException(
          "A collection type with this code already exists for this mosque",
        );
      }
      throw err;
    }
  }
}
