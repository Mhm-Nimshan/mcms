import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../common/prisma/prisma.service";
import { WelfareCryptoMapper } from "./welfare-crypto.mapper";
import { WelfareRecordEntity } from "./entities/welfare-record.entity";
import { CreateWelfareRecordDto } from "./dto/create-welfare-record.dto";
import { UpdateWelfareRecordDto } from "./dto/update-welfare-record.dto";

export interface WelfareRecordFilters {
  familyId?: string;
}

@Injectable()
export class WelfareService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly welfareCrypto: WelfareCryptoMapper,
  ) {}

  private async assertFamilyInMosque(mosqueId: string, familyId: string) {
    const family = await this.prisma.client.family.findFirst({ where: { id: familyId, mosqueId } });
    if (!family) throw new NotFoundException("Family not found");
    return family;
  }

  private async assertPersonInMosque(mosqueId: string, personId: string) {
    const person = await this.prisma.client.person.findFirst({ where: { id: personId, mosqueId } });
    if (!person) throw new NotFoundException("Person not found");
    return person;
  }

  private async assertMembership(familyId: string, personId: string) {
    const membership = await this.prisma.client.familyMember.findFirst({ where: { familyId, personId } });
    if (!membership) throw new NotFoundException("Person is not a member of this family");
  }

  async create(mosqueId: string, dto: CreateWelfareRecordDto): Promise<WelfareRecordEntity> {
    await this.assertFamilyInMosque(mosqueId, dto.familyId);
    await this.assertPersonInMosque(mosqueId, dto.personId);
    await this.assertMembership(dto.familyId, dto.personId);

    const created = await this.prisma.client.welfareRecord.create({
      data: {
        familyId: dto.familyId,
        personId: dto.personId,
        category: dto.category,
        severity: dto.severity,
        notesEncrypted: this.welfareCrypto.encryptNotes(dto.notes),
      },
    });
    return new WelfareRecordEntity(created);
  }

  async list(mosqueId: string, filters: WelfareRecordFilters = {}): Promise<WelfareRecordEntity[]> {
    if (filters.familyId) {
      await this.assertFamilyInMosque(mosqueId, filters.familyId);
      const records = await this.prisma.client.welfareRecord.findMany({
        where: { familyId: filters.familyId },
        orderBy: { createdAt: "desc" },
      });
      return records.map((record) => new WelfareRecordEntity(record));
    }

    const records = await this.prisma.client.welfareRecord.findMany({
      where: { family: { mosqueId } },
      orderBy: { createdAt: "desc" },
    });
    return records.map((record) => new WelfareRecordEntity(record));
  }

  async findByIdOrThrow(mosqueId: string, id: string): Promise<WelfareRecordEntity> {
    const record = await this.prisma.client.welfareRecord.findUnique({
      where: { id },
      include: { family: true },
    });
    if (!record || record.family.mosqueId !== mosqueId) {
      throw new NotFoundException("Welfare record not found");
    }
    return new WelfareRecordEntity(record);
  }

  async update(mosqueId: string, id: string, dto: UpdateWelfareRecordDto): Promise<WelfareRecordEntity> {
    const record = await this.prisma.client.welfareRecord.findUnique({
      where: { id },
      include: { family: true },
    });
    if (!record || record.family.mosqueId !== mosqueId) {
      throw new NotFoundException("Welfare record not found");
    }

    const updated = await this.prisma.client.welfareRecord.update({
      where: { id },
      data: {
        severity: dto.severity,
        isActive: dto.isActive,
        ...(dto.notes !== undefined ? { notesEncrypted: this.welfareCrypto.encryptNotes(dto.notes) } : {}),
      },
    });
    return new WelfareRecordEntity(updated);
  }
}
