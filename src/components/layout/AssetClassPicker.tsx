import { ASSET_CLASSES, assetClassConfig } from "../../lib/assetClass";
import type { AssetClass } from "../../lib/data/types";

interface Props {
  value: AssetClass;
  onChange: (ac: AssetClass) => void;
}

export default function AssetClassPicker({ value, onChange }: Props) {
  return (
    <div className="field">
      <label>Asset class</label>
      <select value={value} onChange={(e) => onChange(e.target.value as AssetClass)}>
        {ASSET_CLASSES.map((ac) => (
          <option key={ac} value={ac}>{assetClassConfig(ac).label}</option>
        ))}
      </select>
    </div>
  );
}
