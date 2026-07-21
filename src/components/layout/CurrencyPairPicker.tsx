import { CURRENCIES } from "../../lib/data/fx";

interface Props {
  symbol: string; // "BASE_QUOTE"
  onChange: (symbol: string, displayName: string) => void;
}

/** Two dropdowns (base / quote) that build any BASE_QUOTE FX pair. */
export default function CurrencyPairPicker({ symbol, onChange }: Props) {
  const [base, quote] = symbol.split("_");

  function emit(nextBase: string, nextQuote: string) {
    // Never allow a same-currency pair; nudge the other leg if they collide.
    let b = nextBase;
    let q = nextQuote;
    if (b === q) {
      const fallback = CURRENCIES.find((c) => c !== b) ?? "USD";
      if (nextBase !== base) q = fallback;
      else b = fallback;
    }
    onChange(`${b}_${q}`, `${b} / ${q}`);
  }

  function swap() {
    onChange(`${quote}_${base}`, `${quote} / ${base}`);
  }

  return (
    <div className="field">
      <label>Currency pair</label>
      <div className="inline pair-picker">
        <select value={base} aria-label="Base currency" onChange={(e) => emit(e.target.value, quote)}>
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <button type="button" className="btn-swap" title="Swap currencies" aria-label="Swap currencies" onClick={swap}>
          ⇄
        </button>
        <select value={quote} aria-label="Quote currency" onChange={(e) => emit(base, e.target.value)}>
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      <p className="muted tiny">Rate shown as {quote} per 1 {base}.</p>
    </div>
  );
}
