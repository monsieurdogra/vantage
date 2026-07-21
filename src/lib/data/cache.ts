/**
 * Small localStorage TTL cache shared by all data clients. Keeps repeat views
 * of the same instrument/range instant and stays polite to the free upstream
 * APIs (none of which we want to hammer).
 */

interface Entry<T> {
  storedAt: number;
  ttlMs: number;
  value: T;
}

export function cacheGet<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const entry: Entry<T> = JSON.parse(raw);
    if (Date.now() - entry.storedAt > entry.ttlMs) {
      localStorage.removeItem(key);
      return null;
    }
    return entry.value;
  } catch {
    return null;
  }
}

export function cacheSet<T>(key: string, value: T, ttlMs: number): void {
  try {
    const entry: Entry<T> = { storedAt: Date.now(), ttlMs, value };
    localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // storage full or unavailable — fine, just skip caching
  }
}

export async function cached<T>(key: string, ttlMs: number, fetcher: () => Promise<T>): Promise<T> {
  const hit = cacheGet<T>(key);
  if (hit !== null) return hit;
  const value = await fetcher();
  cacheSet(key, value, ttlMs);
  return value;
}

export const TTL = {
  MINUTE: 60_000,
  HOUR: 3_600_000,
  DAY: 86_400_000,
};
