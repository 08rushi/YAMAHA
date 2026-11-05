/**
 * UI VISIBILITY HELPERS ONLY. THIS IS NOT A SECURITY CHECK.
 *
 * Permissions decide what the interface shows. Server-side authorization decides what a user may actually do,
 * and every server action and page must enforce its own permission. A user must never gain access by
 * navigating to a hidden route or calling a Server Action directly (decision of 2026-11-06).
 *
 * The server computes the permission set per request and passes it down as a unique, sorted, read-only
 * array (C-9). These helpers hardcode no permission identifiers: callers pass the identifiers they need.
 * An identifier the caller never asks about (an unknown or future one) is simply never matched, so unknown
 * permissions are ignored by navigation (C-11). Legacy identifiers are ordinary strings here and carry no
 * special meaning: they never stand in for a granular permission.
 */

export type PermissionList = readonly string[] | null | undefined;

/** Defensive normalization of whatever reached the client: keep non-empty strings, unique and sorted. */
export function normalizePermissions(input: unknown): readonly string[] {
  if (!Array.isArray(input)) return [];
  const cleaned = input
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item !== '');
  return [...new Set(cleaned)].sort();
}

/** True only on an exact, case-sensitive match. */
export function can(permissions: PermissionList, id: string): boolean {
  return Array.isArray(permissions) && permissions.includes(id);
}

/** True if at least one of `ids` is held. An empty list of ids is false. */
export function canAny(permissions: PermissionList, ids: readonly string[]): boolean {
  return ids.some((id) => can(permissions, id));
}

/** True if every one of `ids` is held. An empty list of ids is true (nothing is required). */
export function canAll(permissions: PermissionList, ids: readonly string[]): boolean {
  return ids.every((id) => can(permissions, id));
}

export interface VisibilityRule {
  /** Identifiers the item needs. Empty means no permission is required to show it. */
  requires: readonly string[];
  /** `any` (default): one of them is enough. `all`: every one is needed. */
  mode?: 'any' | 'all';
}

/** Whether a navigation item or dashboard section should be shown. Visibility only. */
export function isVisible(permissions: PermissionList, rule: VisibilityRule): boolean {
  if (rule.requires.length === 0) return true;
  return rule.mode === 'all' ? canAll(permissions, rule.requires) : canAny(permissions, rule.requires);
}
