import type { Role } from "@mcms/shared";

/** Roles that may edit collection payments and cash-book entries (audited). */
export const LEDGER_EDIT_ROLES: Role[] = ["SUPER_ADMIN", "MOSQUE_ADMIN"];

/** Roles that may edit a registered family's details and its members' person records. */
export const FAMILY_EDIT_ROLES: Role[] = ["SUPER_ADMIN", "MOSQUE_ADMIN", "REGISTRATION_OFFICER"];

export function hasRole(role: Role | undefined, allowed: Role[]): boolean {
  return !!role && allowed.includes(role);
}
