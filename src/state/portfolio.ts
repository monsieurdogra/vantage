import { useEffect, useState } from "react";
import type { AssetClass } from "../lib/data/types";

export interface Position {
  id: string;
  assetClass: AssetClass;
  symbol: string;
  displayName: string;
  quantity: number; // shares, currency units, face value, or coin units
  valuationCcy: string; // currency the position's current value is expressed in
  costBasis: number | null; // price paid per unit in valuationCcy; null = unknown (no P&L)
  openedAt: string; // buy date
}

const STORAGE_KEY = "vantage:portfolio:v3";

/**
 * A deliberately balanced starter book (~$10k across four asset classes) so the
 * aggregate-risk and correlation panels show a meaningful diversification
 * number on first run instead of a single position dominating the weights.
 * Quantities are round numbers, so the exact total drifts with the market.
 */
export function demoPositions(): Position[] {
  const seed: Array<Omit<Position, "id">> = [
    {
      assetClass: "stocks", symbol: "VOO", displayName: "Vanguard S&P 500 ETF (VOO)",
      quantity: 5, valuationCcy: "USD", costBasis: 610, openedAt: "2025-09-15",
    },
    {
      assetClass: "crypto", symbol: "bitcoin", displayName: "Bitcoin (BTC)",
      quantity: 0.04, valuationCcy: "USD", costBasis: 58000, openedAt: "2025-11-03",
    },
    {
      assetClass: "fx", symbol: "EUR_USD", displayName: "EUR / USD",
      quantity: 2000, valuationCcy: "USD", costBasis: 1.09, openedAt: "2026-01-12",
    },
    {
      assetClass: "bonds", symbol: "DGS10", displayName: "US 10-Year Treasury Yield",
      quantity: 2000, valuationCcy: "USD", costBasis: null, openedAt: "2026-02-01",
    },
  ];
  return seed.map((p) => ({ ...p, id: crypto.randomUUID() }));
}

function load(): Position[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
    return demoPositions();
  } catch {
    return demoPositions();
  }
}

function save(positions: Position[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
  } catch {
    // ignore
  }
}

export function usePortfolio() {
  const [positions, setPositions] = useState<Position[]>(() => load());

  useEffect(() => {
    save(positions);
  }, [positions]);

  function addPosition(p: Omit<Position, "id" | "openedAt"> & { openedAt?: string }) {
    const position: Position = {
      ...p,
      id: crypto.randomUUID(),
      openedAt: p.openedAt || new Date().toISOString().slice(0, 10),
    };
    setPositions((prev) => [...prev, position]);
  }

  function removePosition(id: string) {
    setPositions((prev) => prev.filter((p) => p.id !== id));
  }

  function resetToDemo() {
    setPositions(demoPositions());
  }

  function clearAll() {
    setPositions([]);
  }

  return { positions, addPosition, removePosition, resetToDemo, clearAll };
}
