# Mosque Community Management System (MCMS)

Enterprise-grade full-stack system for mosque family registries, welfare
tracking, collections, and double-entry cash/ledger management — with
application-level field encryption and blind-indexed search over sensitive
personal data.

## Stack

- **API** (`apps/api`): NestJS, Prisma/MySQL, Passport/JWT (httpOnly
  cookies, access+refresh rotation), class-validator DTOs, RBAC guards.
- **Web** (`apps/web`): Next.js (App Router), Tailwind CSS v4, shadcn/ui-style
  components, TanStack Query v5, React Hook Form + Zod.
- **Shared** (`packages/shared`): enums, NIC/phone normalization, and Zod
  schemas used by both the frontend forms and (as the source of truth for
  enum values) the backend DTOs.
- **Database**: MySQL 8 (MariaDB-compatible). Docker Compose locally; the host's MySQL in production.

## One-time setup

```bash
pnpm install
docker compose up -d                    # MySQL on :3307, Adminer on :8081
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

Seeded demo accounts (password `Password123!` for all). **Local development only** -
never run `prisma:seed` against a live database; production uses `npm run seed`
(see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)), which takes the admin's password
from the environment:

| Email | Role |
|---|---|
| superadmin@mcms.local | SUPER_ADMIN |
| admin@mcms.local | MOSQUE_ADMIN |
| officer@mcms.local | REGISTRATION_OFFICER |
| finance@mcms.local | FINANCE_OFFICER |
| viewer@mcms.local | VIEWER |

## Deploying (DirectAdmin / any Node host + MySQL)

Pushing to `main` builds, verifies and deploys to https://mosque.infinicodex.com
through GitHub Actions. **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** is the
step-by-step guide: one-time hosting setup, GitHub secrets, going live, day-to-day
releases, rollback and troubleshooting.

- `.github/workflows/ci.yml` - builds everything, applies the migrations to a
  throwaway MySQL, boots the real deploy bundle and exercises login/UI/API.
- `.github/workflows/deploy.yml` - uploads that same verified bundle over FTPS.
- `deploy/server.js` - production entry: one Node process serves the Next.js UI
  and the NestJS API (`/api/v1`) on one domain.
- `scripts/` - `assemble-deploy.mjs`, `smoke-test-bundle.mjs`, `generate-secrets.mjs`.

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
- **MySQL specifics**: scalar lists (`utilities`, `appliances`) are JSON columns,
  filtered in application code; free-text and ciphertext columns carry explicit
  `@db.Text`/`@db.VarChar`; tables are `utf8mb4` so Sinhala/Tamil/Arabic names
  store correctly. Case-insensitive search relies on the `utf8mb4_unicode_ci` collation.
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
