import { useEffect, useMemo, useState } from "react";
import { STOCK_UNIVERSE, INDUSTRIES, COUNTRIES } from "../../lib/data/stockUniverse";
import { assetClassConfig } from "../../lib/assetClass";
import type { InstrumentMeta } from "../../lib/data/types";

interface Props {
  symbol: string;
  onChange: (symbol: string, displayName: string) => void;
}

// 0 = show everything that matches the filters.
const COUNTS = [25, 50, 100, 0];

export default function StockBrowser({ symbol, onChange }: Props) {
  const [industry, setIndustry] = useState<string>("All");
  const [country, setCountry] = useState<string>("All");
  const [count, setCount] = useState<number>(25);
  const [query, setQuery] = useState("");
  const [liveResults, setLiveResults] = useState<InstrumentMeta[]>([]);
  const [liveSearching, setLiveSearching] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = STOCK_UNIVERSE.filter((s) => {
      if (industry !== "All" && s.industry !== industry) return false;
      if (country !== "All" && s.country !== country) return false;
      if (q && !s.symbol.toLowerCase().includes(q) && !s.name.toLowerCase().includes(q)) return false;
      return true;
    });
    // A "top N" cap applied across all industries hides whole groups (ETFs sit
    // last in the list), so only cap when the user asked for a capped view.
    return count > 0 ? matches.slice(0, count) : matches;
  }, [industry, country, count, query]);

  // If the curated list has no matches, fall back to a live Yahoo Finance
  // symbol search — this is what makes "any ticker" actually reachable.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2 || filtered.length > 0) {
      setLiveResults([]);
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      setLiveSearching(true);
      try {
        const r = await assetClassConfig("stocks").client.search?.(q);
        if (!cancelled) setLiveResults(r ?? []);
      } catch {
        if (!cancelled) setLiveResults([]);
      } finally {
        if (!cancelled) setLiveSearching(false);
      }
    }, 400);
    return () => { cancelled = true; clearTimeout(t); };
  }, [query, filtered.length]);

  return (
    <div className="exchange-browser">
      <input
        className="ticker-search"
        type="text"
        placeholder="Search any ticker or name…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search stocks and ETFs"
      />
      {query.trim().length >= 2 && filtered.length === 0 && (
        <div className="search-results">
          {liveSearching && <div className="tiny muted">Searching full market…</div>}
          {!liveSearching && liveResults.length === 0 && <div className="tiny muted">No matches.</div>}
          {liveResults.map((r) => (
            <button key={r.symbol} type="button" className="search-hit" onClick={() => onChange(r.symbol, r.displayName)}>
              {r.displayName}
            </button>
          ))}
        </div>
      )}
      <div className="filter-row">
        <select value={industry} onChange={(e) => setIndustry(e.target.value)} aria-label="Filter by industry">
          <option>All</option>
          {INDUSTRIES.map((i) => <option key={i}>{i}</option>)}
        </select>
        <select value={country} onChange={(e) => setCountry(e.target.value)} aria-label="Filter by country">
          <option>All</option>
          {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={count} onChange={(e) => setCount(parseInt(e.target.value, 10))} aria-label="Number to show">
          {COUNTS.map((n) => <option key={n} value={n}>{n === 0 ? "Show all" : `Top ${n}`}</option>)}
        </select>
        <span className="tiny muted">{filtered.length} shown</span>
      </div>
      <div className="ticker-table-wrap">
        <table className="ticker-table">
          <thead>
            <tr>
              <th>Symbol</th>
              <th>Name</th>
              <th>Industry</th>
              <th>Country</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((s) => (
              <tr
                key={s.symbol}
                className={s.symbol === symbol ? "ticker-row selected" : "ticker-row"}
                onClick={() => onChange(s.symbol, `${s.name} (${s.symbol})`)}
              >
                <td className="mono">{s.symbol}</td>
                <td>{s.name}</td>
                <td className="tiny muted">{s.industry}</td>
                <td className="tiny muted">{s.country}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
