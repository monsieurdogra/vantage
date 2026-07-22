/**
 * Upstream URL builders shared by the Vercel edge functions (api/*.ts) and the
 * Vite dev middleware (vite.config.ts), so local dev and production hit the
 * exact same endpoints with the same validation.
 *
 * Both upstreams need a server-side proxy: FRED and Yahoo send no CORS headers,
 * so the browser cannot call them directly. Proxying FRED here also keeps the
 * API key server-side instead of compiling it into the public bundle.
 */

const FRED_BASE = "https://api.stlouisfed.org/fred";
const YAHOO_BASE = "https://query1.finance.yahoo.com";

/** Only the FRED endpoint this app actually uses. */
export function buildFredUrl(params: URLSearchParams, apiKey: string | undefined): string {
  if (!apiKey) throw new Error("FRED_KEY is not configured on the server");
  const out = new URLSearchParams(params);
  out.set("api_key", apiKey);
  out.set("file_type", "json");
  return `${FRED_BASE}/series/observations?${out.toString()}`;
}

/**
 * Yahoo paths are whitelisted so this proxy can never be used as a general
 * open relay to arbitrary hosts or endpoints.
 */
const YAHOO_ALLOWED = [/^v8\/finance\/chart\/[A-Za-z0-9.\-^=]+$/, /^v1\/finance\/search$/];

export function buildYahooUrl(params: URLSearchParams): string {
  const path = params.get("path") ?? "";
  if (!YAHOO_ALLOWED.some((re) => re.test(path))) {
    throw new Error("Unsupported Yahoo path");
  }
  const out = new URLSearchParams(params);
  out.delete("path");
  return `${YAHOO_BASE}/${path}?${out.toString()}`;
}

/**
 * Google News RSS, date-bounded with the `after:`/`before:` search operators.
 *
 * Chosen over GDELT, which was measured at roughly a 1-in-6 success rate with
 * 11-16s latency because of aggressive per-IP throttling, and which drops its
 * CORS header on a 429 (surfacing in the browser as an unrecoverable "Failed to
 * fetch"). Google News answers in under two seconds, needs no key, and returns
 * mainstream sources. It is RSS, so the proxy parses it into JSON.
 */
export function buildNewsUrl(params: URLSearchParams): string {
  const query = params.get("query");
  const from = params.get("from");
  const to = params.get("to");
  if (!query || !from || !to) throw new Error("Missing query/from/to");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
    throw new Error("Bad date");
  }
  const q = `${query} after:${from} before:${to}`;
  return `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-US&gl=US&ceid=US:en`;
}

export interface ParsedHeadline {
  title: string;
  url: string;
  source: string;
  publishedAt: string;
}

const unescapeXml = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&apos;/g, "'").replace(/&amp;/g, "&")
    .trim();

const tag = (item: string, name: string) => {
  const m = item.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? unescapeXml(m[1]) : "";
};

/** Minimal RSS reader; the edge runtime has no DOMParser. */
export function parseNewsRss(xml: string, limit: number): ParsedHeadline[] {
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  const out: ParsedHeadline[] = [];
  for (const item of items.slice(0, limit)) {
    const rawTitle = tag(item, "title");
    const source = tag(item, "source");
    if (!rawTitle) continue;
    // Google appends " - Source" to every headline; drop the duplication.
    const title = source && rawTitle.endsWith(` - ${source}`)
      ? rawTitle.slice(0, -(source.length + 3)).trim()
      : rawTitle;
    const date = tag(item, "pubDate");
    const parsed = date ? new Date(date) : null;
    out.push({
      title,
      url: tag(item, "link"),
      source: source || "news",
      publishedAt: parsed && !isNaN(parsed.getTime()) ? parsed.toISOString().slice(0, 10) : "",
    });
  }
  return out;
}

/** Yahoo rejects requests that don't look like they came from a browser. */
export const YAHOO_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  Accept: "application/json,text/plain,*/*",
};
