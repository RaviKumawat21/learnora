/**
 * Strips PostgREST filter operator characters so user search strings cannot break `.or()`/`.ilike()` filters.
 */
export function sanitizePostgrestSearch(raw: string): string {
  return raw.replace(/[,()*%]/g, " ").trim();
}
