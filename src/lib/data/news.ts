/**
 * News-by-date lookups for "what was in the news around here" context on a
 * clicked chart point. Shown as context only, never as the cause of a move.
 *
 * Routed through our own /api/news proxy: the upstream is RSS with no CORS
 * headers, so the proxy fetches it, parses it to JSON, and edge-caches the
 * result (a historical window never changes).
 */
import type { InstrumentMeta } from "./types";
import { cached, TTL } from "./cache";

const BASE = "/api/news";

export interface Headline {
  title: string;
  source: string;
  url: string;
  publishedAt: string;
}

// De-duplicate concurrent requests for the same window. React StrictMode mounts
// effects twice in dev, which would otherwise fire the same lookup twice.
const inFlight = new Map<string, Promise<Headline[]>>();

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Headlines from around `date` (± windowDays) for a query. */
export async function getNewsAround(query: string, date: string, windowDays = 3): Promise<Headline[]> {
  const key = `news:${query}:${date}:${windowDays}`;
  const pending = inFlight.get(key);
  if (pending) return pending;

  const run = cached(key, TTL.DAY, async () => {
    const center = new Date(date.length > 10 ? date : `${date}T12:00:00Z`);
    const from = iso(new Date(center.getTime() - windowDays * 86_400_000));
    const to = iso(new Date(center.getTime() + windowDays * 86_400_000));
    const res = await fetch(
      `${BASE}?query=${encodeURIComponent(query)}&from=${from}&to=${to}&limit=10`,
    );
    const data: { articles?: Headline[]; error?: string } = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || `News lookup failed (${res.status})`);
    return data.articles ?? [];
  }).finally(() => inFlight.delete(key));

  inFlight.set(key, run);
  return run;
}

/** A focused, human-readable news query for an instrument. */
export function newsQuery(meta: InstrumentMeta): string {
  switch (meta.assetClass) {
    case "fx": {
      const [base, quote] = meta.symbol.split("_");
      return `${base} ${quote} exchange rate`;
    }
    case "bonds":
      return meta.displayName; // e.g. "US 10-Year Treasury Yield"
    case "crypto":
    case "stocks":
    default:
      // displayName is "Name (SYMBOL)"; the name alone searches best.
      return meta.displayName.replace(/\s*\([^)]*\)\s*$/, "").trim() || meta.symbol;
  }
}
