interface Props {
  labels: string[];
  matrix: number[][];
}

function colorFor(v: number): string {
  if (v > 0) return `color-mix(in oklab, var(--teal) ${Math.round(Math.abs(v) * 60)}%, transparent)`;
  return `color-mix(in oklab, var(--amber) ${Math.round(Math.abs(v) * 60)}%, transparent)`;
}

export default function CorrelationMatrix({ labels, matrix }: Props) {
  if (labels.length < 2) {
    return <p className="tiny muted">Add at least two positions to see correlation.</p>;
  }
  return (
    <div className="panel">
      <h2>How positions move together</h2>
      <p className="section-lede">
        Historical correlation of daily returns. Not a projection of future correlation.
      </p>
      <div className="corr-table-wrap">
        <table className="corr-table">
          <thead>
            <tr>
              <th></th>
              {labels.map((l) => <th key={l} className="tiny">{l}</th>)}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, i) => (
              <tr key={labels[i]}>
                <th className="tiny">{labels[i]}</th>
                {row.map((v, j) => (
                  <td key={j} className="mono tiny corr-cell" style={{ background: colorFor(v) }}>
                    {v.toFixed(2)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
