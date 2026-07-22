import { buildNewsUrl, parseNewsRss } from "./_shared";

export const config = { runtime: "edge" };

const json = (body: unknown, status: number, cache?: string) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      ...(cache ? { "cache-control": cache } : {}),
    },
  });

/**
 * Proxies date-bounded news lookups and converts the RSS payload to JSON.
 * Needed server-side because the upstream sends no CORS headers.
 */
export default async function handler(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const limit = Math.min(Number(params.get("limit")) || 10, 25);

  let upstreamUrl: string;
  try {
    upstreamUrl = buildNewsUrl(params);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Bad request" }, 400);
  }

  try {
    const upstream = await fetch(upstreamUrl, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; vantage/1.0)" },
      signal: AbortSignal.timeout(12_000),
    });
    if (!upstream.ok) return json({ error: `News lookup failed (${upstream.status})` }, 502);
    const articles = parseNewsRss(await upstream.text(), limit);
    // Historical windows don't change, so cache hard at the edge.
    return json({ articles }, 200, "public, max-age=0, s-maxage=86400");
  } catch {
    return json({ error: "News service is unavailable right now." }, 503);
  }
}
