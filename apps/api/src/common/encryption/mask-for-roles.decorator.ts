import { Transform } from "class-transformer";
import { Role } from "@mcms/shared";

/**
 * Marks a response-entity field as sensitive: it is only emitted in full for
 * roles in `allowedRoles`, and passed through `maskFn` for everyone else.
 *
 * Relies on `class-transformer`'s per-call `groups` option carrying the
 * *requesting user's role* (set by `RoleAwareSerializerInterceptor`, not a
 * static decorator option — the same DTO class serializes differently
 * depending on who is asking). This is what makes the masking dynamic
 * instead of a fixed field allow/deny list per class.
 */
export function MaskForRoles<T>(allowedRoles: Role[], maskFn: (value: T) => unknown) {
  return Transform(({ value, options }) => {
    if (value == null) return value;
    const activeGroups = (options?.groups ?? []) as string[];
    const isAllowed = allowedRoles.some((role) => activeGroups.includes(role));
    return isAllowed ? value : maskFn(value as T);
  });
}
