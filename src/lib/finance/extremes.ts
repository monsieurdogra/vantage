/**
 * Notable points computed from an instrument's OWN history over the visible
 * window: period high/low, the deepest peak-to-trough drawdown, and the
 * sharpest single-day moves. Purely descriptive — markers for context, never a
 * claimed cause or a prediction.
 */
import type { PricePoint } from "../data/types";

export type ExtremeKind = "peak" | "trough" | "drawdown" | "spike-up" | "spike-down";

export interface ExtremeMarker {
  date: string;
  value: number;
  kind: ExtremeKind;
  label: string;
}

const pct = (x: number) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1)}%`;

/** Compute period high/low, deepest drawdown trough, and sharpest daily moves. */
export function computeExtremes(points: PricePoint[]): ExtremeMarker[] {
  if (points.length < 3) return [];

  const markers: ExtremeMarker[] = [];

  // Period high / low.
  let hi = points[0];
  let lo = points[0];
  for (const p of points) {
    if (p.value > hi.value) hi = p;
    if (p.value < lo.value) lo = p;
  }
  markers.push({ date: hi.date, value: hi.value, kind: "peak", label: "Period high" });
  markers.push({ date: lo.date, value: lo.value, kind: "trough", label: "Period low" });

  // Deepest peak-to-trough drawdown.
  let runningMax = points[0].value;
  let worstDD = 0;
  let ddPoint: PricePoint | null = null;
  for (const p of points) {
    if (p.value > runningMax) runningMax = p.value;
    if (runningMax > 0) {
      const dd = (p.value - runningMax) / runningMax;
      if (dd < worstDD) {
        worstDD = dd;
        ddPoint = p;
      }
    }
  }
  if (ddPoint && worstDD < -0.03 && ddPoint.date !== lo.date) {
    markers.push({
      date: ddPoint.date,
      value: ddPoint.value,
      kind: "drawdown",
      label: `Deepest drawdown ${pct(worstDD)}`,
    });
  }

  // Sharpest single-day up / down move.
  let up: { p: PricePoint; r: number } | null = null;
  let down: { p: PricePoint; r: number } | null = null;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1].value;
    if (prev === 0) continue;
    const r = (points[i].value - prev) / prev;
    if (!up || r > up.r) up = { p: points[i], r };
    if (!down || r < down.r) down = { p: points[i], r };
  }
  if (up && up.r > 0.02) {
    markers.push({ date: up.p.date, value: up.p.value, kind: "spike-up", label: `Sharpest 1-day rise ${pct(up.r)}` });
  }
  if (down && down.r < -0.02) {
    markers.push({ date: down.p.date, value: down.p.value, kind: "spike-down", label: `Sharpest 1-day drop ${pct(down.r)}` });
  }

  return markers;
}
