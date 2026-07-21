import type { PortfolioRisk } from "../../lib/finance/portfolio";
import { money } from "../../lib/format";

interface Props {
  risk: PortfolioRisk;
  ccy: string;
}

export default function AggregateRiskPanel({ risk, ccy }: Props) {
  return (
    <div className="panel">
      <h2>Aggregate portfolio risk</h2>
      <p className="section-lede">
        Describes how this set of positions has moved historically as a whole. Not a projection.
      </p>
      <div className="position">
        <div className="stat">
          <div className="stat-label">Portfolio value</div>
          <div className="stat-value mono">{money(risk.totalValue, ccy)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">1-day VaR (95%)</div>
          <div className="stat-value mono amber">{money(risk.var95_1d, ccy)}</div>
          <div className="stat-sub">sum-of-parts: {money(risk.sumOfIndividualVar, ccy)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Diversification benefit</div>
          <div className="stat-value mono teal">{money(risk.diversificationBenefit, ccy)}</div>
          <div className="stat-sub">risk avoided by holding a mix</div>
        </div>
      </div>
    </div>
  );
}
