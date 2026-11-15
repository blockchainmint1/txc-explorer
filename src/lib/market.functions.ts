import { createServerFn } from "@tanstack/react-start";

export interface MarketData {
  priceUsd: number;
  marketCapUsd: number;
  circulatingSupply: number;
  totalSupply: number | null;
  maxSupply: number | null;
  priceChange24h: number;
  priceChange7d: number | null;
  volume24hUsd: number;
  rank: number | null;
  lastUpdated: string;
  source: "coinmarketcap" | "coingecko" | "none";
}

const EMPTY: MarketData = {
  priceUsd: 0,
  marketCapUsd: 0,
  circulatingSupply: 0,
  totalSupply: null,
  maxSupply: null,
  priceChange24h: 0,
  priceChange7d: null,
  volume24hUsd: 0,
  rank: null,
  lastUpdated: "",
  source: "none",
};

async function fromCmc(apiKey: string): Promise<MarketData | null> {
  const url =
    "https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest?symbol=TXC&convert=USD";
  const res = await fetch(url, {
    headers: {
      "X-CMC_PRO_API_KEY": apiKey,
      accept: "application/json",
    },
  });
  if (!res.ok) return null;
  const j: any = await res.json();
  // Symbol responses come back as an array keyed by symbol. Pick the entry
  // whose slug looks like texitcoin in case CMC ever lists a colliding TXC.
  const arr = j?.data?.TXC;
  if (!arr) return null;
  const list: any[] = Array.isArray(arr) ? arr : [arr];
  const coin =
    list.find((c) => String(c?.slug ?? "").toLowerCase().includes("texit")) ??
    list[0];
  if (!coin) return null;
  const q = coin.quote?.USD ?? {};
  return {
    priceUsd: q.price ?? 0,
    marketCapUsd: q.market_cap ?? 0,
    circulatingSupply: coin.circulating_supply ?? 0,
    totalSupply: coin.total_supply ?? null,
    maxSupply: coin.max_supply ?? null,
    priceChange24h: q.percent_change_24h ?? 0,
    priceChange7d: q.percent_change_7d ?? null,
    volume24hUsd: q.volume_24h ?? 0,
    rank: coin.cmc_rank ?? null,
    lastUpdated: q.last_updated ?? coin.last_updated ?? "",
    source: "coinmarketcap",
  };
}

async function fromCoinGecko(): Promise<MarketData | null> {
  const res = await fetch(
    "https://api.coingecko.com/api/v3/coins/texitcoin?localization=false&tickers=false&community_data=false&developer_data=false&sparkline=false",
  );
  if (!res.ok) return null;
  const j: any = await res.json();
  const m = j.market_data ?? {};
  const priceUsd = m.current_price?.usd ?? 0;
  const totalSupply = m.total_supply ?? null;
  let circulating = m.circulating_supply ?? 0;
  if (!circulating && totalSupply) circulating = totalSupply;
  let mcap = m.market_cap?.usd ?? 0;
  if (!mcap && circulating && priceUsd) mcap = priceUsd * circulating;
  return {
    priceUsd,
    marketCapUsd: mcap,
    circulatingSupply: circulating,
    totalSupply,
    maxSupply: m.max_supply ?? null,
    priceChange24h: m.price_change_percentage_24h ?? 0,
    priceChange7d: m.price_change_percentage_7d ?? null,
    volume24hUsd: m.total_volume?.usd ?? 0,
    rank: j.market_cap_rank ?? null,
    lastUpdated: m.last_updated ?? "",
    source: "coingecko",
  };
}

export const getMarketData = createServerFn({ method: "GET" }).handler(
  async (): Promise<MarketData> => {
    const { cached } = await import("./cache.server");
    return cached("market", 120_000, loadMarketData).catch(() => EMPTY);
  },
);

async function loadMarketData(): Promise<MarketData> {
  {
    const key = process.env.CMC_API;
    if (key) {
      try {
        const cmc = await fromCmc(key);
        if (cmc && cmc.priceUsd > 0) return cmc;
      } catch (err) {
        console.error("CMC fetch failed:", err);
      }
    }
    try {
      const cg = await fromCoinGecko();
      if (cg) return cg;
    } catch (err) {
      console.error("CoinGecko fetch failed:", err);
    }
    throw new Error("no market source");
  }
}

export interface PricePoint {
  t: number; // unix seconds
  p: number; // usd price
  v?: number; // usd volume (optional, from CMC OHLCV)
}

