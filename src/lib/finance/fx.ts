/**
 * Pure finance helpers.
 *
 * DESIGN RULE: there is no forecasting in this file, on purpose.
 * FX rates are close to a random walk over short and medium horizons, so past
 * trend has almost no power to predict the future rate. Every "future" number
 * here is one of two honest things:
 *   1. A market-IMPLIED forward, derived from the interest rate differential
 *      (covered interest rate parity). It is a no-arbitrage fair value, not a
 *      prediction of where the rate will actually be.
 *   2. A user-chosen SCENARIO ("what if it moves 5%"), which shows exposure,
 *      not a claim about likelihood.
 *
 * Convention used throughout the app:
 *   "homePerTarget" = units of the user's HOME currency to buy 1 unit of the
 *   TARGET currency they need. If home = EUR and target = USD, a homePerTarget
 *   of 0.92 means it costs EUR 0.92 to buy USD 1.
 */

/**
 * Covered interest rate parity forward rate (simple interest form).
 *
 * F = S * (1 + iHome * t) / (1 + iTarget * t)
 *
 * @param spot        current homePerTarget rate
 * @param iHome       annual interest rate of the HOME currency, as a decimal (0.04 = 4%)
 * @param iTarget     annual interest rate of the TARGET currency, as a decimal
 * @param years       time to the future date, in years
 * @returns the market-implied forward homePerTarget rate. NOT a prediction.
 */
export function forwardRate(
  spot: number,
  iHome: number,
  iTarget: number,
  years: number,
): number {
  if (years <= 0) return spot;
  return (spot * (1 + iHome * years)) / (1 + iTarget * years);
}

/** Cost in HOME currency to obtain `amountTarget` of the target currency. */
export function costInHome(amountTarget: number, homePerTarget: number): number {
  return amountTarget * homePerTarget;
}

export interface Scenario {
  label: string;
  movePct: number; // e.g. -0.10, -0.05, 0, 0.05, 0.10
  rate: number; // shocked homePerTarget rate
  cost: number; // cost in home currency at that rate
  deltaVsNow: number; // cost difference vs the current-rate cost (positive = more expensive)
}

/**
 * Build a symmetric set of what-if scenarios around the current rate.
 * A POSITIVE move means the target currency gets more expensive in home terms,
 * which is the downside for someone who needs to BUY the target currency later.
 */
export function buildScenarios(
  amountTarget: number,
  homePerTargetNow: number,
  moves: number[] = [-0.1, -0.05, 0, 0.05, 0.1],
): Scenario[] {
  const baseCost = costInHome(amountTarget, homePerTargetNow);
  return moves.map((m) => {
    const rate = homePerTargetNow * (1 + m);
    const cost = costInHome(amountTarget, rate);
    return {
      label: m === 0 ? "Today" : `${m > 0 ? "+" : ""}${(m * 100).toFixed(0)}%`,
      movePct: m,
      rate,
      cost,
      deltaVsNow: cost - baseCost,
    };
  });
}

/**
 * True cost of a provider markup versus the mid-market rate.
 * Most consumer FX (bank cards, transfer apps) hides a spread of ~1-4% on top
 * of the mid-market rate. This surfaces it in money terms.
 */
export function providerCost(
  midMarketCost: number,
  markupPct: number,
): { cost: number; fee: number } {
  const fee = midMarketCost * markupPct;
  return { cost: midMarketCost + fee, fee };
}

/** Fractional years between two dates (365.25-day year). Never negative. */
export function yearsBetween(from: Date, to: Date): number {
  const ms = to.getTime() - from.getTime();
  return Math.max(0, ms / (365.25 * 24 * 3600 * 1000));
}
