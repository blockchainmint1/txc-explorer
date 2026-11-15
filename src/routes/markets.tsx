import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import {
  getMarketData,
  getPriceHistory,
  getMarketTickers,
} from "@/lib/market.functions";
import { getMoneySupply } from "@/lib/legacy.functions";
import { formatUsd } from "@/lib/coingecko";
import { StatTile } from "@/components/StatTile";
import { SparkChart } from "@/components/SparkChart";

const marketQO = queryOptions({
  queryKey: ["market", "txc"],
  queryFn: () => getMarketData(),
  refetchInterval: 60_000,
  staleTime: 30_000,
});
const historyQO = queryOptions({
  queryKey: ["market", "txc", "history"],
  queryFn: () => getPriceHistory(),
  refetchInterval: 5 * 60_000,
  staleTime: 60_000,
});
const tickersQO = queryOptions({
  queryKey: ["market", "txc", "tickers"],
  queryFn: () => getMarketTickers(),
  refetchInterval: 5 * 60_000,
  staleTime: 60_000,
});
const supplyQO = queryOptions({
  queryKey: ["legacy", "supply"],
  queryFn: () => getMoneySupply(),
  refetchInterval: 120_000,
  staleTime: 60_000,
});

export const Route = createFileRoute("/markets")({
  head: () => ({
    meta: [
      { title: "TXC Markets — Price, Volume & Exchanges" },
      {
        name: "description",
        content:
          "Live TEXITcoin price, market cap, 24h volume, 30-day history, and where to trade TXC.",
      },
      { property: "og:title", content: "TEXITcoin Markets" },
      {
        property: "og:description",
        content:
          "Live TXC price, volume, market cap, and a list of exchanges trading TEXITcoin.",
      },
    ],
  }),
  loader: ({ context: { queryClient } }) => {
    void queryClient.ensureQueryData(marketQO).catch(() => {});
    void queryClient.ensureQueryData(historyQO).catch(() => {});
    void queryClient.ensureQueryData(tickersQO).catch(() => {});
    void queryClient.ensureQueryData(supplyQO).catch(() => {});
  },
  component: MarketsPage,
});

