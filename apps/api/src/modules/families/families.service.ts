import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Family, HomeOwnershipType, Prisma, RelationshipType, SeparationReason } from "@prisma/client";
import * as QRCode from "qrcode";
import { AUDIT_ACTIONS, normalizeNameForMatch, type UtilityType } from "@mcms/shared";
import { Env } from "../../config/env.schema";
import { ExtendedTransactionClient, PrismaService } from "../../common/prisma/prisma.service";
import { SequenceService } from "../../common/prisma/sequence.service";
import { PersonCryptoMapper } from "../persons/person-crypto.mapper";
import { PersonEntity } from "../persons/entities/person.entity";
import { WelfareCryptoMapper } from "../welfare/welfare-crypto.mapper";
import { WelfareRecordEntity } from "../welfare/entities/welfare-record.entity";
import { AuditService } from "../audit/audit.service";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { FamilyRegistrationDto } from "./dto/family-registration.dto";
import { LinkMemberDto } from "./dto/link-member.dto";
import { UpdateFamilyDto } from "./dto/update-family.dto";
import { FamilyProfileEntity, FamilySummaryEntity, FamilyUtilitiesReportEntity } from "./entities/family.entity";

/**
 * `FamilyFinancialProfile.utilities` / `.appliances` are JSON columns (MySQL has
 * no scalar lists). Reads come back as `Prisma.JsonValue`, so narrow them to a
 * clean string array, dropping anything that isn't a string.
 */
function jsonToStringArray(value: Prisma.JsonValue | null | undefined): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

