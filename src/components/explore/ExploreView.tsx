import { useMemo, useState } from "react";
import type { AssetClass } from "../../lib/data/types";
import { assetClassConfig } from "../../lib/assetClass";
import { useAssetHistory } from "../../state/useAssetHistory";
import { defaultRange, type TimeRange } from "../../lib/data/ranges";
import { eventsFor } from "../../lib/data/events";
import { computeExtremes } from "../../lib/finance/extremes";
import { newsQuery } from "../../lib/data/gdelt";
import HistoryChart from "../charts/HistoryChart";
import TimeRangePicker from "../charts/TimeRangePicker";
import NewsPanel from "../charts/NewsPanel";
import RiskCard from "./RiskCard";
import ScenarioTable from "./ScenarioTable";
import ForwardPanel, { useDefaultInterestRates } from "./ForwardPanel";
import AssetClassPicker from "../layout/AssetClassPicker";
import InstrumentPicker from "../layout/InstrumentPicker";
import { describeHistory } from "../../lib/finance/var";
import { yieldPct, money, rate as fmtRate, pct } from "../../lib/format";
import { providerCost } from "../../lib/finance/fx";

// Sensible starting sizes per asset class, chosen so the money columns land in
// a range that actually means something rather than pennies-per-unit.
const DEFAULT_QUANTITY: Record<AssetClass, number> = {
  fx: 1000,
  stocks: 10,
  crypto: 0.1,
  bonds: 10000,
};

const QUANTITY_LABEL: Record<AssetClass, string> = {
  fx: "Amount to convert",
  stocks: "Shares",
  crypto: "Units",
  bonds: "Face value",
};

