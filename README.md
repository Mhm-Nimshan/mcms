# Mosque Community Management System (MCMS)

Enterprise-grade full-stack system for mosque family registries, welfare
tracking, collections, and double-entry cash/ledger management — with
application-level field encryption and blind-indexed search over sensitive
personal data.

## Stack

- **API** (`apps/api`): NestJS, Prisma/PostgreSQL, Passport/JWT (httpOnly
  cookies, access+refresh rotation), class-validator DTOs, RBAC guards.
- **Web** (`apps/web`): Next.js (App Router), Tailwind CSS v4, shadcn/ui-style
  components, TanStack Query v5, React Hook Form + Zod.
- **Shared** (`packages/shared`): enums, NIC/phone normalization, and Zod
  schemas used by both the frontend forms and (as the source of truth for
  enum values) the backend DTOs.
- **Database**: PostgreSQL via Docker Compose.

## One-time setup

```bash
pnpm install
docker compose up -d                    # Postgres on :5433, Adminer on :8081
cp .env.example apps/api/.env           # then fill in real secrets (see below)
pnpm --filter @mcms/shared run build
pnpm --filter @mcms/api exec prisma migrate dev
pnpm --filter @mcms/api run prisma:seed
```

Generate real secrets for `apps/api/.env` (never reuse the example values):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"   # ENCRYPTION_KEYS_JSON value
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"     # BLIND_INDEX_SECRET, JWT_*_SECRET, COOKIE_SECRET
```

Also create `apps/web/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:4100/api/v1
```

## Running

```bash
pnpm --filter @mcms/api run dev     # http://localhost:4100/api/v1
pnpm --filter @mcms/web run dev     # http://localhost:3000
```

Seeded demo accounts (password `Password123!` for all):

| Email | Role |
|---|---|
| superadmin@mcms.local | SUPER_ADMIN |
| admin@mcms.local | MOSQUE_ADMIN |
| officer@mcms.local | REGISTRATION_OFFICER |
| finance@mcms.local | FINANCE_OFFICER |
| viewer@mcms.local | VIEWER |

## Architecture notes

- **Field encryption**: `EncryptionService` (AES-256-GCM, HKDF-derived
  per-field subkeys, versioned blobs for key rotation) encrypts `Person.nic`,
  `contactNumber`, `whatsappNumber`, `monthlyIncome`, `medicalNotes`, and
  `WelfareRecord.notes`. A Prisma client extension auto-decrypts these into
  virtual fields on every read (`apps/api/src/common/prisma/field-encryption.extension.ts`);
  encryption-on-write is centralized in `PersonCryptoMapper`/`WelfareCryptoMapper`.
- **Blind indexing**: `BlindIndexService` (HMAC-SHA256) computes `nicHash`/
  `phoneHash` from normalized NIC/phone (old- and new-format Sri Lankan NICs
  normalize to the same hash) for exact-match duplicate search without
  decrypting the table — see `PersonsService.searchDuplicate`.
- **Role-based masking**: `@MaskForRoles` decorators on response entities
  (e.g. `PersonEntity`) plus the global `RoleAwareSerializerInterceptor` mask
  sensitive fields per the requesting user's role at serialization time.
- **Atomic family transfer**: `FamiliesService.createNewFamilyFromExistingPerson`
  (and the equivalent branch inside `submitRegistration`) runs the full
  "close old membership → new Family → new FamilyMember → FamilyHistory
  event" sequence in one Prisma `$transaction` — the `Person` row is never
  duplicated.
- **Immutable ledger**: `CollectionPayment` and `CashTransaction` rows are
  never deleted, only transitioned to `CANCELLED`/`REVERSED` with a linked
  reversing entry for the ledger side.
- **Multi-tenancy**: every operational model carries `mosqueId`; controllers
  resolve it via `resolveMosqueId(user, explicitMosqueId?)` — most roles
  belong to one mosque, `SUPER_ADMIN` can act on any mosque via an explicit
  query param.

## Repo layout

```
apps/api/src/
  common/        encryption, prisma (extended client + sequence counters), tenancy
  modules/       auth, users, mosques, gn-divisions, persons, families,
                 education, welfare, documents, collections, finance, audit
apps/web/src/
  app/           login, and the (app) route group: dashboard, families
                 (list, register wizard, profile), collections, finance
  components/    ui/ (shadcn-style primitives), families/ (wizard + profile),
                 layout/ (app shell + nav)
  hooks/         one file per domain, wrapping apiClient + TanStack Query
  lib/           api-client, typed API response shapes, utils
packages/shared/src/
  enums.ts, normalize/ (nic, phone, name), schemas/ (Zod, mirrors the DTOs)
```
