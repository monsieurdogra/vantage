export type AssetClass = "fx" | "stocks" | "bonds" | "crypto";

export interface PricePoint {
  date: string; // ISO date, or ISO datetime for intraday points (sorts/filters lexically the same)
  value: number; // price / rate / yield in the instrument's native unit
}

/** Options for a history request. `intraday` is a hint; only crypto/stocks honor it. */
export interface HistoryOpts {
  intraday?: boolean;
}

export type ValueUnit = "price" | "rate" | "yield";

export interface InstrumentMeta {
  assetClass: AssetClass;
  symbol: string; // "EURUSD", "AAPL", "DGS10", "bitcoin"
  displayName: string;
  nativeCurrency: string; // for money formatting; bonds/yields ignore this
  unit: ValueUnit;
}

/**
 * Shared contract every asset-class data client implements. Downstream code
 * (charts, scenario tables, risk math) only ever sees PricePoint[] — it does
 * not need to know which provider or asset class produced them.
 */
export interface DataClient {
  getLatest(symbol: string): Promise<{ date: string; value: number }>;
  getHistory(symbol: string, start: string, end: string, opts?: HistoryOpts): Promise<PricePoint[]>;
  search?(query: string): Promise<InstrumentMeta[]>;
}
