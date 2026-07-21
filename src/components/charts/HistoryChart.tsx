import { useState } from "react";
import type { PricePoint } from "../../lib/data/types";
import type { MarketEvent } from "../../lib/data/events";
import type { ExtremeMarker } from "../../lib/finance/extremes";

interface Props {
  data: PricePoint[];
  events?: MarketEvent[];
  extremes?: ExtremeMarker[];
  onPointClick?: (point: PricePoint) => void;
  width?: number;
  height?: number;
}

const isIntraday = (d: string) => d.length > 10;

function fmtValue(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1000) return v.toLocaleString(undefined, { maximumFractionDigits: 2 });
  if (abs >= 1) return v.toFixed(2);
  return v.toFixed(4);
}

function fmtDate(d: string): string {
  if (isIntraday(d)) {
    const dt = new Date(d);
    return `${d.slice(0, 10)} ${dt.toISOString().slice(11, 16)}`;
  }
  return d;
}

const extremeColor: Record<ExtremeMarker["kind"], string> = {
  peak: "var(--teal)",
  trough: "var(--red)",
  drawdown: "var(--red)",
  "spike-up": "var(--teal)",
  "spike-down": "var(--red)",
};

/** Dependency-free SVG line chart with event/extreme markers and a hover readout. */
export default function HistoryChart({ data, events = [], extremes = [], onPointClick, width = 720, height = 220 }: Props) {
  const [hover, setHover] = useState<number | null>(null);

  if (data.length < 2) {
    return <div className="chart-empty">Not enough history to plot.</div>;
  }

  const pad = 8;
  const values = data.map((d) => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  const x = (i: number) => pad + (i / (data.length - 1)) * (width - pad * 2);
  const y = (v: number) => pad + (1 - (v - min) / span) * (height - pad * 2);
  const indexForDate = (date: string) => {
    const idx = data.findIndex((d) => d.date >= date);
    return idx === -1 ? data.length - 1 : idx;
  };

  const linePath = data.map((d, i) => `${i === 0 ? "M" : "L"} ${x(i).toFixed(1)} ${y(d.value).toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L ${x(data.length - 1).toFixed(1)} ${height - pad} L ${x(0).toFixed(1)} ${height - pad} Z`;

  const first = data[0];
  const last = data[data.length - 1];
  const up = last.value >= first.value;
  const stroke = up ? "var(--teal)" : "var(--red)";

  const visibleEvents = events.filter((e) => e.date >= first.date && e.date <= last.date);

  function indexFromClientX(e: React.MouseEvent) {
    const rect = (e.target as SVGElement).ownerSVGElement?.getBoundingClientRect();
    if (!rect) return null;
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const i = Math.round(((relX - pad) / (width - pad * 2)) * (data.length - 1));
    return Math.max(0, Math.min(data.length - 1, i));
  }

  const hoverPoint = hover !== null ? data[hover] : null;

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="sparkline"
        role="img"
        aria-label="Historical value chart"
        onMouseMove={(e) => setHover(indexFromClientX(e))}
        onMouseLeave={() => setHover(null)}
        onClick={(e) => {
          if (!onPointClick) return;
          const i = indexFromClientX(e);
          if (i !== null) onPointClick(data[i]);
        }}
      >
        <defs>
          <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.18" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#fill)" />
        <path d={linePath} fill="none" stroke={stroke} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {/* Curated events: dashed vertical guide + top marker. */}
        {visibleEvents.map((ev) => {
          const ex = x(indexForDate(ev.date));
          return (
            <g key={"ev" + ev.date + ev.title} className="marker-event" onClick={(e) => { e.stopPropagation(); onPointClick?.(data[indexForDate(ev.date)]); }}>
              <line x1={ex} x2={ex} y1={pad} y2={height - pad} stroke="var(--muted)" strokeDasharray="3 3" strokeWidth={1} />
              <circle cx={ex} cy={pad} r={3.5} fill="var(--ink-soft)">
                <title>{`${ev.date} · ${ev.title}: ${ev.description}`}</title>
              </circle>
            </g>
          );
        })}

        {/* Computed extremes: colored dot at the actual value. */}
        {extremes.map((m) => {
          const i = indexForDate(m.date);
          return (
            <g key={"ex" + m.kind + m.date} className="marker-extreme" onClick={(e) => { e.stopPropagation(); onPointClick?.(data[i]); }}>
              <circle cx={x(i)} cy={y(m.value)} r={4} fill={extremeColor[m.kind]} stroke="var(--paper)" strokeWidth={1.5}>
                <title>{`${fmtDate(m.date)} · ${m.label}`}</title>
              </circle>
            </g>
          );
        })}

        {/* Hover crosshair. */}
        {hoverPoint && (
          <g pointerEvents="none">
            <line x1={x(hover!)} x2={x(hover!)} y1={pad} y2={height - pad} stroke="var(--muted)" strokeWidth={1} opacity={0.6} />
            <circle cx={x(hover!)} cy={y(hoverPoint.value)} r={3.5} fill={stroke} />
          </g>
        )}
      </svg>

      <div className="chart-axis">
        {hoverPoint ? (
          <span className="mono chart-hover">{fmtDate(hoverPoint.date)} · {fmtValue(hoverPoint.value)}</span>
        ) : (
          <>
            <span>{fmtDate(first.date)} · {fmtValue(first.value)}</span>
            <span>{fmtDate(last.date)} · {fmtValue(last.value)}</span>
          </>
        )}
      </div>
    </div>
  );
}
