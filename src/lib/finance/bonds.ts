/**
 * Bond math. Like fx.ts, no forecasting: the only "future" number is the
 * yield-curve-implied forward yield, a legitimate no-arbitrage-style estimate
 * from the current curve shape — not a prediction of where yields will be.
 *
 * We approximate the forward yield between two maturities using a simple
 * linear interpolation of the current curve slope (a coarse but honest
 * stand-in for a full forward-rate-curve bootstrap, which needs the full
 * curve, not just two points).
 */

export interface CurvePoint {
  maturityYears: number;
  yieldPct: number; // e.g. 4.25 = 4.25%
}

/**
 * Implied forward yield for `forwardYears` ahead, given the current spot
 * yield and the curve's slope between two known maturities. Not a forecast —
 * it's what the current curve already implies is fair.
 */
export function impliedForwardYield(curve: CurvePoint[], forwardYears: number): number | null {
  if (curve.length < 2) return null;
  const sorted = [...curve].sort((a, b) => a.maturityYears - b.maturityYears);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (last.maturityYears === first.maturityYears) return null;
  const slope = (last.yieldPct - first.yieldPct) / (last.maturityYears - first.maturityYears);
  return first.yieldPct + slope * (forwardYears - first.maturityYears);
}

/** Modified duration approximation for a coupon bond, in years. */
export function modifiedDuration(couponPct: number, yieldPct: number, years: number): number {
  const y = yieldPct / 100;
  const c = couponPct / 100;
  if (y === 0) return years;
  const macaulay =
    (1 + y) / y - (1 + y + years * (c - y)) / (c * (Math.pow(1 + y, years) - 1) + y);
  return macaulay / (1 + y);
}

/** DV01: dollar value change for a 1bp yield move, per 100 of face value. */
export function dv01(price: number, duration: number): number {
  return (price * duration) / 10_000;
}

/** Price impact in home currency for a `bpsMove` change in yield, given duration. */
export function yieldScenarioValue(faceValue: number, duration: number, bpsMove: number): number {
  return -faceValue * duration * (bpsMove / 10_000);
}
