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
 * GDELT is CORS-open on a 200 but drops the CORS header on a 429, which the
 * browser reports as an opaque "Failed to fetch" with no status to react to.
 * Proxying it server-side removes the CORS dependency entirely, lets us see the
 * real status code, and moves the rate limit onto the (edge-cached) server.
 */
export function buildGdeltUrl(params: URLSearchParams): string {
  const query = params.get("query");
  if (!query) throw new Error("Missing query");
  const out = new URLSearchParams({
    query,
    mode: "artlist",
    format: "json",
    sort: "hybridrel",
    maxrecords: params.get("maxrecords") ?? "10",
  });
  for (const k of ["startdatetime", "enddatetime"]) {
    const v = params.get(k);
    if (v) out.set(k, v);
  }
  return `https://api.gdeltproject.org/api/v2/doc/doc?${out.toString()}`;
}

/** Yahoo rejects requests that don't look like they came from a browser. */
export const YAHOO_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  Accept: "application/json,text/plain,*/*",
};
