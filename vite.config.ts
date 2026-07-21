import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { buildFredUrl, buildYahooUrl, buildGdeltUrl, YAHOO_HEADERS } from "./api/_shared";

/**
 * FRED and Yahoo send no CORS headers, so the browser can't call them directly.
 * In production these run as Vercel edge functions (api/fred.ts, api/yahoo.ts);
 * this plugin serves the identical routes during `vite dev` / `vite preview`
 * using the same URL builders, so both environments behave the same.
 */
function apiProxyPlugin(fredKey: string | undefined): Plugin {
  const handlers: Record<string, (p: URLSearchParams) => { url: string; headers?: HeadersInit }> = {
    "/api/fred": (p) => ({ url: buildFredUrl(p, fredKey) }),
    "/api/yahoo": (p) => ({ url: buildYahooUrl(p), headers: YAHOO_HEADERS }),
    "/api/news": (p) => ({ url: buildGdeltUrl(p) }),
  };

  const middleware = (server: { middlewares: { use: Function } }) => {
    for (const [route, build] of Object.entries(handlers)) {
      server.middlewares.use(route, async (req: any, res: any) => {
        try {
          const params = new URL(req.url ?? "", "http://localhost").searchParams;
          const { url, headers } = build(params);
          const upstream = await fetch(url, { headers });
          const body = await upstream.text();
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
