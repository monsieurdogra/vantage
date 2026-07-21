import { historicalVaR, expectedShortfall } from "./var";
import type { Series } from "./correlation";

export interface PositionSeries extends Series {
  currentValue: number; // marked-to-market value in the (shared) base currency
}

export interface PnL {
  totalValue: number;
  totalCost: number; // only positions with a known cost basis
  gain: number; // totalValue (of costed positions) - totalCost
  gainPct: number;
}

/** Aggregate gain/loss across positions that have a known cost basis, in base currency. */
export function portfolioPnL(rows: Array<{ valueBase: number; costBase: number | null }>): PnL {
  const totalValue = rows.reduce((s, r) => s + r.valueBase, 0);
  const costed = rows.filter((r) => r.costBase !== null) as Array<{ valueBase: number; costBase: number }>;
  const totalCost = costed.reduce((s, r) => s + r.costBase, 0);
  const costedValue = costed.reduce((s, r) => s + r.valueBase, 0);
  const gain = costedValue - totalCost;
  return { totalValue, totalCost, gain, gainPct: totalCost > 0 ? gain / totalCost : 0 };
}

/**
 * Portfolio-level historical VaR/ES: builds a daily P&L series by summing
 * each position's value-weighted return on each common date, then applies
 * the same historical-VaR method used per-instrument. This is why portfolio
 * VaR is usually less than the sum of individual VaRs (diversification).
 */
export function portfolioReturns(positions: PositionSeries[]): { dates: string[]; pnl: number[] } {
  const allDates = new Set<string>();
  positions.forEach((p) => p.dates.forEach((d) => allDates.add(d)));
  const dates = Array.from(allDates).sort();

  const pnl = dates.map((date) => {
    let total = 0;
    for (const p of positions) {
      const idx = p.dates.indexOf(date);
      if (idx >= 0) total += p.currentValue * p.returns[idx];
    }
    return total;
  });
  return { dates, pnl };
}

export interface PortfolioRisk {
  totalValue: number;
  var95_1d: number; // in valuation currency
  es95_1d: number;
  sumOfIndividualVar: number;
  diversificationBenefit: number; // sumOfIndividualVar - var95_1d, >= 0 usually
}

export function portfolioRisk(positions: PositionSeries[]): PortfolioRisk {
  const totalValue = positions.reduce((s, p) => s + p.currentValue, 0);
  const { pnl } = portfolioReturns(positions);
  const pnlAsReturns = totalValue !== 0 ? pnl.map((x) => x / totalValue) : pnl;

  const var95_1d = historicalVaR(pnlAsReturns, 0.95) * totalValue;
  const es95_1d = expectedShortfall(pnlAsReturns, 0.95) * totalValue;

  const sumOfIndividualVar = positions.reduce(
    (sum, p) => sum + historicalVaR(p.returns, 0.95) * p.currentValue,
    0,
  );

  return {
    totalValue,
    var95_1d,
    es95_1d,
    sumOfIndividualVar,
    diversificationBenefit: Math.max(0, sumOfIndividualVar - var95_1d),
  };
}