export default function ExploreView() {
  const [assetClass, setAssetClass] = useState<AssetClass>("fx");
  const config = assetClassConfig(assetClass);
  const [symbol, setSymbol] = useState(config.defaultInstruments[0].symbol);
  const [displayName, setDisplayName] = useState(config.defaultInstruments[0].displayName);
  const [range, setRange] = useState<TimeRange>(defaultRange());
  const [markup, setMarkup] = useState(0.025);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(DEFAULT_QUANTITY.fx);

  const meta = config.metaFor(symbol);
  const { latest, latestDate, history, loading, error } = useAssetHistory(assetClass, symbol, range);

  // FX symbol is "BASE_QUOTE"; value = QUOTE per 1 BASE.
  const [fxBase, fxQuote] = assetClass === "fx" ? symbol.split("_") : ["", ""];
  // For CIP: home = what you pay (quote), target = what you buy (base).
  const { iHome, setIHome, iTarget, setITarget } = useDefaultInterestRates(fxQuote || "USD", fxBase || "USD");

  function handleAssetClassChange(ac: AssetClass) {
    setAssetClass(ac);
    const cfg = assetClassConfig(ac);
    setSymbol(cfg.defaultInstruments[0].symbol);
    setDisplayName(cfg.defaultInstruments[0].displayName);
    setSelectedDate(null);
    setQuantity(DEFAULT_QUANTITY[ac]);
  }

  function handleSymbolChange(s: string, name: string) {
    setSymbol(s);
    setDisplayName(name);
    setSelectedDate(null);
  }

  const isYield = meta.unit === "yield";
  const currency = isYield ? "%" : meta.nativeCurrency;
  const events = eventsFor(assetClass, symbol);
  const extremes = useMemo(() => computeExtremes(history), [history]);

  const risk = history.length > 5 ? describeHistory(history) : null;
  // Scale the money figures to the amount the user actually holds/converts.
  const positionValue = latest !== null && !isYield ? latest * quantity : null;
  const provider = positionValue !== null ? providerCost(positionValue, markup) : null;
  const query = newsQuery(meta);

  return (
    <>
      <section className="panel setup">
        <AssetClassPicker value={assetClass} onChange={handleAssetClassChange} />
        <InstrumentPicker assetClass={assetClass} symbol={symbol} onChange={handleSymbolChange} />
        <div className="field">
          <label>
            {QUANTITY_LABEL[assetClass]}
            {assetClass === "fx" && fxBase ? ` (${fxBase})` : ""}
          </label>
          <input
            type="number"
            min={0}
            step="any"
            value={quantity}
            onChange={(e) => setQuantity(Math.max(0, parseFloat(e.target.value) || 0))}
          />
        </div>
      </section>

      {loading && <p className="note">Loading live data…</p>}
      {error && <p className="note warn">{error}</p>}

      {latest !== null && (
        <>
          <section className="panel position">
            <div className="stat">
              <div className="stat-label">{displayName}</div>
              <div className="stat-value mono">{isYield ? yieldPct(latest) : money(latest, currency)}</div>
              <div className="stat-sub">{latestDate ? `as of ${latestDate}` : ""}</div>
            </div>
            {assetClass === "fx" && (
              <div className="stat">
                <div className="stat-label">Rate</div>
                <div className="stat-value mono">{fmtRate(latest)}</div>
                <div className="stat-sub">{fxQuote} per 1 {fxBase}</div>
              </div>
            )}
            {positionValue !== null && (
              <div className="stat">
                <div className="stat-label">Your position</div>
                <div className="stat-value mono">{money(positionValue, currency)}</div>
                <div className="stat-sub">
                  {quantity.toLocaleString()} {assetClass === "fx" ? fxBase : QUANTITY_LABEL[assetClass].toLowerCase()}
                </div>
              </div>
            )}
            {risk && (
              <div className="stat">
                <div className="stat-label">Annualized volatility</div>
                <div className="stat-value mono amber">{pct(risk.volatilityAnnualized)}</div>
                <div className="stat-sub">historical, not predictive</div>
              </div>
            )}
          </section>

          <section className="panel">
            <div className="chart-head">
              <h2>Historical behavior</h2>
              <TimeRangePicker value={range} onChange={setRange} />
            </div>
            <p className="section-lede">
              Dots mark this asset's own highs, lows, and sharpest moves; dashed lines mark known
              market events. Click any point for news context around that date.
            </p>
            <HistoryChart
              data={history}
              events={events}
              extremes={extremes}
              onPointClick={(p) => setSelectedDate(p.date)}
            />
            {selectedDate && <NewsPanel query={query} date={selectedDate} />}
          </section>

          <ScenarioTable
            current={latest}
            currency={currency}
            mode={config.scenarioMode}
            quantity={quantity}
            unitLabel={assetClass === "fx" ? fxBase : QUANTITY_LABEL[assetClass].toLowerCase()}
          />

          {risk && <RiskCard risk={risk} />}

          {assetClass === "fx" && (
            <>
              <ForwardPanel
                spot={latest}
                homeCcy={fxQuote}
                targetCcy={fxBase}
                amount={quantity}
                dateNeeded={new Date(Date.now() + 365 * 86_400_000).toISOString().slice(0, 10)}
                iHome={iHome}
                iTarget={iTarget}
                onIHomeChange={setIHome}
                onITargetChange={setITarget}
              />
              <section className="panel">
                <h2>The hidden cost of converting</h2>
                <p className="section-lede">
                  Set what your provider charges to see the spread in money terms, on your{" "}
                  {quantity.toLocaleString()} {fxBase}.
                </p>
                <div className="markup-row">
                  <input type="range" min={0} max={0.05} step={0.001} value={markup} onChange={(e) => setMarkup(parseFloat(e.target.value))} />
                  <span className="mono markup-val">{pct(markup)}</span>
                </div>
                {provider && (
                  <div className="markup-out">
                    <span>You would pay <strong className="mono">{money(provider.cost, currency)}</strong></span>
                    <span className="amber">a hidden fee of <strong className="mono">{money(provider.fee, currency)}</strong></span>
                  </div>
                )}
              </section>
            </>
          )}
        </>
      )}
    </>
  );
}
