import { useEffect, useState } from "react";
import type { AssetClass, InstrumentMeta } from "../../lib/data/types";
import { assetClassConfig } from "../../lib/assetClass";
import StockBrowser from "./StockBrowser";
import CurrencyPairPicker from "./CurrencyPairPicker";

interface Props {
  assetClass: AssetClass;
  symbol: string;
  onChange: (symbol: string, displayName: string) => void;
}

export default function InstrumentPicker({ assetClass, symbol, onChange }: Props) {
  const config = assetClassConfig(assetClass);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<InstrumentMeta[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    setQuery("");
    setResults([]);
  }, [assetClass]);

  useEffect(() => {
    if (!config.supportsSearch || query.trim().length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const r = await config.client.search?.(query.trim());
        if (!cancelled) setResults(r ?? []);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query, assetClass]);

  if (assetClass === "stocks") {
    return <StockBrowser symbol={symbol} onChange={onChange} />;
  }

  if (assetClass === "fx") {
    return <CurrencyPairPicker symbol={symbol} onChange={onChange} />;
  }

  return (
    <div className="field">
      <label>Instrument</label>
      <div className="inline">
        <select
          value={symbol}
          onChange={(e) => {
            const meta = config.defaultInstruments.find((i) => i.symbol === e.target.value);
            onChange(e.target.value, meta?.displayName ?? e.target.value);
          }}
        >
          {config.defaultInstruments.map((i) => (
            <option key={i.symbol} value={i.symbol}>{i.displayName}</option>
          ))}
        </select>
        {config.supportsSearch && (
          <input
            type="text"
            placeholder="Search…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search instruments"
          />
        )}
      </div>
      {config.supportsSearch && query.trim().length >= 2 && (
        <div className="search-results">
          {searching && <div className="tiny muted">Searching…</div>}
          {!searching && results.length === 0 && <div className="tiny muted">No matches.</div>}
          {results.map((r) => (
            <button
              key={r.symbol}
              type="button"
              className="search-hit"
              onClick={() => {
                onChange(r.symbol, r.displayName);
                setQuery("");
                setResults([]);
              }}
            >
              {r.displayName}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
