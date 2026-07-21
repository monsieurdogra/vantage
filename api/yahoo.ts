import { buildYahooUrl, YAHOO_HEADERS } from "./_shared";

export const config = { runtime: "edge" };

/** Proxies whitelisted Yahoo Finance chart/search endpoints (they send no CORS headers). */
export default async function handler(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;

  let upstreamUrl: string;
  try {
    upstreamUrl = buildYahooUrl(params);
  } catch {
    return new Response(JSON.stringify({ error: "Unsupported path" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  try {
    const upstream = await fetch(upstreamUrl, { headers: YAHOO_HEADERS });
    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: {
        "content-type": "application/json",
        // Edge caching also shields the upstream from Yahoo's IP rate limit.
        "cache-control": "public, max-age=0, s-maxage=900",
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Yahoo proxy failed" }), {
      status: 502,
      headers: { "content-type": "application/json" },
    });
  }
}
