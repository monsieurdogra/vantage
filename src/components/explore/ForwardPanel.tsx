import { useEffect, useState } from "react";
import { forwardRate, costInHome, yearsBetween } from "../../lib/finance/fx";
import { rate as fmtRate, money, signedMoney, pct } from "../../lib/format";

interface Props {
  spot: number;
  homeCcy: string;
  targetCcy: string;
  amount: number;
  dateNeeded: string;
  iHome: number;
  iTarget: number;
  onIHomeChange: (v: number) => void;
  onITargetChange: (v: number) => void;
}

/** The market-implied FX forward via covered interest rate parity. Not a forecast. */
export default function ForwardPanel({ spot, homeCcy, targetCcy, amount, dateNeeded, iHome, iTarget, onIHomeChange, onITargetChange }: Props) {
  const years = yearsBetween(new Date(), new Date(dateNeeded));
  const fwd = forwardRate(spot, iHome, iTarget, years);
  const costToday = costInHome(amount, spot);
  const fwdCost = costInHome(amount, fwd);

  return (
    <div className="panel">
      <h2>The market-implied forward</h2>
      <p className="section-lede">
        Not a forecast. The fair rate implied by the {homeCcy}/{targetCcy} interest rate gap
        (interest rate parity), what a bank would base a locked rate on.
      </p>
      <div className="forward-grid">
        <div className="stat">
          <div className="stat-label">Forward rate ({years.toFixed(2)} yr)</div>
          <div className="stat-value mono">{fmtRate(fwd)}</div>
          <div className="stat-sub">implied {homeCcy} per 1 {targetCcy}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Cost at the forward</div>
          <div className="stat-value mono">{money(fwdCost, homeCcy)}</div>
          <div className="stat-sub">{signedMoney(fwdCost - costToday, homeCcy)} vs today</div>
        </div>
        <div className="rates-input">
          <label>{homeCcy} interest rate
            <input type="number" step="0.001" value={iHome} onChange={(e) => onIHomeChange(parseFloat(e.target.value) || 0)} />
            <span className="muted mono">{pct(iHome)}</span>
          </label>
          <label>{targetCcy} interest rate
            <input type="number" step="0.001" value={iTarget} onChange={(e) => onITargetChange(parseFloat(e.target.value) || 0)} />
            <span className="muted mono">{pct(iTarget)}</span>
          </label>
          <p className="muted tiny">Use each central bank's policy rate for a realistic forward.</p>
        </div>
      </div>
    </div>
  );
}

const DEFAULT_I: Record<string, number> = {
  EUR: 0.03, USD: 0.045, GBP: 0.045, JPY: 0.005, INR: 0.065, CHF: 0.01,
  AUD: 0.04, CAD: 0.035, SGD: 0.03, CNY: 0.02, SEK: 0.02, NOK: 0.045, NZD: 0.045,
};

export function useDefaultInterestRates(home: string, target: string) {
  const [iHome, setIHome] = useState(DEFAULT_I[home] ?? 0.03);
  const [iTarget, setITarget] = useState(DEFAULT_I[target] ?? 0.03);

  // Re-seed whenever the pair changes, otherwise the inputs keep the previous
  // pair's rates and the number stops matching the currency label next to it.
  useEffect(() => {
    setIHome(DEFAULT_I[home] ?? 0.03);
  }, [home]);
  useEffect(() => {
    setITarget(DEFAULT_I[target] ?? 0.03);
  }, [target]);

  return { iHome, setIHome, iTarget, setITarget, DEFAULT_I };
}
