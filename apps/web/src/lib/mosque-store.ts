"use client";

/**
 * Client-side "active mosque" selection for SUPER_ADMIN, who has no home
 * mosque (`user.mosqueId === null`) and must pick one to act on — every
 * operational endpoint 400s via `resolveMosqueId` without it. Mosque-scoped
 * roles ignore this entirely since the API prefers `user.mosqueId` over any
 * explicit value. Read by `apiClient` (lib/api-client.ts) to stamp every
 * request's query params; written by `MosqueSwitcher`.
 */

const STORAGE_KEY = "mcms.activeMosqueId";

let activeMosqueId: string | null =
  typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : null;

const listeners = new Set<() => void>();

export function getActiveMosqueId(): string | null {
  return activeMosqueId;
}

export function setActiveMosqueId(id: string | null): void {
  activeMosqueId = id;
  if (typeof window !== "undefined") {
    if (id) window.localStorage.setItem(STORAGE_KEY, id);
    else window.localStorage.removeItem(STORAGE_KEY);
  }
  listeners.forEach((listener) => listener());
}

export function subscribeActiveMosqueId(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
