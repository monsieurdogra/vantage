import { useState } from "react";
import type { AssetClass } from "../../lib/data/types";
import { assetClassConfig } from "../../lib/assetClass";
import AssetClassPicker from "../layout/AssetClassPicker";
import InstrumentPicker from "../layout/InstrumentPicker";

interface Props {
  onAdd: (p: {
    assetClass: AssetClass;
    symbol: string;
    displayName: string;
    quantity: number;
    valuationCcy: string;
    costBasis: number | null;
    openedAt?: string;
  }) => void;
}

export default function PositionForm({ onAdd }: Props) {
  const [assetClass, setAssetClass] = useState<AssetClass>("fx");
  const config = assetClassConfig(assetClass);
  const [symbol, setSymbol] = useState(config.defaultInstruments[0].symbol);
  const [displayName, setDisplayName] = useState(config.defaultInstruments[0].displayName);
  const [quantity, setQuantity] = useState(1000);
  const [costBasis, setCostBasis] = useState<string>("");
  const [openedAt, setOpenedAt] = useState<string>("");

  function handleAssetClassChange(ac: AssetClass) {
    setAssetClass(ac);
    const cfg = assetClassConfig(ac);
    setSymbol(cfg.defaultInstruments[0].symbol);
    setDisplayName(cfg.defaultInstruments[0].displayName);
  }

  const meta = config.metaFor(symbol);
  const isBond = meta.unit === "yield";

  function submit() {
    const basis = costBasis.trim() === "" ? null : Math.max(0, parseFloat(costBasis) || 0);
    onAdd({
      assetClass,
      symbol,
      displayName,
      quantity,
      valuationCcy: meta.nativeCurrency,
      costBasis: isBond ? null : basis,
      openedAt: openedAt || undefined,
    });
    setCostBasis("");
    setOpenedAt("");
  }

  return (
    <div className="panel">
      <h2>Add a position</h2>
      <div className="setup">
        <AssetClassPicker value={assetClass} onChange={handleAssetClassChange} />
        <InstrumentPicker
          assetClass={assetClass}
          symbol={symbol}
          onChange={(s, name) => { setSymbol(s); setDisplayName(name); }}
        />
        <div className="field">
          <label>{isBond ? "Face value" : "Quantity"}</label>
          <input
            type="number"
            value={quantity}
            min={0}
            onChange={(e) => setQuantity(Math.max(0, parseFloat(e.target.value) || 0))}
          />
        </div>
        {!isBond && (
          <>
            <div className="field">
              <label>Price paid / unit <span className="muted tiny">({meta.nativeCurrency}, optional)</span></label>
              <input
                type="number"
                value={costBasis}
                min={0}
                placeholder="optional"
                onChange={(e) => setCostBasis(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Buy date <span className="muted tiny">(optional)</span></label>
              <input type="date" value={openedAt} onChange={(e) => setOpenedAt(e.target.value)} />
            </div>
          </>
        )}
        <button type="button" className="btn-primary" onClick={submit}>
          Add position
        </button>
      </div>
      {isBond && <p className="muted tiny">Bonds are tracked by face value with yield as context, no unit-price P&amp;L.</p>}
    </div>
  );
}
