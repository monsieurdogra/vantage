import { useEffect, useState } from "react";
import type { AssetClass, PricePoint } from "../lib/data/types";
import { assetClassConfig } from "../lib/assetClass";
import { resolveRange, type TimeRange } from "../lib/data/ranges";

export interface AssetHistoryState {
  latest: number | null;
  latestDate: string;
  history: PricePoint[];
  loading: boolean;
  error: string;
}

export function useAssetHistory(assetClass: AssetClass, symbol: string, range: TimeRange): AssetHistoryState {
  const [state, setState] = useState<AssetHistoryState>({
    latest: null,
    latestDate: "",
    history: [],
    loading: false,
    error: "",
  });

  useEffect(() => {
    let cancelled = false;
    const config = assetClassConfig(assetClass);

    async function load() {
      setState((s) => ({ ...s, loading: true, error: "" }));
      try {
        const { start, end, intraday } = resolveRange(range);
        const [latest, history] = await Promise.all([
          config.client.getLatest(symbol),
          config.client.getHistory(symbol, start, end, { intraday }),
        ]);
        if (cancelled) return;
        setState({ latest: latest.value, latestDate: latest.date, history, loading: false, error: "" });
      } catch (e) {
        if (cancelled) return;
        setState({
          latest: null,
          latestDate: "",
          history: [],
          loading: false,
          error: e instanceof Error ? e.message : "Could not load data.",
        });
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [assetClass, symbol, range]);

  return state;
}
