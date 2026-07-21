/**
 * Bonds data client — FRED (Federal Reserve Bank of St. Louis) treasury
 * constant-maturity yield series. Free, generous limits.
 * https://fred.stlouisfed.org/docs/api/fred/
 */
import type { DataClient, InstrumentMeta, PricePoint } from "./types";
import { cached, TTL } from "./cache";

// Routed through our own proxy: a Vercel edge function in production
// (api/fred.ts), the matching Vite middleware in dev. FRED sends no CORS
// headers, and the proxy keeps the API key server-side.
const BASE = "/api/fred";

export interface BondSeries {
  symbol: string; // FRED series id
  displayName: string;
}

export const BOND_SERIES: BondSeries[] = [
  { symbol: "DGS1MO", displayName: "US 1-Month Treasury Yield" },
  { symbol: "DGS3MO", displayName: "US 3-Month Treasury Yield" },
  { symbol: "DGS6MO", displayName: "US 6-Month Treasury Yield" },
  { symbol: "DGS1", displayName: "US 1-Year Treasury Yield" },
  { symbol: "DGS2", displayName: "US 2-Year Treasury Yield" },
  { symbol: "DGS3", displayName: "US 3-Year Treasury Yield" },
  { symbol: "DGS5", displayName: "US 5-Year Treasury Yield" },
  { symbol: "DGS7", displayName: "US 7-Year Treasury Yield" },
  { symbol: "DGS10", displayName: "US 10-Year Treasury Yield" },
  { symbol: "DGS20", displayName: "US 20-Year Treasury Yield" },
  { symbol: "DGS30", displayName: "US 30-Year Treasury Yield" },
  { symbol: "DFII10", displayName: "US 10-Year TIPS Yield (real)" },
  { symbol: "BAMLC0A0CM", displayName: "US Corporate Bond Effective Yield" },
  { symbol: "BAMLH0A0HYM2", displayName: "US High Yield Corporate Effective Yield" },
  { symbol: "IRLTLT01DEM156N", displayName: "Germany 10-Year Government Bond Yield" },
  { symbol: "IRLTLT01GBM156N", displayName: "UK 10-Year Government Bond Yield" },
  { symbol: "IRLTLT01JPM156N", displayName: "Japan 10-Year Government Bond Yield" },
];

async function fetchObservations(seriesId: string, start: string, end: string): Promise<PricePoint[]> {
  const url = `${BASE}?series_id=${seriesId}&observation_start=${start}&observation_end=${end}`;
  const res = await fetch(url);
  if (!res.ok) {
    const detail = await res.json().catch(() => null);
    throw new Error(detail?.error || `FRED lookup failed (${res.status})`);
  }
  const data = await res.json();
  const obs: Array<{ date: string; value: string }> = data?.observations ?? [];
  return obs
    .map((o) => ({ date: o.date, value: parseFloat(o.value) }))
    .filter((p) => Number.isFinite(p.value));
}

export function makeBondsClient(): DataClient {
  return {
    async getLatest(symbol) {
      const end = new Date().toISOString().slice(0, 10);
      const start = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
      const points = await cached(`bonds:latest:${symbol}`, TTL.HOUR, () => fetchObservations(symbol, start, end));
      const last = points[points.length - 1];
      if (!last) throw new Error("No recent yield data");
      return { date: last.date, value: last.value };
    },
    async getHistory(symbol, start, end) {
      return cached(`bonds:hist:${symbol}:${start}:${end}`, TTL.HOUR, () => fetchObservations(symbol, start, end));
    },
  };
}

export function bondMeta(symbol: string): InstrumentMeta {
  const series = BOND_SERIES.find((s) => s.symbol === symbol);
  return {
    assetClass: "bonds",
    symbol,
    displayName: series?.displayName ?? symbol,
    nativeCurrency: "USD",
    unit: "yield",
  };
}
