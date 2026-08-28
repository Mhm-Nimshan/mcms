import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../common/prisma/prisma.service";
import { CreateMosqueDto } from "./dto/create-mosque.dto";
import { UpdateMosqueDto } from "./dto/update-mosque.dto";

@Injectable()
export class MosquesService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.client.mosque.findMany({ orderBy: { name: "asc" } });
  }

  async findById(id: string) {
    const mosque = await this.prisma.client.mosque.findUnique({ where: { id } });
    if (!mosque) throw new NotFoundException("Mosque not found");
    return mosque;
  }

  create(dto: CreateMosqueDto) {
    return this.prisma.client.mosque.create({ data: dto });
  }

  async update(id: string, dto: UpdateMosqueDto) {
    await this.findById(id);
    return this.prisma.client.mosque.update({ where: { id }, data: dto });
  }
}
