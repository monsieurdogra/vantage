/**
 * Chart time-range presets. Each resolves to a concrete { start, end } window
 * plus whether intraday granularity should be requested (only crypto/stocks
 * honor it; FX/bonds fall back to daily closes).
 */

export type TimeRange = "1D" | "1W" | "1M" | "6M" | "YTD" | "1Y" | "5Y" | "MAX";

export const TIME_RANGES: TimeRange[] = ["1D", "1W", "1M", "6M", "YTD", "1Y", "5Y", "MAX"];

export const RANGE_LABELS: Record<TimeRange, string> = {
  "1D": "1D",
  "1W": "1W",
  "1M": "1M",
  "6M": "6M",
  YTD: "YTD",
  "1Y": "1Y",
  "5Y": "5Y",
  MAX: "Max",
};

// Providers clamp to their own earliest available date, so a single old floor
// is fine for "MAX" across FX (ECB ~1999), stocks, bonds, and crypto.
const MAX_FLOOR = "1990-01-01";

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Resolve a range preset to an absolute window and desired granularity. */
export function resolveRange(range: TimeRange): { start: string; end: string; intraday: boolean } {
  const now = new Date();
  const end = iso(now);
  const start = new Date(now);
  let intraday = false;

  switch (range) {
    case "1D":
      start.setDate(start.getDate() - 1);
      intraday = true;
      break;
    case "1W":
      start.setDate(start.getDate() - 7);
      intraday = true;
      break;
    case "1M":
      start.setMonth(start.getMonth() - 1);
      break;
    case "6M":
      start.setMonth(start.getMonth() - 6);
      break;
    case "YTD":
      start.setMonth(0, 1);
      break;
    case "1Y":
      start.setFullYear(start.getFullYear() - 1);
      break;
    case "5Y":
      start.setFullYear(start.getFullYear() - 5);
      break;
    case "MAX":
      return { start: MAX_FLOOR, end, intraday: false };
  }

  return { start: iso(start), end, intraday };
}

/** A reasonable default range per asset class (kept close to the old fixed lookback). */
export function defaultRange(): TimeRange {
  return "1Y";
}
