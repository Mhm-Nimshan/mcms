import { AccountType, PrismaClient, Role } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_MOSQUE_ID = "00000000-0000-0000-0000-000000000001";
const DEMO_PASSWORD = "Password123!";

async function main() {
  const mosque = await prisma.mosque.upsert({
    where: { id: DEMO_MOSQUE_ID },
    update: {},
    create: {
      id: DEMO_MOSQUE_ID,
      name: "Demo Jumma Mosque",
      address: "123 Main Street, Colombo",
      phone: "+94112345678",
      email: "info@demomosque.lk",
    },
  });

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const users: { email: string; fullName: string; role: Role }[] = [
    { email: "superadmin@mcms.local", fullName: "Super Admin", role: Role.SUPER_ADMIN },
    { email: "admin@mcms.local", fullName: "Mosque Admin", role: Role.MOSQUE_ADMIN },
    {
      email: "officer@mcms.local",
      fullName: "Registration Officer",
      role: Role.REGISTRATION_OFFICER,
    },
    { email: "finance@mcms.local", fullName: "Finance Officer", role: Role.FINANCE_OFFICER },
    { email: "viewer@mcms.local", fullName: "Viewer", role: Role.VIEWER },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        fullName: u.fullName,
        role: u.role,
        passwordHash,
        mosqueId: u.role === Role.SUPER_ADMIN ? null : mosque.id,
        isActive: true,
      },
    });
  }

  const gnDivisions = [
    { name: "Colombo 01 - GN", code: "COL-01", dsDivision: "Colombo", district: "Colombo" },
    { name: "Colombo 02 - GN", code: "COL-02", dsDivision: "Colombo", district: "Colombo" },
    { name: "Dehiwala GN", code: "DEH-01", dsDivision: "Dehiwala", district: "Colombo" },
  ];
  for (const gn of gnDivisions) {
    await prisma.gnDivision.upsert({
      where: { mosqueId_name: { mosqueId: mosque.id, name: gn.name } },
      update: {},
      create: { ...gn, mosqueId: mosque.id },
    });
  }

  const accounts: { name: string; code: string; type: AccountType; isInternal?: boolean }[] = [
    { name: "Cash in Hand", code: "CASH", type: AccountType.ASSET, isInternal: true },
    { name: "Bank Account", code: "BANK", type: AccountType.ASSET, isInternal: true },
    { name: "Donation Income", code: "INCOME_DONATIONS", type: AccountType.INCOME },
    { name: "Zakat Income", code: "INCOME_ZAKAT", type: AccountType.INCOME },
    { name: "General Expenses", code: "EXPENSE_GENERAL", type: AccountType.EXPENSE },
    { name: "Welfare Payouts", code: "EXPENSE_WELFARE", type: AccountType.EXPENSE },
  ];
  const accountByCode = new Map<string, { id: string }>();
  for (const acc of accounts) {
    const created = await prisma.account.upsert({
      where: { mosqueId_code: { mosqueId: mosque.id, code: acc.code } },
      update: {},
      create: { ...acc, mosqueId: mosque.id },
    });
    accountByCode.set(acc.code, created);
  }

  const collectionTypes: { name: string; code: string; incomeAccountCode: string }[] = [
    { name: "Monthly Subscription", code: "MONTHLY_SUBSCRIPTION", incomeAccountCode: "INCOME_DONATIONS" },
    { name: "Palli Vari", code: "PALLI_VARI", incomeAccountCode: "INCOME_DONATIONS" },
    { name: "Zakat", code: "ZAKAT", incomeAccountCode: "INCOME_ZAKAT" },
    { name: "Sadaqah", code: "SADAQAH", incomeAccountCode: "INCOME_DONATIONS" },
    { name: "Fitrah", code: "FITRAH", incomeAccountCode: "INCOME_DONATIONS" },
    { name: "Waqf", code: "WAQF", incomeAccountCode: "INCOME_DONATIONS" },
    { name: "Building Fund", code: "BUILDING_FUND", incomeAccountCode: "INCOME_DONATIONS" },
  ];
  for (const ct of collectionTypes) {
    const defaultIncomeAccountId = accountByCode.get(ct.incomeAccountCode)?.id;
    await prisma.collectionType.upsert({
      where: { mosqueId_code: { mosqueId: mosque.id, code: ct.code } },
      update: { defaultIncomeAccountId },
      create: {
        name: ct.name,
        code: ct.code,
        mosqueId: mosque.id,
        defaultIncomeAccountId,
      },
    });
  }

  console.log("Seed complete. Log in with any of:");
  for (const u of users) {
    console.log(`  ${u.email} / ${DEMO_PASSWORD}  (${u.role})`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
