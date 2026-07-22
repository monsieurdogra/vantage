# Vantage

See your exposure, not a forecast.

Vantage is a historical trends and risk-exposure tool across four asset classes (FX, stocks,
bonds, and crypto) for anyone who wants to understand how something has actually moved and
what that means for their exposure, from retail users (a freelancer billing abroad, a student
paying foreign tuition) to more institutional-style use (a portfolio held across asset classes,
aggregate historical VaR, correlation/hedging view).

## The one design rule: no forecasting

Short and medium term, market prices behave close to a random walk. Past trend has almost no
power to predict the future, and professionals mostly cannot do it either. So Vantage never
predicts a price, rate, or yield, and it never suggests what to buy or sell. Every number is one
of three honest things:

1. A **scenario** ("what if it moves 5%" or "what if yields move 50bp"): exposure, not likelihood.
2. A legitimate **model-implied reference value**: for FX, the covered-interest-rate-parity
   forward (the no-arbitrage rate a bank would price a lock off of); for bonds, a curve-implied
   forward yield. Neither is a prediction.
3. A **historical risk metric**: volatility, Value-at-Risk, Expected Shortfall, and correlation,
   all computed from how the instrument or portfolio has actually moved in the past. Descriptive,
   not projective.

Historical charts, curated market events, and on-demand news headlines are shown as **context
only**, clearly labelled. Event markers describe what happened on a date; they never claim to
explain why a specific move happened.

## What it does

- **Explore**: pick an asset class (FX, stocks, bonds, crypto) and an instrument, see its live
  value, historical chart with selectable ranges (1D · 1W · 1M · 6M · YTD · 1Y · 5Y · Max; true
  intraday for crypto/stocks, daily close for FX/bonds), a what-if scenario table, and a full
  historical risk/return summary (annualized return, total return, volatility, max drawdown,
  best/worst period, % up periods, VaR, Expected Shortfall). FX supports any base/quote pair
  (USD/INR, EUR/CAD, …) and adds the interest-rate-parity forward and a provider-markup fee reveal.
- **Portfolio**: hold positions across any mix of asset classes with a cost basis, see per-position
  and total gain/loss, market value, and allocation, all converted to one base currency you pick.
  Plus aggregate historical VaR/Expected Shortfall, the diversification benefit versus the sum of
  individual positions' VaR, and a correlation matrix. (Bonds are tracked by face value with yield
  as context, no unit-price P&L, since a yield isn't a price.)
- **Event context**: hand-curated major market events plus markers computed from each asset's own
  highs, lows, deepest drawdown, and sharpest moves, all plotted on the chart. Click any point for
  real news headlines around that date.

## Data sources

| Asset class | Source | Key | Proxied |
|---|---|---|---|
| FX (spot + history) | Frankfurter (ECB) | none | no |
| Stocks / ETFs | Yahoo Finance chart API | none | yes |
| Bonds/yields | FRED (St. Louis Fed) | `FRED_KEY` | yes |
| Crypto | CoinGecko | none | no |
| News context | Google News RSS | none | yes |

Only one secret exists, `FRED_KEY`, and it is **server-side only**: note the absence of a `VITE_`
prefix, which is what keeps it out of the client bundle. Copy `.env.example` to `.env.local` and
fill it in. Everything else runs on keyless public APIs.

FRED and Yahoo send no CORS headers, so both are proxied through this app's own endpoints
(`/api/fred`, `/api/yahoo`). The same two routes are served by Vercel edge functions in production
(`api/*.ts`) and by matching Vite middleware in local dev, sharing one set of URL builders in
`api/_shared.ts` so both environments behave identically. The Yahoo proxy whitelists the two
endpoints it needs, so it can't be abused as an open relay.

## Run it

```bash
npm install
cp .env.example .env.local   # then add your free FRED key
npm run dev      # local dev server
npm run build    # production build
npm run preview  # preview the build
```

## Deploy

Deploys to Vercel with zero configuration: it detects Vite, builds to `dist/`, and turns `api/*.ts`
into edge functions automatically. The only required setting is the `FRED_KEY` environment variable
in the Vercel project (Settings, Environment Variables). Without it, bonds show a clear error and
the other three asset classes still work.

