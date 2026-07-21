import { useEffect, useState } from "react";
import { usePortfolio, type Position } from "../../state/portfolio";
import { assetClassConfig, isoMonthsAgo } from "../../lib/assetClass";
import { toReturns } from "../../lib/finance/returns";
import { portfolioRisk, portfolioPnL, type PositionSeries } from "../../lib/finance/portfolio";
import { correlationMatrix } from "../../lib/finance/correlation";
import { convert, CURRENCIES } from "../../lib/data/fx";
import PositionForm from "./PositionForm";
import AggregateRiskPanel from "./AggregateRiskPanel";
import CorrelationMatrix from "./CorrelationMatrix";
import AllocationBar from "./AllocationBar";
import { money, signedMoney, signedPct } from "../../lib/format";

interface PositionView {
  position: Position;
  isBond: boolean;
  /** Unit price converted into the base currency, so a row never mixes currencies. */
  priceBase: number | null;
  costPerUnitBase: number | null;
  valueBase: number;
  costBase: number | null;
  plBase: number | null;
  plPct: number | null;
  weight: number;
  series: PositionSeries | null;
  error: string;
}

const BASE_CHOICES = ["USD", "EUR", "GBP", "INR", "JPY", "CAD", "AUD", "CHF", "SGD"].filter((c) => CURRENCIES.includes(c));

const gainClass = (v: number | null) => (v == null ? "" : v > 0 ? "teal" : v < 0 ? "red" : "");

