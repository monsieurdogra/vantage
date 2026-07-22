import { buildGdeltUrl } from "./_shared";

export const config = { runtime: "edge" };

/**
 * Proxies GDELT news lookups. GDELT throttles to roughly one request every five
 * seconds per IP and answers a 429 with a plain-text notice and no CORS header,
 * so the retry has to happen here rather than in the browser.
 */
export default async function handler(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;

  let upstreamUrl: string;
  try {
    upstreamUrl = buildGdeltUrl(params);
  } catch {
    return new Response(JSON.stringify({ error: "Missing query" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  // GDELT is slow: a successful lookup measured ~14s, and a rate-limit notice
  // ~11s. So allow a single attempt with a budget that actually fits its
  // latency; retrying would blow the function's time limit and turn a usable
  // answer into a 504. Successes are edge-cached for a day.
  for (let attempt = 0; attempt < 1; attempt++) {
    try {
      const upstream = await fetch(upstreamUrl, {
        headers: { "User-Agent": "vantage/1.0" },
        signal: AbortSignal.timeout(20_000),
      });
      const body = await upstream.text();
      // A non-JSON body is GDELT's rate-limit notice; treat it as retryable.
      try {
        JSON.parse(body);
      } catch {
        continue;
      }
      return new Response(body, {
        status: 200,
        headers: {
          "content-type": "application/json",
          // Cache hard at the edge: this is history, it does not change.
          "cache-control": "public, max-age=0, s-maxage=86400",
        },
      });
    } catch {
      // network hiccup, fall through to retry
    }
  }

  return new Response(JSON.stringify({ error: "News service is busy. Try again in a few seconds." }), {
    status: 503,
    headers: { "content-type": "application/json" },
  });
}
