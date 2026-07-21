import { pct } from "../../lib/format";

interface Slice {
  label: string;
  value: number;
}

interface Props {
  slices: Slice[];
}

// Fixed palette by asset-class label; falls back through the list for anything else.
const COLORS = ["var(--teal)", "var(--amber)", "var(--red)", "var(--ink-soft)", "#6ea8fe", "#b07cff"];

/** Horizontal stacked allocation bar with a legend. Dependency-free. */
export default function AllocationBar({ slices }: Props) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  if (total <= 0) return null;
  const ordered = [...slices].sort((a, b) => b.value - a.value);

  return (
    <div className="alloc">
      <div className="alloc-bar">
        {ordered.map((s, i) => (
          <div
            key={s.label}
            className="alloc-seg"
            style={{ width: `${(s.value / total) * 100}%`, background: COLORS[i % COLORS.length] }}
            title={`${s.label}: ${pct(s.value / total)}`}
          />
        ))}
      </div>
      <div className="alloc-legend">
        {ordered.map((s, i) => (
          <span key={s.label} className="alloc-key">
            <span className="alloc-dot" style={{ background: COLORS[i % COLORS.length] }} />
            {s.label} <span className="mono muted">{pct(s.value / total)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
