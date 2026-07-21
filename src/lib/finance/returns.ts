import type { PricePoint } from "../data/types";

/** Simple period-over-period returns, aligned by date order. */
export function toReturns(points: PricePoint[]): { dates: string[]; returns: number[] } {
  const dates: string[] = [];
  const returns: number[] = [];
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1].value;
    const curr = points[i].value;
    if (prev === 0) continue;
    dates.push(points[i].date);
    returns.push((curr - prev) / prev);
  }
  return { dates, returns };
}

export function mean(xs: number[]): number {
  if (xs.length === 0) return 0;
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

export function stdev(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  const variance = xs.reduce((acc, x) => acc + (x - m) ** 2, 0) / (xs.length - 1);
  return Math.sqrt(variance);
}

/** Annualize a daily volatility (stdev of daily returns), ~252 trading days. */
export function annualizeVol(dailyStdev: number): number {
  return dailyStdev * Math.sqrt(252);
}

/** Total return over the whole window (last vs first), as a decimal. */
export function totalReturn(points: PricePoint[]): number {
  if (points.length < 2) return 0;
  const first = points[0].value;
  const last = points[points.length - 1].value;
  if (first === 0) return 0;
  return (last - first) / first;
}

/** Fractional years spanned by the series, from its first and last dates. */
export function yearsSpanned(points: PricePoint[]): number {
  if (points.length < 2) return 0;
  const ms = new Date(points[points.length - 1].date).getTime() - new Date(points[0].date).getTime();
  return ms / (365.25 * 24 * 3600 * 1000);
}

/** Compound annual growth rate over the window. Descriptive of the past, not a forecast. */
export function cagr(points: PricePoint[]): number {
  const years = yearsSpanned(points);
  if (years <= 0 || points.length < 2) return 0;
  const first = points[0].value;
  const last = points[points.length - 1].value;
  if (first <= 0 || last <= 0) return totalReturn(points);
  return Math.pow(last / first, 1 / years) - 1;
}

/** Deepest peak-to-trough decline over the window, as a negative decimal. */
export function maxDrawdown(points: PricePoint[]): number {
  let runningMax = -Infinity;
  let worst = 0;
  for (const p of points) {
    if (p.value > runningMax) runningMax = p.value;
    if (runningMax > 0) {
      const dd = (p.value - runningMax) / runningMax;
      if (dd < worst) worst = dd;
    }
  }
  return worst;
}

/** Largest single-period gain and loss in the return series, as decimals. */
export function bestWorstDay(returns: number[]): { best: number; worst: number } {
  if (returns.length === 0) return { best: 0, worst: 0 };
  let best = -Infinity;
  let worst = Infinity;
  for (const r of returns) {
    if (r > best) best = r;
    if (r < worst) worst = r;
  }
  return { best, worst };
}

/** Share of periods with a positive return, as a decimal (0–1). */
export function pctPositiveDays(returns: number[]): number {
  if (returns.length === 0) return 0;
  return returns.filter((r) => r > 0).length / returns.length;
}
