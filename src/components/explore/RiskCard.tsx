import type { HistorySummary } from "../../lib/finance/var";
import { pct, signedPct } from "../../lib/format";

interface Props {
  risk: HistorySummary;
}

const gainClass = (v: number) => (v > 0 ? "teal" : v < 0 ? "red" : "");

export default function RiskCard({ risk }: Props) {
  return (
    <div className="panel">
      <h2>Historical risk &amp; return</h2>
      <p className="section-lede">
        Based on how this instrument has actually moved over the selected window. Describes past
        variability and returns, not a prediction of future performance.
      </p>
      <div className="risk-grid">
        <div className="stat">
          <div className="stat-label">Annualized return (CAGR)</div>
          <div className={`stat-value mono ${gainClass(risk.cagr)}`}>{signedPct(risk.cagr)}</div>
          <div className="stat-sub">compound, over the window</div>
        </div>
        <div className="stat">
          <div className="stat-label">Total return</div>
          <div className={`stat-value mono ${gainClass(risk.totalReturn)}`}>{signedPct(risk.totalReturn)}</div>
          <div className="stat-sub">start to end of window</div>
        </div>
        <div className="stat">
          <div className="stat-label">Annualized volatility</div>
          <div className="stat-value mono">{pct(risk.volatilityAnnualized)}</div>
          <div className="stat-sub">stdev of returns, annualized</div>
        </div>
        <div className="stat">
          <div className="stat-label">Max drawdown</div>
          <div className="stat-value mono red">{signedPct(risk.maxDrawdown)}</div>
          <div className="stat-sub">deepest peak-to-trough drop</div>
        </div>
        <div className="stat">
          <div className="stat-label">Best / worst period</div>
          <div className="stat-value mono">
            <span className="teal">{signedPct(risk.bestDay)}</span>
            {" / "}
            <span className="red">{signedPct(risk.worstDay)}</span>
          </div>
          <div className="stat-sub">single-period extremes</div>
        </div>
        <div className="stat">
          <div className="stat-label">Positive periods</div>
          <div className="stat-value mono">{pct(risk.pctPositiveDays)}</div>
          <div className="stat-sub">share of up periods</div>
        </div>
        <div className="stat">
          <div className="stat-label">1-day VaR (95%)</div>
          <div className="stat-value mono amber">{pct(risk.var95_1d)}</div>
          <div className="stat-sub">worst ~1-in-20-period move</div>
        </div>
        <div className="stat">
          <div className="stat-label">1-day expected shortfall</div>
          <div className="stat-value mono amber">{pct(risk.es95_1d)}</div>
          <div className="stat-sub">avg loss in that worst 5% tail</div>
        </div>
      </div>
    </div>
  );
}
