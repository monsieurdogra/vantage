import { mean, stdev } from "./returns";

/** Pearson correlation of two equal-length return series. */
export function pearsonCorrelation(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (n < 2) return 0;
  const x = a.slice(-n);
  const y = b.slice(-n);
  const mx = mean(x);
  const my = mean(y);
  let cov = 0;
  for (let i = 0; i < n; i++) cov += (x[i] - mx) * (y[i] - my);
  cov /= n - 1;
  const sx = stdev(x);
  const sy = stdev(y);
  if (sx === 0 || sy === 0) return 0;
  return cov / (sx * sy);
}

export interface Series {
  key: string;
  label: string;
  dates: string[];
  returns: number[];
}

/** Aligns series by date (inner join) and computes a full pairwise correlation matrix. */
export function correlationMatrix(series: Series[]): { labels: string[]; matrix: number[][] } {
  const labels = series.map((s) => s.label);
  const matrix: number[][] = series.map((row) =>
    series.map((col) => {
      if (row.key === col.key) return 1;
      const { a, b } = alignByDate(row, col);
      return pearsonCorrelation(a, b);
    }),
  );
  return { labels, matrix };
}

function alignByDate(s1: Series, s2: Series): { a: number[]; b: number[] } {
  const map2 = new Map(s2.dates.map((d, i) => [d, s2.returns[i]]));
  const a: number[] = [];
  const b: number[] = [];
  s1.dates.forEach((d, i) => {
    if (map2.has(d)) {
      a.push(s1.returns[i]);
      b.push(map2.get(d)!);
    }
  });
  return { a, b };
}
