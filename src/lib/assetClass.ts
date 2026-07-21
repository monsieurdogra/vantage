import type { AssetClass, DataClient, InstrumentMeta } from "./data/types";
import { makeFxClient, POPULAR_FX_PAIRS, fxMeta, isoMonthsAgo } from "./data/fx";
import { makeBondsClient, BOND_SERIES, bondMeta } from "./data/bonds";
import { makeCryptoClient, COINS, cryptoMeta } from "./data/crypto";
import { makeStocksClient, stockMeta } from "./data/stocks";
import { STOCK_UNIVERSE } from "./data/stockUniverse";

export type ScenarioMode = "multiplicative" | "additive-bps";

export interface AssetClassConfig {
  label: string;
  client: DataClient;
  scenarioMode: ScenarioMode;
  defaultLookbackMonths: number;
  /** Static list of instruments to show in a dropdown; stocks/crypto also support free-text search. */
  defaultInstruments: InstrumentMeta[];
  metaFor(symbol: string): InstrumentMeta;
  supportsSearch: boolean;
}

const REGISTRY: Record<AssetClass, AssetClassConfig> = {
  fx: {
    label: "FX",
    client: makeFxClient(),
    scenarioMode: "multiplicative",
    defaultLookbackMonths: 12,
    defaultInstruments: POPULAR_FX_PAIRS.map((s) => fxMeta(s)),
    metaFor: fxMeta,
    supportsSearch: false,
  },
  stocks: {
    label: "Stocks",
    client: makeStocksClient(),
    scenarioMode: "multiplicative",
    defaultLookbackMonths: 12,
    defaultInstruments: STOCK_UNIVERSE.map((s) => stockMeta(s.symbol, `${s.name} (${s.symbol})`)),
    metaFor: (symbol) => stockMeta(symbol),
    supportsSearch: true,
  },
  bonds: {
    label: "Bonds",
    client: makeBondsClient(),
    scenarioMode: "additive-bps",
    defaultLookbackMonths: 24,
    defaultInstruments: BOND_SERIES.map((s) => bondMeta(s.symbol)),
    metaFor: bondMeta,
    supportsSearch: false,
  },
  crypto: {
    label: "Crypto",
    client: makeCryptoClient(),
    scenarioMode: "multiplicative",
    defaultLookbackMonths: 12,
    defaultInstruments: COINS.map((c) => cryptoMeta(c.id)),
    metaFor: cryptoMeta,
    supportsSearch: true,
  },
};

export function assetClassConfig(ac: AssetClass): AssetClassConfig {
  return REGISTRY[ac];
}

export const ASSET_CLASSES: AssetClass[] = ["fx", "stocks", "bonds", "crypto"];

export { isoMonthsAgo };
