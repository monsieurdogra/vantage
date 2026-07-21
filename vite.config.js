var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { buildFredUrl, buildYahooUrl, YAHOO_HEADERS } from "./api/_shared";
/**
 * FRED and Yahoo send no CORS headers, so the browser can't call them directly.
 * In production these run as Vercel edge functions (api/fred.ts, api/yahoo.ts);
 * this plugin serves the identical routes during `vite dev` / `vite preview`
 * using the same URL builders, so both environments behave the same.
 */
function apiProxyPlugin(fredKey) {
    var _this = this;
    var handlers = {
        "/api/fred": function (p) { return ({ url: buildFredUrl(p, fredKey) }); },
        "/api/yahoo": function (p) { return ({ url: buildYahooUrl(p), headers: YAHOO_HEADERS }); },
    };
    var middleware = function (server) {
        var _loop_1 = function (route, build) {
            server.middlewares.use(route, function (req, res) { return __awaiter(_this, void 0, void 0, function () {
                var params, _a, url, headers, upstream, body, e_1;
                var _b;
                return __generator(this, function (_c) {
                    switch (_c.label) {
                        case 0:
                            _c.trys.push([0, 3, , 4]);
                            params = new URL((_b = req.url) !== null && _b !== void 0 ? _b : "", "http://localhost").searchParams;
                            _a = build(params), url = _a.url, headers = _a.headers;
                            return [4 /*yield*/, fetch(url, { headers: headers })];
                        case 1:
                            upstream = _c.sent();
                            return [4 /*yield*/, upstream.text()];
                        case 2:
                            body = _c.sent();
                            res.statusCode = upstream.status;
                            res.setHeader("content-type", "application/json");
                            res.end(body);
                            return [3 /*break*/, 4];
                        case 3:
                            e_1 = _c.sent();
                            res.statusCode = 500;
                            res.setHeader("content-type", "application/json");
                            res.end(JSON.stringify({ error: e_1 instanceof Error ? e_1.message : "proxy failed" }));
                            return [3 /*break*/, 4];
                        case 4: return [2 /*return*/];
                    }
                });
            }); });
        };
        for (var _i = 0, _a = Object.entries(handlers); _i < _a.length; _i++) {
            var _b = _a[_i], route = _b[0], build = _b[1];
            _loop_1(route, build);
        }
    };
    return {
        name: "local-api-proxy",
        configureServer: middleware,
        configurePreviewServer: middleware,
    };
}
export default defineConfig(function (_a) {
    var mode = _a.mode;
    // FRED_KEY is server-side only (no VITE_ prefix), so it never reaches the bundle.
    var env = loadEnv(mode, process.cwd(), "");
    return {
        plugins: [react(), apiProxyPlugin(env.FRED_KEY)],
    };
});
