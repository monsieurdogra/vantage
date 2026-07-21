/** Formatting helpers for money and rates. */

export function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    // Fallback if the currency code is not recognised by Intl.
    return `${currency} ${amount.toFixed(2)}`;
  }
}

/** Signed money, e.g. "+€230.00" / "-€180.00". */
export function signedMoney(amount: number, currency: string): string {
  const sign = amount > 0 ? "+" : amount < 0 ? "-" : "";
  return sign + money(Math.abs(amount), currency);
}

export function rate(value: number): string {
  return value.toFixed(4);
}

export function pct(value: number, digits = 1): string {
  return `${(value * 100).toFixed(digits)}%`;
}

/** Signed percent, e.g. "+12.3%" / "-4.5%". */
export function signedPct(value: number, digits = 1): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${(value * 100).toFixed(digits)}%`;
}

/** A yield/rate expressed in percent already, e.g. 4.253 -> "4.25%". */
export function yieldPct(value: number, digits = 2): string {
  return `${value.toFixed(digits)}%`;
}

export function bps(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(0)}bp`;
}

export function plainNumber(value: number, currency: string): string {
  if (currency === "%") return yieldPct(value);
  return money(value, currency);
}