function MarketsPage() {
  const market = useSuspenseQuery(marketQO).data;
  const history = useQuery(historyQO).data;
  const tickers = useQuery(tickersQO).data;
  const onChainSupply = useQuery(supplyQO).data;
  const circulating = onChainSupply ?? 0;
  const marketCap =
    onChainSupply && market.priceUsd
      ? onChainSupply * market.priceUsd
      : market.marketCapUsd;

  const priceData = (history?.points ?? []).map((p) => ({ x: p.t, y: p.p }));
  const volData = (history?.points ?? [])
    .filter((p) => p.v != null)
    .map((p) => ({ x: p.t, y: p.v! }));

  const change = market.priceChange24h;
  const changeColor = change >= 0 ? "text-emerald-400" : "text-destructive";
  const changeSign = change >= 0 ? "+" : "";
  const source =
    market.source === "coinmarketcap"
      ? "via CoinMarketCap"
      : market.source === "coingecko"
        ? "via CoinGecko"
        : "no source";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-10">
      <div className="space-y-2">
        <div className="flex items-baseline justify-between flex-wrap gap-2">
          <div>
            <span className="label-eyebrow">Markets</span>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
              TEXITcoin markets
            </h1>
          </div>
          <span className="text-[10px] tracking-widest text-muted-foreground/70 font-mono uppercase">
            {source}
            {market.rank ? ` · rank #${market.rank}` : ""}
          </span>
        </div>
        <p className="text-sm text-muted-foreground max-w-2xl">
          Live price, volume, and where TXC changes hands.
        </p>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile
          label="Price (USD)"
          value={formatUsd(market.priceUsd)}
          sub={
            <span className={changeColor}>
              {changeSign}
              {change.toFixed(2)}% 24h
            </span>
          }
        />
        <StatTile
          label="Market cap"
          value={formatUsd(marketCap, { compact: true })}
        />
        <StatTile
          label="24h volume"
          value={
            market.volume24hUsd
              ? formatUsd(market.volume24hUsd, { compact: true })
              : "—"
          }
        />
        <StatTile
          label="Circulating"
          value={onChainSupply == null ? "—" : `${Math.round(circulating).toLocaleString()} TXC`}
          sub={
            market.maxSupply
              ? `of ${Math.round(market.maxSupply).toLocaleString()} max`
              : undefined
          }
        />
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        <div className="border border-border bg-card p-4 space-y-3">
          <span className="label-eyebrow">Price · 30d</span>
          <SparkChart
            data={priceData}
            color="var(--primary)"
            formatY={(v) => formatUsd(v)}
            formatX={(t) =>
              new Date(t * 1000).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })
            }
          />
        </div>
        <div className="border border-border bg-card p-4 space-y-3">
          <span className="label-eyebrow">Volume · 30d</span>
          <SparkChart
            data={volData}
            color="var(--primary)"
            formatY={(v) => formatUsd(v, { compact: true })}
            formatX={(t) =>
              new Date(t * 1000).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })
            }
          />
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between flex-wrap gap-2">
          <h2 className="label-eyebrow">Where to trade</h2>
          {tickers?.source === "coingecko" && (
            <span className="text-[10px] tracking-widest text-muted-foreground/70 font-mono uppercase">
              live · via CoinGecko
            </span>
          )}
        </div>
        <TickerTable tickers={tickers?.tickers ?? []} />
        <p className="text-xs text-muted-foreground">
          Listing is sourced from public market aggregators — always confirm
          the exchange and pair before sending funds. Want your exchange
          listed? Ping us at{" "}
          <a
            href="https://texitcoin.org"
            target="_blank"
            rel="noreferrer"
            className="text-primary hover:underline"
          >
            texitcoin.org
          </a>
          .
        </p>
      </section>
    </div>
  );
}

function TickerTable({
  tickers,
}: {
  tickers: {
    exchange: string;
    exchangeUrl?: string;
    pair: string;
    priceUsd: number | null;
    volume24hUsd: number | null;
    tradeUrl?: string;
  }[];
}) {
  if (!tickers.length) {
    return (
      <div className="border border-border bg-card p-6 text-sm text-muted-foreground text-center">
        No live tickers available right now.
      </div>
    );
  }
  return (
    <div className="border border-border bg-card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-xs text-muted-foreground bg-secondary/40">
          <tr>
            <th className="text-left px-4 py-2 font-normal">Exchange</th>
            <th className="text-left px-4 py-2 font-normal">Pair</th>
            <th className="text-right px-4 py-2 font-normal">Price</th>
            <th className="text-right px-4 py-2 font-normal">24h vol</th>
            <th className="text-right px-4 py-2 font-normal">Trade</th>
          </tr>
        </thead>
        <tbody>
          {tickers.map((t, i) => (
            <tr
              key={`${t.exchange}-${t.pair}-${i}`}
              className="border-t border-border hover:bg-secondary/30"
            >
              <td className="px-4 py-2">
                {t.exchangeUrl ? (
                  <a
                    href={t.exchangeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-primary"
                  >
                    {t.exchange}
                  </a>
                ) : (
                  t.exchange
                )}
              </td>
              <td className="px-4 py-2 font-mono text-xs">{t.pair}</td>
              <td className="px-4 py-2 text-right font-mono">
                {t.priceUsd != null ? formatUsd(t.priceUsd) : "—"}
              </td>
              <td className="px-4 py-2 text-right font-mono text-muted-foreground">
                {t.volume24hUsd != null
                  ? formatUsd(t.volume24hUsd, { compact: true })
                  : "—"}
              </td>
              <td className="px-4 py-2 text-right">
                {t.tradeUrl ? (
                  <a
                    href={t.tradeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline text-xs"
                  >
                    trade ↗
                  </a>
                ) : (
                  <span className="text-muted-foreground text-xs">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}