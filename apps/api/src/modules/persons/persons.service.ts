import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { normalizeNameForMatch } from "@mcms/shared";
import { PrismaService } from "../../common/prisma/prisma.service";
import { BlindIndexService } from "../../common/encryption/blind-index.service";
import { CreatePersonDto } from "./dto/create-person.dto";
import { UpdatePersonDto } from "./dto/update-person.dto";
import { SearchDuplicateDto } from "./dto/search-duplicate.dto";
import { PersonEntity } from "./entities/person.entity";
import { PersonCryptoMapper } from "./person-crypto.mapper";

export interface DuplicateSearchResult {
  person: PersonEntity;
  currentFamily: { id: string; registrationCode: string } | null;
}

@Injectable()
export class PersonsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly blindIndex: BlindIndexService,
    private readonly cryptoMapper: PersonCryptoMapper,
  ) {}

  /**
   * Blind-index duplicate lookup: hashes the given NIC/phone and matches
   * against `nicHash`/`phoneHash` without ever decrypting the whole table.
   * Also surfaces the person's *current* family linkage so the wizard can
   * show "belongs to FAM-... under Head ..." per the spec.
   */
  async searchDuplicate(
    mosqueId: string,
    dto: SearchDuplicateDto,
  ): Promise<DuplicateSearchResult | null> {
    const or: Prisma.PersonWhereInput[] = [];
    if (dto.nic) or.push({ nicHash: this.blindIndex.hashNic(dto.nic) });
    if (dto.phone) or.push({ phoneHash: this.blindIndex.hashPhone(dto.phone) });

    const person = await this.prisma.client.person.findFirst({
      where: { mosqueId, OR: or },
    });
    if (!person) return null;

    const membership = await this.prisma.client.familyMember.findFirst({
      where: { personId: person.id, isCurrent: true },
      include: { family: true },
    });

    return {
      person: new PersonEntity(person),
      currentFamily: membership
        ? { id: membership.family.id, registrationCode: membership.family.registrationCode }
        : null,
    };
  }

  async findByIdOrThrow(mosqueId: string, id: string): Promise<PersonEntity> {
    const person = await this.prisma.client.person.findFirst({ where: { id, mosqueId } });
    if (!person) throw new NotFoundException("Person not found");
    return new PersonEntity(person);
  }

  /** Fuzzy secondary signal (name+dob) surfaced as a *warning*, never a hard
   * block — only the NIC blind index is authoritative for "same person".
   * Needs a dob to be meaningful, so returns nothing when it is unknown. */
  async findPossibleNameMatches(mosqueId: string, fullName: string, dob?: Date | null) {
    if (!dob) return [];
    return this.prisma.client.person.findMany({
      where: { mosqueId, normalizedName: normalizeNameForMatch(fullName), dob },
      take: 5,
    });
  }

  async create(mosqueId: string, dto: CreatePersonDto): Promise<PersonEntity> {
    const data = this.cryptoMapper.toCreateData(mosqueId, dto);
    try {
      const person = await this.prisma.client.person.create({ data });
      return new PersonEntity(person);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new ConflictException("A person with this NIC is already registered");
      }
      throw err;
    }
  }

  async update(mosqueId: string, id: string, dto: UpdatePersonDto): Promise<PersonEntity> {
    await this.findByIdOrThrow(mosqueId, id);

    // NIC / contact number are optional for ordinary members but never for a
    // current head of household, so clearing them on a head is refused.
    const clearsNic = dto.nic !== undefined && !dto.nic;
    const clearsContact = dto.contactNumber !== undefined && !dto.contactNumber;
    if (clearsNic || clearsContact) {
      const headship = await this.prisma.client.familyMember.findFirst({
        where: { personId: id, isHead: true, isCurrent: true },
      });
      if (headship) {
        throw new BadRequestException(
          "NIC and contact number cannot be removed from a head of household",
        );
      }
    }

    const data = this.cryptoMapper.toUpdateData(dto);
    try {
      const person = await this.prisma.client.person.update({ where: { id }, data });
      return new PersonEntity(person);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new ConflictException("A person with this NIC is already registered");
      }
      throw err;
    }
  }

  async getCurrentMembership(personId: string) {
    return this.prisma.client.familyMember.findFirst({
      where: { personId, isCurrent: true },
      include: { family: true },
    });
  }
}
