/**
 * React key for a form that edits one server record (contract C-2 / C-4).
 *
 * The key combines the record id with the record's CURRENT `updated_at` string. When the server supplies a new
 * version (after "Reload latest", or after a successful save is revalidated), the key changes and React mounts a
 * fresh form: new default values and a new concurrency token together, so a stale form can never keep showing
 * old numbers next to a new token. While the version is unchanged (for example after a conflict, or after a
 * permission refresh that did not change the record) the key is identical, the form is NOT remounted, and what
 * the user typed is preserved.
 *
 * `updated_at` is used exactly as the server sent it. It is never parsed, formatted or passed through `Date`:
 * that would drop PostgreSQL's microseconds, and two different versions could then share one key.
 * When the page does not supply `updated_at` yet, the key falls back to the id alone.
 */
export function versionedKey(id: string, updatedAt?: string | null): string {
  return `${id}:${updatedAt ?? ''}`;
}
