/**
 * Stocks data client — Yahoo Finance's public chart API (the same endpoints the
 * `yfinance` Python library wraps). Free, no API key, no daily request cap, and
 * it serves both daily closes and 5-minute intraday bars.
 *
 * Routed through our own proxy: a Vercel edge function in production
 * (api/yahoo.ts), the matching Vite middleware in dev. Yahoo sends no CORS
 * headers, so a direct browser call is blocked, same as FRED.
 *
 * This is an undocumented/unofficial endpoint: fine for an educational tool,
 * but it carries no uptime or stability guarantee.
 */
import type { DataClient, InstrumentMeta, PricePoint } from "./types";
import { cached, cacheGet, cacheSet, TTL } from "./cache";

const BASE = "/api/yahoo";

interface ChartResult {
  meta: { currency?: string; symbol: string; regularMarketPrice?: number };
  timestamp?: number[];
  indicators?: { quote?: Array<{ close?: Array<number | null> }> };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Yahoo throttles by IP and answers bursts with a 429. Retry a couple of times
 * with backoff so a single unlucky request doesn't blank out the whole view.
 */
async function fetchChart(symbol: string, query: string): Promise<ChartResult> {
  const url = `${BASE}?path=${encodeURIComponent(`v8/finance/chart/${symbol}`)}&${query}`;
  let lastStatus = 0;

  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await sleep(attempt * 1500);
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const err = data?.chart?.error;
      if (err) throw new Error(err.description || `No data for symbol "${symbol}"`);
      const result: ChartResult | undefined = data?.chart?.result?.[0];
      if (!result) throw new Error(`No data for symbol "${symbol}"`);
      return result;
    }
    if (res.status === 404) throw new Error(`No data for symbol "${symbol}"`);
    lastStatus = res.status;
    if (res.status !== 429) break;
  }

  if (lastStatus === 429) {
    throw new Error("Yahoo Finance is rate-limiting this network. Wait a minute and try again.");
  }
  throw new Error(`Yahoo Finance lookup failed (${lastStatus})`);
}

// De-duplicate concurrent fetches for the same symbol (React StrictMode mounts
// effects twice in dev, and the portfolio loads many positions at once).
const inFlight = new Map<string, Promise<PricePoint[]>>();

function once(key: string, fn: () => Promise<PricePoint[]>): Promise<PricePoint[]> {
  const pending = inFlight.get(key);
  if (pending) return pending;
  const run = fn().finally(() => inFlight.delete(key));
  inFlight.set(key, run);
  return run;
}

/**
 * One full daily history per symbol, cached and reused for BOTH getLatest and
 * every non-intraday range. Changing the range then costs zero requests, which
 * matters a lot given how aggressively Yahoo throttles.
 */
function fullDailySeries(symbol: string): Promise<PricePoint[]> {
  return once(`daily:${symbol}`, () =>
    cached(`stocks:daily:${symbol}`, TTL.HOUR * 12, async () => {
      const result = await fetchChart(symbol, "period1=0&period2=9999999999&interval=1d");
      return toPoints(result, false);
    }),
  );
}

/** Yahoo returns parallel timestamp/close arrays and pads non-trading slots with null. */
function toPoints(result: ChartResult, intraday: boolean): PricePoint[] {
  const ts = result.timestamp ?? [];
  const closes = result.indicators?.quote?.[0]?.close ?? [];
  const points: PricePoint[] = [];
  for (let i = 0; i < ts.length; i++) {
    const v = closes[i];
    if (typeof v !== "number" || !Number.isFinite(v)) continue;
    const iso = new Date(ts[i] * 1000).toISOString();
    points.push({ date: intraday ? iso : iso.slice(0, 10), value: v });
  }
  return points.sort((a, b) => a.date.localeCompare(b.date));
}

const unixSec = (d: string) => Math.floor(new Date(d).getTime() / 1000);

export function makeStocksClient(): DataClient {
  return {
    async getLatest(symbol) {
      const series = await fullDailySeries(symbol);
      const last = series[series.length - 1];
      if (!last) throw new Error("No recent price data");
      return { date: last.date, value: last.value };
    },

    async getHistory(symbol, start, end, opts) {
      if (!opts?.intraday) {
        // Served entirely from the one cached full-history fetch.
        const series = await fullDailySeries(symbol);
        return series.filter((p) => p.date >= start && p.date <= end);
      }
      // Yahoo only serves 5-minute bars for roughly the last 60 days, which
      // covers the intraday ranges (1D/1W) we ever request them for.
      const period1 = unixSec(start);
      const period2 = unixSec(end) + 86_400; // inclusive of the end date
      return once(`intraday:${symbol}:${start}:${end}`, () =>
        cached(`stocks:intraday:${symbol}:${start}:${end}`, TTL.HOUR, async () => {
          const result = await fetchChart(symbol, `period1=${period1}&period2=${period2}&interval=5m`);
          return toPoints(result, true);
        }),
      );
    },

    async search(query) {
      const cacheKey = `stocks:search:${query.toLowerCase()}`;
      const hit = cacheGet<InstrumentMeta[]>(cacheKey);
      if (hit) return hit;
      const res = await fetch(
        `${BASE}?path=${encodeURIComponent("v1/finance/search")}&q=${encodeURIComponent(query)}&quotesCount=10&newsCount=0`,
      );
      if (!res.ok) throw new Error("Yahoo Finance search failed");
      const data = await res.json();
      const quotes: Array<{ symbol: string; shortname?: string; longname?: string; quoteType?: string }> =
        data?.quotes ?? [];
      const meta: InstrumentMeta[] = quotes
        .filter((q) => q.symbol && (q.quoteType === "EQUITY" || q.quoteType === "ETF"))
        .slice(0, 10)
        .map((q) => stockMeta(q.symbol, `${q.longname || q.shortname || q.symbol} (${q.symbol})`));
      cacheSet(cacheKey, meta, TTL.DAY);
      return meta;
    },
  };
}

export function stockMeta(symbol: string, displayName?: string): InstrumentMeta {
  return {
    assetClass: "stocks",
    symbol,
    displayName: displayName ?? symbol,
    nativeCurrency: "USD",
    unit: "price",
  };
}