async function cmcHistory(
  apiKey: string,
  days: number,
): Promise<{ points: PricePoint[]; source: string } | null> {
  const url =
    "https://pro-api.coinmarketcap.com/v2/cryptocurrency/ohlcv/historical" +
    `?symbol=TXC&time_period=daily&count=${days}&convert=USD`;
  const res = await fetch(url, {
    headers: { "X-CMC_PRO_API_KEY": apiKey, accept: "application/json" },
  });
  if (!res.ok) {
    console.error("CMC history HTTP", res.status, await res.text());
    return null;
  }
  const j: any = await res.json();
  const arr = j?.data?.TXC;
  if (!arr) return null;
  const list: any[] = Array.isArray(arr) ? arr : [arr];
  const coin =
    list.find((c) => String(c?.slug ?? "").toLowerCase().includes("texit")) ??
    list[0];
  const quotes: any[] = coin?.quotes ?? [];
  if (!quotes.length) return null;
  const points = quotes
    .map((q) => {
      const usd = q.quote?.USD ?? {};
      const ts = usd.timestamp ?? q.time_close ?? q.time_open;
      const price = usd.close ?? usd.price;
      const vol = usd.volume_24h ?? usd.volume ?? undefined;
      if (!ts || price == null) return null;
      const pt: PricePoint = {
        t: Math.floor(new Date(ts).getTime() / 1000),
        p: Number(price),
      };
      if (vol != null) pt.v = Number(vol);
      return pt;
    })
    .filter((x): x is PricePoint => x !== null)
    .sort((a, b) => a.t - b.t);
  return { points, source: "coinmarketcap" };
}

async function coinGeckoHistory(
  days: number,
): Promise<{ points: PricePoint[]; source: string }> {
  const res = await fetch(
    `https://api.coingecko.com/api/v3/coins/texitcoin/market_chart?vs_currency=usd&days=${days}&interval=daily`,
  );
  if (!res.ok) return { points: [], source: "coingecko" };
  const j: any = await res.json();
  const prices: [number, number][] = j?.prices ?? [];
  const vols: [number, number][] = j?.total_volumes ?? [];
  const volMap = new Map<number, number>();
  for (const [ms, v] of vols) {
    volMap.set(Math.floor(ms / 1000), v);
  }
  const points = prices.map(([ms, p]) => {
    const t = Math.floor(ms / 1000);
    const pt: PricePoint = { t, p };
    const v = volMap.get(t);
    if (v != null) pt.v = v;
    return pt;
  });
  return { points, source: "coingecko" };
}

export interface PriceHistory {
  points: PricePoint[];
  source: string;
}

export const getPriceHistory = createServerFn({ method: "GET" }).handler(
  async (): Promise<PriceHistory> => {
    const { cached } = await import("./cache.server");
    return cached("price-history", 30 * 60_000, loadPriceHistory).catch(() => ({ points: [], source: "none" }));
  },
);

async function loadPriceHistory(): Promise<PriceHistory> {
  {
    const days = 30;
    const key = process.env.CMC_API;
    if (key) {
      try {
        const cmc = await cmcHistory(key, days);
        if (cmc && cmc.points.length) return cmc;
      } catch (err) {
        console.error("CMC history fetch failed:", err);
      }
    }
    try {
      return await coinGeckoHistory(days);
    } catch (err) {
      console.error("CoinGecko history fetch failed:", err);
      throw err;
    }
  }
}

export interface Ticker {
  exchange: string;
  exchangeUrl?: string;
  pair: string; // e.g. "TXC/USDT"
  priceUsd: number | null;
  volume24hUsd: number | null;
  tradeUrl?: string;
  lastTraded?: string;
}

export interface Tickers {
  tickers: Ticker[];
  source: "coingecko" | "none";
}

export const getMarketTickers = createServerFn({ method: "GET" }).handler(
  async (): Promise<Tickers> => {
    const { cached } = await import("./cache.server");
    return cached("tickers", 10 * 60_000, loadTickers);
  },
);

async function loadTickers(): Promise<Tickers> {
  {
    try {
      const res = await fetch(
        "https://api.coingecko.com/api/v3/coins/texitcoin/tickers?include_exchange_logo=false&depth=false",
      );
      if (!res.ok) return { tickers: [], source: "none" };
      const j: any = await res.json();
      const raw: any[] = j?.tickers ?? [];
      const tickers: Ticker[] = raw
        .map((t) => ({
          exchange: t?.market?.name ?? "Unknown",
          exchangeUrl: t?.market?.identifier
            ? `https://www.coingecko.com/en/exchanges/${t.market.identifier}`
            : undefined,
          pair: `${t?.base ?? "TXC"}/${t?.target ?? ""}`.replace(/\/$/, ""),
          priceUsd: t?.converted_last?.usd ?? null,
          volume24hUsd: t?.converted_volume?.usd ?? null,
          tradeUrl: t?.trade_url ?? undefined,
          lastTraded: t?.last_traded_at ?? undefined,
        }))
        .sort(
          (a, b) => (b.volume24hUsd ?? 0) - (a.volume24hUsd ?? 0),
        );
      return { tickers, source: "coingecko" };
    } catch (err) {
      console.error("CG tickers fetch failed:", err);
      return { tickers: [], source: "none" };
    }
  }
}