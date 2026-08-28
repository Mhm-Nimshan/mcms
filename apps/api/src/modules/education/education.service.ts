import { Injectable, NotFoundException } from "@nestjs/common";
import { EducationRequirement } from "@prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";
import { CreateEducationRequirementDto } from "./dto/create-education-requirement.dto";
import { UpdateEducationRequirementDto } from "./dto/update-education-requirement.dto";

export interface EducationRequirementFilters {
  familyId?: string;
}

/** API-facing shape: `requestedAmount` converted from Prisma.Decimal to a
 * plain number so it serializes correctly (a raw Decimal instance does not
 * JSON-serialize as a plain number). */
function toResponse(record: EducationRequirement) {
  return {
    ...record,
    requestedAmount: record.requestedAmount === null ? null : record.requestedAmount.toNumber(),
  };
}

@Injectable()
export class EducationService {
  constructor(private readonly prisma: PrismaService) {}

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

  async create(mosqueId: string, dto: CreateEducationRequirementDto) {
    await this.assertFamilyInMosque(mosqueId, dto.familyId);
    await this.assertPersonInMosque(mosqueId, dto.personId);
    await this.assertMembership(dto.familyId, dto.personId);

    const created = await this.prisma.client.educationRequirement.create({
      data: {
        familyId: dto.familyId,
        personId: dto.personId,
        category: dto.category,
        details: dto.details,
        requestedAmount: dto.requestedAmount,
      },
    });
    return toResponse(created);
  }

  async list(mosqueId: string, filters: EducationRequirementFilters = {}) {
    if (filters.familyId) {
      await this.assertFamilyInMosque(mosqueId, filters.familyId);
      const records = await this.prisma.client.educationRequirement.findMany({
        where: { familyId: filters.familyId },
        orderBy: { createdAt: "desc" },
      });
      return records.map(toResponse);
    }

    const records = await this.prisma.client.educationRequirement.findMany({
      where: { family: { mosqueId } },
      orderBy: { createdAt: "desc" },
    });
    return records.map(toResponse);
  }

  private async findOwnedOrThrow(mosqueId: string, id: string) {
    const record = await this.prisma.client.educationRequirement.findUnique({
      where: { id },
      include: { family: true },
    });
    if (!record || record.family.mosqueId !== mosqueId) {
      throw new NotFoundException("Education requirement not found");
    }
    return record;
  }

  async update(mosqueId: string, id: string, dto: UpdateEducationRequirementDto) {
    await this.findOwnedOrThrow(mosqueId, id);

    const updated = await this.prisma.client.educationRequirement.update({
      where: { id },
      data: {
        details: dto.details,
        requestedAmount: dto.requestedAmount,
        isFulfilled: dto.isFulfilled,
      },
    });
    return toResponse(updated);
  }

  async remove(mosqueId: string, id: string): Promise<{ id: string }> {
    await this.findOwnedOrThrow(mosqueId, id);
    await this.prisma.client.educationRequirement.delete({ where: { id } });
    return { id };
  }
}
