/**
 * FX data client.
 *
 * Frankfurter (https://frankfurter.dev) for both spot and history: free, no
 * key, CORS-open, ECB reference rates going back to 1999, and it handles any
 * base/quote combination. Keeping it key-free means nothing secret has to ship
 * in the client bundle for FX.
 *
 * Convention: getLatest/getHistory(from, to) return values as
 * "units of `to` per 1 unit of `from`".
 */
import type { DataClient, InstrumentMeta, PricePoint } from "./types";
import { cached, TTL } from "./cache";

const FRANKFURTER = "https://api.frankfurter.dev/v1";

export async function getLatestRate(from: string, to: string): Promise<{ date: string; rate: number }> {
  if (from === to) return { date: new Date().toISOString().slice(0, 10), rate: 1 };

  return cached(`fx:latest:${from}:${to}`, TTL.MINUTE * 30, async () => {
    const res = await fetch(`${FRANKFURTER}/latest?from=${from}&to=${to}`);
    if (!res.ok) throw new Error(`Rate lookup failed (${res.status})`);
    const data = await res.json();
    const rate = data?.rates?.[to];
    if (typeof rate !== "number") throw new Error("Rate not available for this pair");
    return { date: data.date, rate };
  });
}

/** Convert `amount` from one currency to another using the latest rate. */
export async function convert(amount: number, from: string, to: string): Promise<number> {
  if (from === to || amount === 0) return amount;
  const { rate } = await getLatestRate(from, to); // `to` per 1 `from`
  return amount * rate;
}

export async function getTimeseries(from: string, to: string, start: string, end: string): Promise<PricePoint[]> {
  if (from === to) return [];
  return cached(`fx:hist:${from}:${to}:${start}:${end}`, TTL.HOUR, async () => {
    const res = await fetch(`${FRANKFURTER}/${start}..${end}?from=${from}&to=${to}`);
    if (!res.ok) throw new Error(`History lookup failed (${res.status})`);
    const data = await res.json();
    const rates: Record<string, Record<string, number>> = data?.rates ?? {};
    return Object.entries(rates)
      .map(([date, r]) => ({ date, value: r[to] }))
      .filter((p) => typeof p.value === "number")
      .sort((a, b) => a.date.localeCompare(b.date));
  });
}

/** ISO date (YYYY-MM-DD) for `months` ago from today. */
export function isoMonthsAgo(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  return d.toISOString().slice(0, 10);
}

// Full set of currencies Frankfurter (ECB reference rates) supports.
export const CURRENCIES = [
  "USD", "EUR", "GBP", "JPY", "INR", "CHF", "AUD", "CAD", "SGD", "CNY", "SEK", "NOK", "NZD",
  "HKD", "KRW", "MXN", "ZAR", "TRY", "BRL", "PLN", "THB", "IDR", "ILS", "CZK", "DKK", "HUF",
  "PHP", "MYR", "RON", "BGN", "ISK",
];

// A handful of common pairs seeded into the dropdown; the pair picker can build
// any BASE/QUOTE combination from CURRENCIES.
export const POPULAR_FX_PAIRS = [
  "EUR_USD", "GBP_USD", "USD_JPY", "USD_INR", "USD_CAD", "AUD_USD",
  "USD_CHF", "EUR_GBP", "EUR_CAD", "USD_CNY", "USD_SGD", "NZD_USD",
];

/** Meta for a "BASE_QUOTE" FX symbol. Value = units of QUOTE per 1 BASE (e.g. USD_INR = INR per 1 USD). */
export function fxMeta(symbol: string): InstrumentMeta {
  const [base, quote] = symbol.split("_");
  return {
    assetClass: "fx",
    symbol,
    displayName: `${base} / ${quote}`,
    nativeCurrency: quote,
    unit: "rate",
  };
}

/** DataClient view: symbol is a "BASE_QUOTE" pair, e.g. "USD_INR" (INR per 1 USD). */
export function makeFxClient(): DataClient {
  const parse = (symbol: string) => {
    const [from, to] = symbol.split("_");
    return { from, to };
  };
  return {
    async getLatest(symbol) {
      const { from, to } = parse(symbol);
      const { date, rate } = await getLatestRate(from, to);
      return { date, value: rate };
    },
    async getHistory(symbol, start, end) {
      const { from, to } = parse(symbol);
      return getTimeseries(from, to, start, end);
    },
  };
}
