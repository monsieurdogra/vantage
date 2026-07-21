import { useEffect, useState } from "react";
import { getNewsAround, type Headline } from "../../lib/data/gdelt";

interface Props {
  query: string;
  date: string;
}

/** News context around a clicked chart date, via GDELT (works in production). */
export default function NewsPanel({ query, date }: Props) {
  const [headlines, setHeadlines] = useState<Headline[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setHeadlines(null);
    setError("");
    setLoading(true);
    getNewsAround(query, date)
      .then((h) => {
        if (!cancelled) setHeadlines(h);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load news.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, date]);

  return (
    <div className="news-panel">
      <div className="news-header">
        <span>News around <strong className="mono">{date}</strong></span>
        <span className="tiny muted">{query}</span>
      </div>
      {loading && <p className="tiny muted">Loading headlines…</p>}
      {error && <p className="tiny amber">{error}</p>}
      {headlines && !loading && (
        <>
          <p className="tiny muted">Shown for context, not an explanation of the move.</p>
          <ul className="headline-list">
            {headlines.length === 0 && <li className="muted tiny">No headlines found for this window.</li>}
            {headlines.map((h) => (
              <li key={h.url}>
                <a href={h.url} target="_blank" rel="noreferrer">{h.title}</a>
                <span className="muted tiny"> · {h.source} · {h.publishedAt}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
