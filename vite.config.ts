import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { buildFredUrl, buildYahooUrl, buildNewsUrl, parseNewsRss, YAHOO_HEADERS } from "./api/_shared";

/**
 * The upstreams behind these routes send no CORS headers, so the browser can't
 * call them directly. In production they run as Vercel edge functions
 * (api/*.ts); this plugin serves the identical routes during `vite dev` /
 * `vite preview` using the same URL builders, so both behave the same.
 */
interface Route {
  url: string;
  headers?: HeadersInit;
  rss?: boolean;
}

function apiProxyPlugin(fredKey: string | undefined): Plugin {
  const handlers: Record<string, (p: URLSearchParams) => Route> = {
    "/api/fred": (p) => ({ url: buildFredUrl(p, fredKey) }),
    "/api/yahoo": (p) => ({ url: buildYahooUrl(p), headers: YAHOO_HEADERS }),
    "/api/news": (p) => ({ url: buildNewsUrl(p), rss: true }),
  };

  const middleware = (server: { middlewares: { use: Function } }) => {
    for (const [route, build] of Object.entries(handlers)) {
      server.middlewares.use(route, async (req: any, res: any) => {
        try {
          const params = new URL(req.url ?? "", "http://localhost").searchParams;
          const { url, headers, rss } = build(params);
          const upstream = await fetch(url, { headers });
          const raw = await upstream.text();
          // The news upstream is RSS; match what the edge function returns.
          const body = rss
            ? JSON.stringify({ articles: parseNewsRss(raw, Math.min(Number(params.get("limit")) || 10, 25)) })
            : raw;
          res.statusCode = upstream.status;
          res.setHeader("content-type", "application/json");
          res.end(body);
        } catch (e) {
          res.statusCode = 500;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify({ error: e instanceof Error ? e.message : "proxy failed" }));
        }
      });
    }
  };

  return {
    name: "local-api-proxy",
    configureServer: middleware,
    configurePreviewServer: middleware,
  };
}

export default defineConfig(({ mode }) => {
  // FRED_KEY is server-side only (no VITE_ prefix), so it never reaches the bundle.
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), apiProxyPlugin(env.FRED_KEY)],
  };
});