@Injectable()
export class FamiliesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sequence: SequenceService,
    private readonly personCrypto: PersonCryptoMapper,
    private readonly welfareCrypto: WelfareCryptoMapper,
    private readonly audit: AuditService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  // ---------------------------------------------------------------------
  // Core deliverable: the atomic "existing person -> new household" event.
  // ---------------------------------------------------------------------

  /**
   * The 4-step atomic transfer described in the spec, reusable both as its
   * own transaction (see createNewFamilyFromExistingPerson) and as a step
   * inside the larger submitRegistration transaction. `tx` MUST be the
   * caller's own transaction client — this method never opens one itself.
   */
  private async transferPersonToNewFamily(
    tx: ExtendedTransactionClient,
    mosqueId: string,
    personId: string,
    reason: SeparationReason,
    notes: string | undefined,
    approvedById: string,
  ): Promise<{ family: Family; previousFamilyId: string | null }> {
    // 1. Close out the old membership, if the person currently has one.
    const oldMembership = await tx.familyMember.findFirst({
      where: { personId, isCurrent: true },
    });
    if (oldMembership) {
      await tx.familyMember.update({
        where: { id: oldMembership.id },
        data: {
          isCurrent: false,
          dateLeft: new Date(),
          separationReason: reason,
          separationNotes: notes,
        },
      });
    }

    // 2. New Family with an atomically-generated registration code.
    const year = new Date().getFullYear();
    const nextValue = await this.sequence.nextValue(tx, `FAM-${year}`);
    const family = await tx.family.create({
      data: { mosqueId, registrationCode: this.sequence.formatCode("FAM", year, nextValue) },
    });

    // 3. New FamilyMember row — same personId, head of the new household.
    await tx.familyMember.create({
      data: {
        familyId: family.id,
        personId,
        relationship: RelationshipType.HEAD,
        isHead: true,
        isCurrent: true,
      },
    });

    // 4. Immutable FamilyHistory event.
    await tx.familyHistory.create({
      data: {
        personId,
        previousFamilyId: oldMembership?.familyId ?? null,
        newFamilyId: family.id,
        reason,
        notes,
        approvedById,
      },
    });

    // General audit trail entry alongside the domain-specific FamilyHistory
    // event above — same transaction, so it can never be written without it.
    await this.audit.record(
      {
        mosqueId,
        actorId: approvedById,
        action: AUDIT_ACTIONS.FAMILY_TRANSFER,
        entityType: "Family",
        entityId: family.id,
        beforeState: oldMembership ? { previousFamilyId: oldMembership.familyId, reason } : null,
        afterState: { newFamilyId: family.id, registrationCode: family.registrationCode },
      },
      tx,
    );

    return { family, previousFamilyId: oldMembership?.familyId ?? null };
  }

  /**
   * Standalone entry point matching the spec's literal signature: given an
   * existing person and a reason, atomically closes their current
   * membership and stands up a brand-new (otherwise empty) Family for them
   * as head. The wizard's full submission (submitRegistration) calls the
   * same private transaction internally instead of this method directly,
   * so address/financials/members land in the SAME transaction rather than
   * a second one — but this method is kept as its own public, independently
   * callable/testable transaction, per the spec.
   */
  async createNewFamilyFromExistingPerson(
    mosqueId: string,
    personId: string,
    dto: {
      separationReason: SeparationReason;
      separationNotes?: string;
    },
    approvedById: string,
  ): Promise<Family> {
    return this.prisma.client.$transaction(async (tx) => {
      const person = await tx.person.findFirst({ where: { id: personId, mosqueId } });
      if (!person) throw new NotFoundException("Person not found");

      const { family } = await this.transferPersonToNewFamily(
        tx,
        mosqueId,
        personId,
        dto.separationReason,
        dto.separationNotes,
        approvedById,
      );
      return family;
    });
  }

  /**
   * The intercept modal's "Link to Existing Family" action. Deliberately
   * NOT the same machinery as the transfer above — nothing about the
   * person's household changes, so there is no new Family and no
   * FamilyHistory event to write, just (idempotently) confirming or adding
   * the membership row.
   */
  async linkToExistingFamily(
    mosqueId: string,
    familyId: string,
    dto: LinkMemberDto,
    actorId: string,
  ) {
    return this.prisma.client.$transaction(async (tx) => {
      const family = await tx.family.findFirst({ where: { id: familyId, mosqueId } });
      if (!family) throw new NotFoundException("Family not found");

      const person = await tx.person.findFirst({ where: { id: dto.personId, mosqueId } });
      if (!person) throw new NotFoundException("Person not found");

      const currentMembership = await tx.familyMember.findFirst({
        where: { personId: dto.personId, isCurrent: true },
      });

      if (currentMembership) {
        if (currentMembership.familyId === familyId) {
          return currentMembership; // Already linked here — idempotent confirmation.
        }
        throw new BadRequestException(
          'This person currently belongs to a different family. Use "Create New Household" (or a dedicated transfer) to move them instead of linking.',
        );
      }

      const created = await tx.familyMember.create({
        data: {
          familyId,
          personId: dto.personId,
          relationship: dto.relationship,
          isHead: false,
          isCurrent: true,
        },
      });

      await this.audit.record(
        {
          mosqueId,
          actorId,
          action: AUDIT_ACTIONS.UPDATE,
          entityType: "FamilyMember",
          entityId: created.id,
          afterState: { familyId, personId: dto.personId, relationship: dto.relationship },
        },
        tx,
      );

      return created;
    });
  }

  // ---------------------------------------------------------------------
  // Full 8-step wizard submission.
  // ---------------------------------------------------------------------

  async submitRegistration(
    mosqueId: string,
    dto: FamilyRegistrationDto,
    actingUser: AuthenticatedUser,
  ): Promise<FamilyProfileEntity> {
    const familyId = await this.prisma.client.$transaction(async (tx) => {
      let family: Family;
      let headPersonId: string;

      // --- Step 1: head of household ---
      if (dto.headOfHousehold.mode === "NEW") {
        // NIC and contact number are optional for other members, never for the head.
        const headInput = dto.headOfHousehold.person!;
        if (!headInput.nic || !headInput.contactNumber) {
          throw new BadRequestException(
            "NIC and contact number are required for the head of household",
          );
        }
        const created = await tx.person.create({
          data: this.personCrypto.toCreateData(mosqueId, dto.headOfHousehold.person!),
        });
        headPersonId = created.id;

        const year = new Date().getFullYear();
        const nextValue = await this.sequence.nextValue(tx, `FAM-${year}`);
        family = await tx.family.create({
          data: { mosqueId, registrationCode: this.sequence.formatCode("FAM", year, nextValue) },
        });

        await tx.familyMember.create({
          data: {
            familyId: family.id,
            personId: headPersonId,
            relationship: RelationshipType.HEAD,
            isHead: true,
            isCurrent: true,
          },
        });

        await this.audit.record(
          {
            mosqueId,
            actorId: actingUser.userId,
            action: AUDIT_ACTIONS.CREATE,
            entityType: "Family",
            entityId: family.id,
            afterState: { registrationCode: family.registrationCode, headPersonId },
          },
          tx,
        );
      } else {
        if (!dto.separationReason) {
          throw new BadRequestException(
            "separationReason is required when the head of household already exists in the system",
          );
        }
        const person = await tx.person.findFirst({
          where: { id: dto.headOfHousehold.personId!, mosqueId },
        });
        if (!person) throw new NotFoundException("Person not found");
        headPersonId = person.id;

        const result = await this.transferPersonToNewFamily(
          tx,
          mosqueId,
          headPersonId,
          dto.separationReason,
          dto.separationNotes,
          actingUser.userId,
        );
        family = result.family;
      }

      // --- Step 2: address ---
      // GN Division is typed free-text on the wizard rather than picked from
      // a dropdown; find-or-create the master GnDivision row by name so the
      // FK/reporting join (family.entity.ts gnDivisionName) still works.
      const gnDivisionName = dto.address.gnDivisionName.trim();
      const gnDivision = await tx.gnDivision.upsert({
        where: { mosqueId_name: { mosqueId, name: gnDivisionName } },
        update: {},
        create: {
          mosqueId,
          name: gnDivisionName,
          dsDivision: dto.address.dsDivision,
          district: dto.address.district,
        },
      });

      await tx.familyAddress.create({
        data: {
          familyId: family.id,
          gnDivisionId: gnDivision.id,
          dsDivision: dto.address.dsDivision,
          district: dto.address.district,
          houseAddress: dto.address.houseAddress,
        },
      });

      // --- Step 3: financials & housing ---
      await tx.familyFinancialProfile.create({
        data: {
          familyId: family.id,
          monthlyIncome: dto.financials.monthlyIncome,
          monthlyExpenditure: dto.financials.monthlyExpenditure,
          homeOwnership: dto.financials.homeOwnership,
          utilities: dto.financials.utilities,
          appliances: dto.financials.appliances,
        },
      });

      // --- Step 4: family members ---
      const localIdToPersonId = new Map<string, string>([["HEAD", headPersonId]]);

      for (const member of dto.members) {
        let personId: string;

        if (member.ref.mode === "EXISTING") {
          const existing = await tx.person.findFirst({
            where: { id: member.ref.personId!, mosqueId },
          });
          if (!existing) throw new NotFoundException(`Person ${member.ref.personId} not found`);

          const currentMembership = await tx.familyMember.findFirst({
            where: { personId: existing.id, isCurrent: true },
          });
          if (currentMembership) {
            throw new BadRequestException(
              `${existing.fullName} already belongs to another family. Transfer them to a new household first before adding them here.`,
            );
          }
          personId = existing.id;
        } else {
          const created = await tx.person.create({
            data: this.personCrypto.toCreateData(mosqueId, member.ref.person!),
          });
          personId = created.id;
        }

        localIdToPersonId.set(member.localId, personId);
        await tx.familyMember.create({
          data: {
            familyId: family.id,
            personId,
            relationship: member.relationship,
            isHead: false,
            isCurrent: true,
          },
        });
      }

      // --- Step 5: education requirements ---
      for (const req of dto.educationRequirements) {
        const personId = localIdToPersonId.get(req.memberLocalId);
        if (!personId) {
          throw new BadRequestException(
            `Unknown memberLocalId "${req.memberLocalId}" in educationRequirements`,
          );
        }
        await tx.educationRequirement.create({
          data: {
            familyId: family.id,
            personId,
            category: req.category,
            details: req.details,
            requestedAmount: req.requestedAmount,
          },
        });
      }

      // --- Step 6: welfare & vulnerabilities ---
      for (const rec of dto.welfareRecords) {
        const personId = localIdToPersonId.get(rec.memberLocalId);
        if (!personId) {
          throw new BadRequestException(
            `Unknown memberLocalId "${rec.memberLocalId}" in welfareRecords`,
          );
        }
        await tx.welfareRecord.create({
          data: {
            familyId: family.id,
            personId,
            category: rec.category,
            severity: rec.severity,
            notesEncrypted: this.welfareCrypto.encryptNotes(rec.notes),
          },
        });
      }

      // --- Step 7: documents (attach files uploaded ahead of this submit) ---
      for (const docInput of dto.documents) {
        const existingDoc = await tx.document.findFirst({
          where: { id: docInput.documentId, mosqueId },
        });
        if (!existingDoc) throw new NotFoundException(`Document ${docInput.documentId} not found`);
        await tx.document.update({
          where: { id: docInput.documentId },
          data: { familyId: family.id, category: docInput.category, description: docInput.description },
        });
      }

      if (dto.notes) {
        await tx.family.update({ where: { id: family.id }, data: { notes: dto.notes } });
      }

      return family.id;
    });

    return this.getProfile(mosqueId, familyId);
  }

  // ---------------------------------------------------------------------
  // Reads.
  // ---------------------------------------------------------------------

  /**
   * PNG QR code encoding a deep link to this family's profile page. Scanning
   * it opens the normal (auth-gated) web app — no unauthenticated lookup
   * surface is exposed.
   */
  async getQrCode(mosqueId: string, familyId: string): Promise<Buffer> {
    const family = await this.prisma.client.family.findFirst({
      where: { id: familyId, mosqueId },
      select: { id: true },
    });
    if (!family) throw new NotFoundException("Family not found");

    const webOrigin = this.config.get("WEB_ORIGIN", { infer: true });
    const profileUrl = `${webOrigin.replace(/\/$/, "")}/families/${family.id}`;
    return QRCode.toBuffer(profileUrl, { type: "png", width: 320, margin: 1, errorCorrectionLevel: "M" });
  }

  /**
   * Edits a registered family's own details (notes, active flag, address,
   * financial profile). A section that is present replaces that section.
   * Runs in one transaction with an audit entry holding before/after values.
   */
  async updateFamily(
    mosqueId: string,
    familyId: string,
    dto: UpdateFamilyDto,
    actingUser: AuthenticatedUser,
  ): Promise<FamilyProfileEntity> {
    await this.prisma.client.$transaction(async (tx) => {
      const include = { address: { include: { gnDivision: true } }, financialProfile: true };
      const before = await tx.family.findFirst({ where: { id: familyId, mosqueId }, include });
      if (!before) throw new NotFoundException("Family not found");

      if (dto.notes !== undefined || dto.isActive !== undefined) {
        await tx.family.update({
          where: { id: familyId },
          data: {
            ...(dto.notes !== undefined ? { notes: dto.notes.trim() || null } : {}),
            ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
          },
        });
      }

      if (dto.address) {
        const gnDivisionName = dto.address.gnDivisionName.trim();
        const gnDivision = await tx.gnDivision.upsert({
          where: { mosqueId_name: { mosqueId, name: gnDivisionName } },
          update: {},
          create: {
            mosqueId,
            name: gnDivisionName,
            dsDivision: dto.address.dsDivision,
            district: dto.address.district,
          },
        });
        const addressData = {
          gnDivisionId: gnDivision.id,
          dsDivision: dto.address.dsDivision,
          district: dto.address.district,
          houseAddress: dto.address.houseAddress,
        };
        await tx.familyAddress.upsert({
          where: { familyId },
          update: addressData,
          create: { familyId, ...addressData },
        });
      }

      if (dto.financials) {
        const financialData = {
          monthlyIncome: dto.financials.monthlyIncome,
          monthlyExpenditure: dto.financials.monthlyExpenditure,
          homeOwnership: dto.financials.homeOwnership,
          utilities: dto.financials.utilities,
          appliances: dto.financials.appliances,
        };
        await tx.familyFinancialProfile.upsert({
          where: { familyId },
          update: financialData,
          create: { familyId, ...financialData },
        });
      }

      const after = await tx.family.findFirst({ where: { id: familyId }, include });

      const snapshot = (f: typeof before | null) =>
        f && {
          notes: f.notes,
          isActive: f.isActive,
          address: f.address && {
            gnDivision: f.address.gnDivision.name,
            dsDivision: f.address.dsDivision,
            district: f.address.district,
            houseAddress: f.address.houseAddress,
          },
          financials: f.financialProfile && {
            monthlyIncome: f.financialProfile.monthlyIncome.toNumber(),
            monthlyExpenditure: f.financialProfile.monthlyExpenditure.toNumber(),
            homeOwnership: f.financialProfile.homeOwnership,
            utilities: f.financialProfile.utilities,
            appliances: f.financialProfile.appliances,
          },
        };

      await this.audit.record(
        {
          mosqueId,
          actorId: actingUser.userId,
          action: AUDIT_ACTIONS.UPDATE,
          entityType: "Family",
          entityId: familyId,
          beforeState: snapshot(before),
          afterState: snapshot(after),
        },
        tx,
      );
    });

    return this.getProfile(mosqueId, familyId);
  }

  async getProfile(mosqueId: string, familyId: string): Promise<FamilyProfileEntity> {
    const family = await this.prisma.client.family.findFirst({
      where: { id: familyId, mosqueId },
      include: {
        address: { include: { gnDivision: true } },
        financialProfile: true,
        members: { include: { person: true }, orderBy: { dateJoined: "asc" } },
        educationRequirements: true,
        welfareRecords: true,
        documents: true,
      },
    });
    if (!family) throw new NotFoundException("Family not found");

    const history = await this.prisma.client.familyHistory.findMany({
      where: { OR: [{ previousFamilyId: familyId }, { newFamilyId: familyId }] },
      orderBy: { createdAt: "desc" },
    });

    return new FamilyProfileEntity({
      id: family.id,
      mosqueId: family.mosqueId,
      registrationCode: family.registrationCode,
      isActive: family.isActive,
      notes: family.notes,
      createdAt: family.createdAt,
      address: family.address
        ? {
            gnDivisionId: family.address.gnDivisionId,
            gnDivisionName: family.address.gnDivision.name,
            dsDivision: family.address.dsDivision,
            district: family.address.district,
            houseAddress: family.address.houseAddress,
          }
        : null,
      financials: family.financialProfile
        ? {
            monthlyIncome: family.financialProfile.monthlyIncome.toNumber(),
            monthlyExpenditure: family.financialProfile.monthlyExpenditure.toNumber(),
            disposableIncome:
              family.financialProfile.monthlyIncome.toNumber() -
              family.financialProfile.monthlyExpenditure.toNumber(),
            homeOwnership: family.financialProfile.homeOwnership,
            utilities: jsonToStringArray(family.financialProfile.utilities) as UtilityType[],
            appliances: jsonToStringArray(family.financialProfile.appliances),
          }
        : null,
      members: family.members.map((m) => ({
        id: m.id,
        relationship: m.relationship,
        isHead: m.isHead,
        isCurrent: m.isCurrent,
        dateJoined: m.dateJoined,
        dateLeft: m.dateLeft,
        person: new PersonEntity(m.person),
      })),
      educationRequirements: family.educationRequirements.map((e) => ({
        id: e.id,
        personId: e.personId,
        category: e.category,
        details: e.details,
        requestedAmount: e.requestedAmount ? e.requestedAmount.toNumber() : null,
        isFulfilled: e.isFulfilled,
      })),
      welfareRecords: family.welfareRecords.map((w) => new WelfareRecordEntity(w)),
      documents: family.documents.map((d) => ({
        id: d.id,
        category: d.category,
        originalFilename: d.originalFilename,
        mimeType: d.mimeType,
        sizeBytes: d.sizeBytes,
        description: d.description,
        createdAt: d.createdAt,
      })),
      history: history.map((h) => ({
        id: h.id,
        previousFamilyId: h.previousFamilyId,
        newFamilyId: h.newFamilyId,
        reason: h.reason,
        notes: h.notes,
        approvedById: h.approvedById,
        createdAt: h.createdAt,
      })),
    });
  }

  async listFamilies(
    mosqueId: string,
    opts: { search?: string; page?: number; pageSize?: number },
  ): Promise<{ items: FamilySummaryEntity[]; total: number; page: number; pageSize: number }> {
    const page = opts.page && opts.page > 0 ? opts.page : 1;
    const pageSize = opts.pageSize && opts.pageSize > 0 ? Math.min(opts.pageSize, 100) : 20;

    const where: Prisma.FamilyWhereInput = {
      mosqueId,
      ...(opts.search
        ? {
            OR: [
              // No `mode: "insensitive"` on MySQL: the utf8mb4_unicode_ci collation already
              // compares case-insensitively.
              { registrationCode: { contains: opts.search } },
              {
                members: {
                  some: {
                    isHead: true,
                    isCurrent: true,
                    person: { normalizedName: { contains: normalizeNameForMatch(opts.search) } },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [total, families] = await this.prisma.client.$transaction([
      this.prisma.client.family.count({ where }),
      this.prisma.client.family.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: "desc" },
        include: {
          address: { include: { gnDivision: true } },
          members: { where: { isCurrent: true }, include: { person: true } },
        },
      }),
    ]);

    const items = families.map((f) => {
      const head = f.members.find((m) => m.isHead);
      return new FamilySummaryEntity({
        id: f.id,
        registrationCode: f.registrationCode,
        isActive: f.isActive,
        headName: head?.person.fullName ?? null,
        memberCount: f.members.length,
        gnDivisionName: f.address?.gnDivision.name ?? null,
        createdAt: f.createdAt,
      });
    });

    return { items, total, page, pageSize };
  }

  /**
   * Filterable report over each family's recorded utilities/appliances
   * (FamilyFinancialProfile). `utilities` is an AND filter (a family must
   * have every selected utility) and `appliances` is a case-insensitive "has
   * an appliance containing this text" AND filter across keywords. Both are
   * stored as JSON arrays (MySQL has no scalar lists / `hasEvery`), so they're
   * applied in-memory; `homeOwnership` is still filtered in the DB.
   */
  async listUtilitiesReport(
    mosqueId: string,
    opts: {
      utilities?: UtilityType[];
      appliances?: string[];
      homeOwnership?: HomeOwnershipType;
      page?: number;
      pageSize?: number;
    },
  ): Promise<{ items: FamilyUtilitiesReportEntity[]; total: number; page: number; pageSize: number }> {
    const page = opts.page && opts.page > 0 ? opts.page : 1;
    const pageSize = opts.pageSize && opts.pageSize > 0 ? Math.min(opts.pageSize, 100) : 20;

    const financialFilters: Prisma.FamilyFinancialProfileWhereInput = {};
    if (opts.homeOwnership) financialFilters.homeOwnership = opts.homeOwnership;
    const hasFinancialFilter = Object.keys(financialFilters).length > 0;

    const where: Prisma.FamilyWhereInput = {
      mosqueId,
      ...(hasFinancialFilter ? { financialProfile: { is: financialFilters } } : {}),
    };

    const families = await this.prisma.client.family.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        address: { include: { gnDivision: true } },
        financialProfile: true,
        members: {
          where: { isHead: true, isCurrent: true },
          include: { person: { select: { fullName: true } } },
          take: 1,
        },
      },
    });

    const requiredUtilities = opts.utilities ?? [];
    const applianceKeywords = (opts.appliances ?? []).map((a) => a.trim().toLowerCase()).filter(Boolean);
    const filtered =
      requiredUtilities.length === 0 && applianceKeywords.length === 0
        ? families
        : families.filter((f) => {
            const haveUtilities = jsonToStringArray(f.financialProfile?.utilities);
            if (!requiredUtilities.every((u) => haveUtilities.includes(u))) return false;
            const applianceNames = jsonToStringArray(f.financialProfile?.appliances).map((a) => a.toLowerCase());
            return applianceKeywords.every((keyword) => applianceNames.some((name) => name.includes(keyword)));
          });

    const total = filtered.length;
    const pageItems = filtered.slice((page - 1) * pageSize, (page - 1) * pageSize + pageSize);

    const items = pageItems.map(
      (f) =>
        new FamilyUtilitiesReportEntity({
          id: f.id,
          registrationCode: f.registrationCode,
          headName: f.members[0]?.person.fullName ?? null,
          gnDivisionName: f.address?.gnDivision.name ?? null,
          homeOwnership: f.financialProfile?.homeOwnership ?? null,
          monthlyIncome: f.financialProfile ? f.financialProfile.monthlyIncome.toNumber() : null,
          utilities: jsonToStringArray(f.financialProfile?.utilities) as UtilityType[],
          appliances: jsonToStringArray(f.financialProfile?.appliances),
        }),
    );

    return { items, total, page, pageSize };
  }
}
