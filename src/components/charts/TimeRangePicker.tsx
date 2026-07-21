import { TIME_RANGES, RANGE_LABELS, type TimeRange } from "../../lib/data/ranges";

interface Props {
  value: TimeRange;
  onChange: (r: TimeRange) => void;
}

/** Segmented range selector: 1D · 1W · 1M · 6M · YTD · 1Y · 5Y · Max. */
export default function TimeRangePicker({ value, onChange }: Props) {
  return (
    <div className="range-picker" role="tablist" aria-label="Chart time range">
      {TIME_RANGES.map((r) => (
        <button
          key={r}
          type="button"
          role="tab"
          aria-selected={value === r}
          className={`range-btn${value === r ? " active" : ""}`}
          onClick={() => onChange(r)}
        >
          {RANGE_LABELS[r]}
        </button>
      ))}
    </div>
  );
}
