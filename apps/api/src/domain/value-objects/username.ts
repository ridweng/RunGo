export function normalizeUsername(username: string): string {
  return username.trim().replace(/\s+/g, "_").toLowerCase();
}
