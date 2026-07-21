/**
 * Crypto data client — CoinGecko public API, free, no key.
 * https://www.coingecko.com/en/api/documentation
 */
import type { DataClient, InstrumentMeta, PricePoint } from "./types";
import { cached, TTL } from "./cache";

const BASE = "https://api.coingecko.com/api/v3";

/** CoinGecko's free/public tier only serves the last 365 days of history. */
export const CRYPTO_MAX_HISTORY_DAYS = 364;

export const COINS = [
  { id: "bitcoin", displayName: "Bitcoin (BTC)" },
  { id: "ethereum", displayName: "Ethereum (ETH)" },
  { id: "tether", displayName: "Tether (USDT)" },
  { id: "binancecoin", displayName: "BNB (BNB)" },
  { id: "solana", displayName: "Solana (SOL)" },
  { id: "ripple", displayName: "XRP (XRP)" },
  { id: "usd-coin", displayName: "USD Coin (USDC)" },
  { id: "cardano", displayName: "Cardano (ADA)" },
  { id: "avalanche-2", displayName: "Avalanche (AVAX)" },
  { id: "dogecoin", displayName: "Dogecoin (DOGE)" },
  { id: "tron", displayName: "TRON (TRX)" },
  { id: "chainlink", displayName: "Chainlink (LINK)" },
  { id: "polkadot", displayName: "Polkadot (DOT)" },
  { id: "matic-network", displayName: "Polygon (MATIC)" },
  { id: "litecoin", displayName: "Litecoin (LTC)" },
  { id: "bitcoin-cash", displayName: "Bitcoin Cash (BCH)" },
  { id: "shiba-inu", displayName: "Shiba Inu (SHIB)" },
  { id: "stellar", displayName: "Stellar (XLM)" },
  { id: "uniswap", displayName: "Uniswap (UNI)" },
  { id: "near", displayName: "NEAR Protocol (NEAR)" },
  { id: "internet-computer", displayName: "Internet Computer (ICP)" },
  { id: "aptos", displayName: "Aptos (APT)" },
  { id: "cosmos", displayName: "Cosmos (ATOM)" },
  { id: "filecoin", displayName: "Filecoin (FIL)" },
  { id: "arbitrum", displayName: "Arbitrum (ARB)" },
  { id: "optimism", displayName: "Optimism (OP)" },
  { id: "monero", displayName: "Monero (XMR)" },
  { id: "ethereum-classic", displayName: "Ethereum Classic (ETC)" },
  { id: "vechain", displayName: "VeChain (VET)" },
  { id: "hedera-hashgraph", displayName: "Hedera (HBAR)" },
];

export function makeCryptoClient(): DataClient {
  return {
    async getLatest(id) {
      const data = await cached(`crypto:latest:${id}`, TTL.MINUTE * 5, async () => {
        const res = await fetch(`${BASE}/simple/price?ids=${id}&vs_currencies=usd`);
        if (!res.ok) throw new Error(`CoinGecko lookup failed (${res.status})`);
        return res.json();
      });
      const value = data?.[id]?.usd;
      if (typeof value !== "number") throw new Error("Price not available for this coin");
      return { date: new Date().toISOString().slice(0, 10), value };
    },
    async getHistory(id, start, end, opts) {
      const intraday = Boolean(opts?.intraday);
      return cached(`crypto:hist:${id}:${start}:${end}:${intraday ? "i" : "d"}`, TTL.HOUR, async () => {
        const toTs = Math.floor(new Date(end).getTime() / 1000);
        // CoinGecko's public API rejects any window starting more than 365 days
        // back (error 10012), so clamp rather than fail on the 5Y/Max presets.
        const earliest = toTs - CRYPTO_MAX_HISTORY_DAYS * 86_400;
        const fromTs = Math.max(Math.floor(new Date(start).getTime() / 1000), earliest);
        const res = await fetch(`${BASE}/coins/${id}/market_chart/range?vs_currency=usd&from=${fromTs}&to=${toTs}`);
        if (!res.ok) throw new Error(`CoinGecko history failed (${res.status})`);
        const data = await res.json();
        const prices: [number, number][] = data?.prices ?? [];
        // CoinGecko auto-varies granularity by window width (5-min < 1d, hourly
        // < 90d, daily otherwise). For intraday ranges keep full resolution;
        // otherwise collapse to one point per day.
        if (intraday) {
          const points: PricePoint[] = prices.map(([ts, value]) => ({
            date: new Date(ts).toISOString(),
            value,
          }));
          return points.sort((a, b) => a.date.localeCompare(b.date));
        }
        const byDay = new Map<string, number>();
        for (const [ts, price] of prices) {
          byDay.set(new Date(ts).toISOString().slice(0, 10), price);
        }
        const points: PricePoint[] = Array.from(byDay.entries()).map(([date, value]) => ({ date, value }));
        return points.sort((a, b) => a.date.localeCompare(b.date));
      });
    },
    async search(query) {
      const res = await fetch(`${BASE}/search?query=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error("CoinGecko search failed");
      const data = await res.json();
      const coins: Array<{ id: string; name: string; symbol: string }> = data?.coins ?? [];
      const meta: InstrumentMeta[] = coins.slice(0, 10).map((c) => ({
        assetClass: "crypto",
        symbol: c.id,
        displayName: `${c.name} (${c.symbol.toUpperCase()})`,
        nativeCurrency: "USD",
        unit: "price",
      }));
      return meta;
    },
  };
}

export function cryptoMeta(id: string): InstrumentMeta {
  const coin = COINS.find((c) => c.id === id);
  return {
    assetClass: "crypto",
    symbol: id,
    displayName: coin?.displayName ?? id,
    nativeCurrency: "USD",
    unit: "price",
  };
}