## Structure

```
api/                         Vercel edge functions (also served by Vite middleware in dev)
  _shared.ts                 Upstream URL builders + Yahoo path whitelist, shared with vite.config
  fred.ts, yahoo.ts          CORS proxies; fred.ts injects FRED_KEY server-side
src/
  App.tsx                    Shell: header, Explore/Portfolio tabs
  lib/
    assetClass.ts            Registry tying each asset class to its data client + finance module
    format.ts                Money / rate / yield / bps formatting
    data/
      types.ts                Shared DataClient / PricePoint / InstrumentMeta contract
      fx.ts, stocks.ts, bonds.ts, crypto.ts    Per-provider clients behind that contract
      cache.ts                 localStorage TTL cache (keeps repeat views instant, upstream APIs happy)
      ranges.ts                Time-range presets (1D…MAX) -> concrete window + intraday flag
      events.ts                Curated market events
      gdelt.ts                 GDELT news-by-date client (CORS-open) + per-instrument query builder
    finance/
      fx.ts                    CIP forward, scenarios, provider markup, currency conversion
      bonds.ts                 Curve-implied forward yield, duration/DV01
      extremes.ts              Per-asset highs/lows/drawdowns/spikes computed for chart markers
      returns.ts, var.ts, correlation.ts, portfolio.ts    Shared risk math, asset-class-agnostic
  state/
    useAssetHistory.ts        Hook: fetch + cache a single instrument's live value + history
    portfolio.ts              Position list, persisted to localStorage
  components/
    layout/                   Header, asset-class picker, instrument picker (dropdown + search)
    charts/                   HistoryChart, TimeRangePicker, NewsPanel
    explore/                  ExploreView, ScenarioTable, ForwardPanel, RiskCard
    portfolio/                PortfolioView, PositionForm, AggregateRiskPanel, CorrelationMatrix
```

## Known limitations

- **Stock data uses Yahoo Finance's undocumented chart API** (the same endpoints the `yfinance`
  library wraps). No key and no daily quota, but it's unofficial: no uptime or stability
  guarantee, and it must be proxied.
- **Yahoo throttles aggressively by IP.** A burst of symbol lookups triggers
  `HTTP 429 Edge: Too Many Requests`, which can persist for many minutes and is not avoidable via
  the `query2` host, User-Agent, or a session cookie. To stay under it, the client fetches each
  symbol's **full** daily history exactly once and caches it for 12 hours, then serves `getLatest`
  and every non-intraday range from that one response, so changing the time range costs zero
  requests. Concurrent duplicate fetches are de-duplicated, and 429s are retried with backoff.
  If it still trips, the UI says "rate-limiting this network, wait a minute" instead of showing a
  silent $0.00.
- **Crypto history is capped at 365 days.** CoinGecko's public tier rejects any window starting
  more than a year back (error 10012), so the 5Y and Max presets are clamped to the last year for
  crypto rather than failing.
- **News is date-bounded search, not a curated feed.** Headlines come from Google News RSS via
  `after:`/`before:` operators, proxied and parsed to JSON server-side, then edge-cached for a day.
  An earlier GDELT implementation was dropped: it measured roughly a 1-in-6 success rate at 11-16s
  latency under its per-IP throttle, and it omits CORS headers on a 429, which reaches the browser
  as an unrecoverable "Failed to fetch".
- **News headlines come from GDELT** (free, no key, CORS-open, so they work in a deployed build).
  GDELT asks for ≤1 request every 5s, so news lookups are serialized and cached; results are broad
  web coverage filtered to English, not a curated wire feed. If a clicked date has no news, the
  chart's curated + computed markers still fully describe the move.
- **Curated events are hand-maintained** and will go stale; they cover a fixed set of well-known
  events, not every notable move.
- **Bond forward yields** use a simple two-point curve interpolation, not a full bootstrapped
  forward curve, a reasonable approximation, not institutional-grade curve construction.

## What this is not

Not financial advice, not a forecast, not a buy/sell signal, not an offer to trade or lock a
rate. It surfaces exposure and historical risk a person or portfolio already carries so they can
decide what to do about it.
