/**
 * GDELT DOC 2.0 news client. Free, no key, and CORS-open, so unlike NewsAPI it
 * works in a deployed browser build — not just localhost. Returns real news
 * articles filtered to a date window, for "what was in the news around here"
 * context on a clicked chart point. Never presented as the cause of a move.
 *
 * GDELT asks for <= 1 request / 5s; we serialize requests and cache results.
 */
import type { InstrumentMeta } from "./types";
import { cached, TTL } from "./cache";

const BASE = "https://api.gdeltproject.org/api/v2/doc/doc";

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

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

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

/**
 * GDELT throttles hard and answers a 429 with a plain-text notice rather than
 * JSON. One spaced-out retry turns most of those into a successful lookup.
 */
async function fetchWithRetry(query: string, date: string, windowDays: number): Promise<Headline[]> {
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0) await sleep(6000);
    const center = new Date(date + (date.length <= 10 ? "T12:00:00Z" : ""));
    const from = new Date(center.getTime() - windowDays * 86_400_000);
    const to = new Date(center.getTime() + windowDays * 86_400_000);
    const q = `${query} sourcelang:english`;
    const url =
      `${BASE}?query=${encodeURIComponent(q)}&mode=artlist&format=json&sort=hybridrel` +
      `&maxrecords=10&startdatetime=${stamp(from)}&enddatetime=${stamp(to)}`;

    let text: string;
    try {
      const res = await fetch(url);
      text = await res.text();
      if (!res.ok && res.status !== 429) throw new Error(`News lookup failed (${res.status})`);
    } catch (e) {
      if (attempt === 1) throw e instanceof Error ? e : new Error("News lookup failed.");
      continue;
    }

    try {
      const data: { articles?: GdeltArticle[] } = JSON.parse(text);
      return (data?.articles ?? []).map((a) => ({
        title: a.title,
        source: a.domain,
        url: a.url,
        publishedAt: formatSeenDate(a.seendate),
        image: a.socialimage || undefined,
      }));
    } catch {
      // Non-JSON body means the rate-limit notice; fall through to the retry.
      if (attempt === 1) {
        throw new Error("News service is rate-limiting right now. Wait a few seconds and click again.");
      }
    }
  }
  return [];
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
