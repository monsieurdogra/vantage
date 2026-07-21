import type { ScenarioMode } from "../../lib/assetClass";
import { money, signedMoney, yieldPct, bps } from "../../lib/format";

interface Props {
  current: number;
  currency: string; // "%" for yields
  mode: ScenarioMode;
  /** Units held/converted, used to express each move in real money. */
  quantity: number;
  unitLabel: string;
}

const PCT_MOVES = [-0.1, -0.05, 0, 0.05, 0.1];
const BPS_MOVES = [-100, -50, 0, 50, 100];

export default function ScenarioTable({ current, currency, mode, quantity, unitLabel }: Props) {
  const isBps = mode === "additive-bps";
  const moves = isBps ? BPS_MOVES : PCT_MOVES;
  const isYield = currency === "%";

  const rows = moves.map((m) => {
    const value = isBps ? current + m / 100 : current * (1 + m);
    const delta = value - current;
    const label = m === 0 ? "Today" : isBps ? bps(m) : `${m > 0 ? "+" : ""}${(m * 100).toFixed(0)}%`;
    return { label, move: m, value, delta };
  });

  const fmt = (v: number) => (isYield ? yieldPct(v) : money(v, currency));

  return (
    <div className="panel">
      <h2>What a move does</h2>
      <p className="section-lede">
        {isYield
          ? "Each row is a what-if, not a probability."
          : `Each row is a what-if, not a probability. Scaled to your ${quantity.toLocaleString()} ${unitLabel}.`}
      </p>
      <table className="scenarios">
        <thead>
          <tr>
            <th>Move</th>
            <th className="num">{isYield ? "Yield" : "Price"}</th>
            {!isYield && <th className="num">Your position</th>}
            {!isYield && <th className="num">Vs today</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const posValue = r.value * quantity;
            const posDelta = r.delta * quantity;
            return (
              <tr key={r.label} className={r.move === 0 ? "today-row" : ""}>
                <td>{r.label}</td>
                <td className="num mono">{fmt(r.value)}</td>
                {!isYield && <td className="num mono">{money(posValue, currency)}</td>}
                {!isYield && (
                  <td className={`num mono ${posDelta > 0 ? "teal" : posDelta < 0 ? "amber" : "muted"}`}>
                    {r.move === 0 ? "" : signedMoney(posDelta, currency)}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
