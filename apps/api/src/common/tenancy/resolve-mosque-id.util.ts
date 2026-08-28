import { BadRequestException } from "@nestjs/common";
import { AuthenticatedUser } from "../../modules/auth/types/jwt-payload.type";

/**
 * Standard convention used by every controller in this API: operational
 * data (Person, Family, CollectionPayment, Account, ...) is scoped to a
 * mosque. Most roles belong to exactly one mosque (`user.mosqueId`); only
 * SUPER_ADMIN can have no home mosque, in which case the mosque must be
 * supplied explicitly (e.g. `?mosqueId=` query param) to act on one.
 */
export function resolveMosqueId(user: AuthenticatedUser, explicitMosqueId?: string): string {
  if (user.mosqueId) return user.mosqueId;
  if (explicitMosqueId) return explicitMosqueId;
  throw new BadRequestException(
    "mosqueId is required (this user has no home mosque, e.g. SUPER_ADMIN)",
  );
}
