/**
 * Value-at-Risk / Expected Shortfall — purely descriptive statistics of
 * historical variability. NOT a prediction of future loss; a summary of how
 * much this instrument has moved in the past, at a given confidence level.
 */
import { mean, stdev, annualizeVol, toReturns, cagr, totalReturn, maxDrawdown, bestWorstDay, pctPositiveDays } from "./returns";
import type { PricePoint } from "../data/types";

export interface RiskSummary {
  volatilityAnnualized: number; // as a decimal, e.g. 0.22 = 22%
  var95_1d: number; // 1-day 95% historical VaR, as a decimal loss (positive = loss)
  es95_1d: number; // 1-day 95% expected shortfall, as a decimal loss
  method: "historical";
  lookbackDays: number;
}

/** Richer descriptive summary computed from the price series (needs prices, not just returns). */
export interface HistorySummary extends RiskSummary {
  cagr: number; // annualized return over the window, decimal
  totalReturn: number; // whole-window return, decimal
  maxDrawdown: number; // deepest peak-to-trough decline, negative decimal
  bestDay: number; // largest single-period gain, decimal
  worstDay: number; // largest single-period loss, decimal
  pctPositiveDays: number; // share of up periods, 0–1
}

/** Historical VaR: the loss at the given percentile of the historical return distribution. */
export function historicalVaR(returns: number[], confidence = 0.95): number {
  if (returns.length === 0) return 0;
  const sorted = [...returns].sort((a, b) => a - b);
  const idx = Math.floor((1 - confidence) * sorted.length);
  const worst = sorted[Math.min(idx, sorted.length - 1)];
  return Math.max(0, -worst);
}

/** Expected shortfall: average loss in the tail beyond the VaR cutoff. */
export function expectedShortfall(returns: number[], confidence = 0.95): number {
  if (returns.length === 0) return 0;
  const sorted = [...returns].sort((a, b) => a - b);
  const cutoff = Math.max(1, Math.floor((1 - confidence) * sorted.length));
  const tail = sorted.slice(0, cutoff);
  if (tail.length === 0) return historicalVaR(returns, confidence);
  return Math.max(0, -mean(tail));
}

export function riskSummary(returns: number[]): RiskSummary {
  return {
    volatilityAnnualized: annualizeVol(stdev(returns)),
    var95_1d: historicalVaR(returns, 0.95),
    es95_1d: expectedShortfall(returns, 0.95),
    method: "historical",
    lookbackDays: returns.length,
  };
}

/** Full descriptive summary of an instrument's history. All backward-looking, none predictive. */
export function describeHistory(points: PricePoint[]): HistorySummary {
  const { returns } = toReturns(points);
  const { best, worst } = bestWorstDay(returns);
  return {
    ...riskSummary(returns),
    cagr: cagr(points),
    totalReturn: totalReturn(points),
    maxDrawdown: maxDrawdown(points),
    bestDay: best,
    worstDay: worst,
    pctPositiveDays: pctPositiveDays(returns),
  };
}
