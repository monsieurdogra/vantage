/**
 * Curated, hand-maintained market events. No API, ships in the bundle.
 * Factual descriptions only — never a claimed cause of a specific price move,
 * just "on this date, this happened."
 */
import type { AssetClass } from "./types";

export interface MarketEvent {
  date: string;
  title: string;
  description: string;
  scope: { assetClass?: AssetClass; symbol?: string }; // omitted assetClass = applies to all
}

export const MARKET_EVENTS: MarketEvent[] = [
  { date: "2020-03-09", title: "COVID-19 market crash begins", description: "Global equity, oil, and crypto markets fell sharply as pandemic lockdowns began.", scope: {} },
  { date: "2020-03-15", title: "Fed cuts rates to zero", description: "US Federal Reserve cut its target rate to 0-0.25% and launched large-scale asset purchases.", scope: { assetClass: "bonds" } },
  { date: "2022-02-24", title: "Russia invades Ukraine", description: "Full-scale invasion triggered sharp moves in energy, commodities, and safe-haven currencies.", scope: {} },
  { date: "2022-03-16", title: "Fed begins 2022 hiking cycle", description: "First of a series of rate hikes to combat post-pandemic inflation, the fastest tightening cycle in decades.", scope: { assetClass: "bonds" } },
  { date: "2022-09-26", title: "UK gilt crisis", description: "UK mini-budget triggered a sharp selloff in gilts, forcing Bank of England intervention.", scope: { assetClass: "bonds" } },
  { date: "2022-11-11", title: "FTX collapse", description: "Major crypto exchange FTX filed for bankruptcy, triggering a broad crypto selloff.", scope: { assetClass: "crypto" } },
  { date: "2020-05-11", title: "Bitcoin third halving", description: "Bitcoin's block reward halved from 12.5 to 6.25 BTC.", scope: { assetClass: "crypto", symbol: "bitcoin" } },
  { date: "2024-04-20", title: "Bitcoin fourth halving", description: "Bitcoin's block reward halved from 6.25 to 3.125 BTC.", scope: { assetClass: "crypto", symbol: "bitcoin" } },
  { date: "2023-03-10", title: "Silicon Valley Bank collapse", description: "SVB failure triggered a US regional banking crisis and a sharp rally in short-dated Treasuries.", scope: {} },
  { date: "2016-06-24", title: "Brexit referendum result", description: "UK voted to leave the EU; GBP fell sharply against major currencies.", scope: { assetClass: "fx" } },
  { date: "2015-01-15", title: "Swiss National Bank removes EUR/CHF floor", description: "SNB abandoned its 1.20 EUR/CHF floor, causing an extreme one-day CHF appreciation.", scope: { assetClass: "fx" } },
  { date: "2023-10-19", title: "US 10-year yield tops 5%", description: "10-year Treasury yield briefly exceeded 5% for the first time since 2007.", scope: { assetClass: "bonds", symbol: "DGS10" } },
];

export function eventsFor(assetClass: AssetClass, symbol: string): MarketEvent[] {
  return MARKET_EVENTS.filter((e) => {
    if (e.scope.symbol) return e.scope.symbol === symbol;
    if (e.scope.assetClass) return e.scope.assetClass === assetClass;
    return true;
  });
}
