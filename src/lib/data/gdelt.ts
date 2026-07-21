/**
 * News-by-date lookups (GDELT DOC 2.0), for "what was in the news around here"
 * context on a clicked chart point. Never presented as the cause of a move.
 *
 * Routed through our own /api/news proxy rather than called directly: GDELT is
 * CORS-open on a 200 but drops the CORS header on its (frequent) 429s, which
 * surfaces in the browser as an unrecoverable "Failed to fetch". The proxy sees
 * the real status, retries server-side, and caches at the edge.
 */
import type { InstrumentMeta } from "./types";
import { cached, TTL } from "./cache";

const BASE = "/api/news";

export interface Headline {
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  image?: string;
}

interface GdeltArticle {
  title: string;
  url: string;
  domain: string;
  seendate: string; // e.g. "20240301T030000Z"
  socialimage?: string;
  language?: string;
}

// Serialize calls so we never breach GDELT's 1-request-per-5s guidance.
let chain: Promise<unknown> = Promise.resolve();
function serialized<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.then(
    () => new Promise((r) => setTimeout(r, 5100)),
    () => new Promise((r) => setTimeout(r, 5100)),
  );
  return run as Promise<T>;
}

// De-duplicate concurrent requests for the same query+date. React StrictMode
// mounts effects twice in dev, which would otherwise fire two calls straight
// into a 1-per-5s limit and trip a 429.
const inFlight = new Map<string, Promise<Headline[]>>();

// Build "YYYYMMDDHHMMSS" (GDELT's format, no separators).
function stamp(d: Date): string {
  const iso = d.toISOString(); // 2024-03-01T03:00:00.000Z
  return iso.slice(0, 4) + iso.slice(5, 7) + iso.slice(8, 10) + iso.slice(11, 13) + iso.slice(14, 16) + iso.slice(17, 19);
}

/** News around a date (± windowDays) for a query. English-only, most relevant first. */
export async function getNewsAround(query: string, date: string, windowDays = 3): Promise<Headline[]> {
  const key = `gdelt:${query}:${date}:${windowDays}`;
  const pending = inFlight.get(key);
  if (pending) return pending;

  const run = cached(key, TTL.DAY, () => serialized(() => fetchWithRetry(query, date, windowDays)))
    .finally(() => inFlight.delete(key));
  inFlight.set(key, run);
  return run;
}

/** The proxy handles throttling and retries; here we just shape the result. */
async function fetchWithRetry(query: string, date: string, windowDays: number): Promise<Headline[]> {
  const center = new Date(date + (date.length <= 10 ? "T12:00:00Z" : ""));
  const from = new Date(center.getTime() - windowDays * 86_400_000);
  const to = new Date(center.getTime() + windowDays * 86_400_000);
  const q = `${query} sourcelang:english`;
  const url =
    `${BASE}?query=${encodeURIComponent(q)}` +
    `&maxrecords=10&startdatetime=${stamp(from)}&enddatetime=${stamp(to)}`;

  const res = await fetch(url);
  const data: { articles?: GdeltArticle[]; error?: string } = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `News lookup failed (${res.status})`);

  return (data?.articles ?? []).map((a) => ({
    title: a.title,
    source: a.domain,
    url: a.url,
    publishedAt: formatSeenDate(a.seendate),
    image: a.socialimage || undefined,
  }));
}

function formatSeenDate(s: string): string {
  // "20240301T030000Z" -> "2024-03-01"
  if (!s || s.length < 8) return s;
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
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
      // displayName is "Name (SYMBOL)" — the name alone searches best.
      return meta.displayName.replace(/\s*\([^)]*\)\s*$/, "").trim() || meta.symbol;
  }
}
