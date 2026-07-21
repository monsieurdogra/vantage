import { buildFredUrl } from "./_shared";

export const config = { runtime: "edge" };

/** Proxies FRED series observations, injecting the API key server-side. */
export default async function handler(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  try {
    const upstream = await fetch(buildFredUrl(params, process.env.FRED_KEY));
    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: {
        "content-type": "application/json",
        // Cache at the edge; yields update daily at most.
        "cache-control": "public, max-age=0, s-maxage=3600",
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "FRED proxy failed";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { "content-type": "application/json" },
    });
  }
}