export default function PortfolioView() {
  const { positions, addPosition, removePosition, resetToDemo, clearAll } = usePortfolio();
  const [base, setBase] = useState("USD");
  const [views, setViews] = useState<PositionView[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (positions.length === 0) {
        setViews([]);
        return;
      }
      setLoading(true);
      const end = new Date().toISOString().slice(0, 10);

      const results = await Promise.all(
        positions.map(async (p): Promise<PositionView | null> => {
          const config = assetClassConfig(p.assetClass);
          const isBond = config.metaFor(p.symbol).unit === "yield";
          try {
            const start = isoMonthsAgo(config.defaultLookbackMonths);
            const [latest, history] = await Promise.all([
              config.client.getLatest(p.symbol),
              config.client.getHistory(p.symbol, start, end),
            ]);
            const priceNative = latest.value;
            // Bonds: a yield isn't a price, so value the holding at face value and skip P&L.
            const valueNative = isBond ? p.quantity : priceNative * p.quantity;
            const valueBase = await convert(valueNative, p.valuationCcy, base);
            const priceBase = isBond ? null : await convert(priceNative, p.valuationCcy, base);

            let costBase: number | null = null;
            let costPerUnitBase: number | null = null;
            if (!isBond && p.costBasis != null) {
              costPerUnitBase = await convert(p.costBasis, p.valuationCcy, base);
              costBase = costPerUnitBase * p.quantity;
            }
            const plBase = costBase != null ? valueBase - costBase : null;
            const plPct = costBase != null && costBase > 0 ? plBase! / costBase : null;

            const { dates, returns } = toReturns(history);
            const series: PositionSeries = { key: p.id, label: p.displayName, dates, returns, currentValue: valueBase };

            return { position: p, isBond, priceBase, costPerUnitBase, valueBase, costBase, plBase, plPct, weight: 0, series, error: "" };
          } catch (e) {
            // A position that silently reads $0.00 is worse than one that says why.
            return {
              position: p, isBond, priceBase: null, costPerUnitBase: null, valueBase: 0,
              costBase: null, plBase: null, plPct: null, weight: 0, series: null,
              error: e instanceof Error ? e.message : "Could not load price",
            };
          }
        }),
      );

      if (cancelled) return;
      const rows = results.filter((r): r is PositionView => r !== null);
      const total = rows.reduce((s, r) => s + r.valueBase, 0);
      rows.forEach((r) => { r.weight = total > 0 ? r.valueBase / total : 0; });
      setViews(rows);
      setLoading(false);
    }
    load();
    return () => { cancelled = true; };
  }, [positions, base]);

  const series = views.map((v) => v.series).filter((s): s is PositionSeries => s !== null);
  const risk = series.length > 0 ? portfolioRisk(series) : null;
  const corr = series.length > 1 ? correlationMatrix(series) : null;
  const pnl = views.length > 0 ? portfolioPnL(views.map((v) => ({ valueBase: v.valueBase, costBase: v.costBase }))) : null;

  const allocation = Object.entries(
    views.reduce<Record<string, number>>((acc, v) => {
      const label = assetClassConfig(v.position.assetClass).label;
      acc[label] = (acc[label] ?? 0) + v.valueBase;
      return acc;
    }, {}),
  ).map(([label, value]) => ({ label, value }));

  return (
    <>
      <PositionForm onAdd={addPosition} />

      <section className="panel">
        <div className="chart-head">
          <h2>Portfolio</h2>
          <div className="portfolio-controls">
            <label className="base-select">
              Base currency
              <select value={base} onChange={(e) => setBase(e.target.value)}>
                {BASE_CHOICES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <button type="button" className="btn-link" onClick={resetToDemo}>Reset to sample</button>
            <button type="button" className="btn-link" onClick={clearAll}>Clear all</button>
          </div>
        </div>

        {positions.length === 0 && (
          <p className="tiny muted">No positions yet. Add one above, or reset to the sample book.</p>
        )}

        {positions.length > 0 && (
          <table className="scenarios portfolio-table">
            <thead>
              <tr>
                <th>Instrument</th>
                <th>Class</th>
                <th className="num">Quantity</th>
                <th className="num">Avg cost ({base})</th>
                <th className="num">Price ({base})</th>
                <th className="num">Value ({base})</th>
                <th className="num">P&amp;L</th>
                <th className="num">P&amp;L %</th>
                <th className="num">Weight</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {views.map((v) => {
                const p = v.position;
                return (
                  <tr key={p.id}>
                    <td>{p.displayName}</td>
                    <td className="tiny muted">{assetClassConfig(p.assetClass).label}</td>
                    <td className="num mono">{p.quantity.toLocaleString()}</td>
                    <td className="num mono">{v.costPerUnitBase != null ? money(v.costPerUnitBase, base) : "–"}</td>
                    <td className="num mono">{v.priceBase != null ? money(v.priceBase, base) : "–"}</td>
                    <td className="num mono">
                      {v.error ? <span className="red tiny">{v.error}</span> : money(v.valueBase, base)}
                    </td>
                    <td className={`num mono ${gainClass(v.plBase)}`}>{v.plBase != null ? signedMoney(v.plBase, base) : "–"}</td>
                    <td className={`num mono ${gainClass(v.plPct)}`}>{v.plPct != null ? signedPct(v.plPct) : "–"}</td>
                    <td className="num mono muted">{(v.weight * 100).toFixed(1)}%</td>
                    <td className="num"><button className="btn-link" onClick={() => removePosition(p.id)}>Remove</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {loading && <p className="note">Loading position data…</p>}

        {pnl && (
          <div className="position portfolio-totals">
            <div className="stat">
              <div className="stat-label">Total value</div>
              <div className="stat-value mono">{money(pnl.totalValue, base)}</div>
            </div>
            <div className="stat">
              <div className="stat-label">Total cost</div>
              <div className="stat-value mono">{pnl.totalCost > 0 ? money(pnl.totalCost, base) : "–"}</div>
              <div className="stat-sub">positions with a cost basis</div>
            </div>
            <div className="stat">
              <div className="stat-label">Total gain / loss</div>
              <div className={`stat-value mono ${gainClass(pnl.gain)}`}>
                {pnl.totalCost > 0 ? `${signedMoney(pnl.gain, base)} (${signedPct(pnl.gainPct)})` : "–"}
              </div>
            </div>
          </div>
        )}

        {allocation.length > 0 && <AllocationBar slices={allocation} />}
      </section>

      {risk && <AggregateRiskPanel risk={risk} ccy={base} />}
      {corr && <CorrelationMatrix labels={corr.labels} matrix={corr.matrix} />}
    </>
  );
}
