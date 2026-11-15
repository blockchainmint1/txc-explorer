import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { queryOptions, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import {
  api,
  formatBytes,
  formatDifficulty,
  formatHashrate,
  formatSats,
  type Block,
} from "@/lib/txc-api";
import { SearchBar } from "@/components/SearchBar";
import { StatTile } from "@/components/StatTile";
import { HashLink } from "@/components/HashLink";
import { formatUsd } from "@/lib/coingecko";
import { getMarketData } from "@/lib/market.functions";
import { getPriceHistory } from "@/lib/market.functions";
import {
  getMoneySupply,
  getNetworkHashps,
  getHashrateHistory,
} from "@/lib/legacy.functions";
import { TimeAgo } from "@/components/TimeAgo";
import { SparkChart } from "@/components/SparkChart";

const blocksQO = queryOptions({
  queryKey: ["blocks", "latest"],
  queryFn: () => api.blocks(),
  refetchInterval: 30_000,
});
const feesQO = queryOptions({
  queryKey: ["fees"],
  queryFn: () => api.fees(),
  refetchInterval: 30_000,
});
const diffQO = queryOptions({
  queryKey: ["difficulty-adjustment"],
  queryFn: () => api.difficultyAdjustment(),
  refetchInterval: 60_000,
  staleTime: 30_000,
});
const hashrateQO = queryOptions({
  queryKey: ["hashrate", "history", "7d"],
  queryFn: () => getHashrateHistory({ data: { period: "7d" } }),
  refetchInterval: 5 * 60_000,
  staleTime: 2 * 60_000,
});
const marketQO = queryOptions({
  queryKey: ["market", "txc"],
  queryFn: () => getMarketData(),
  refetchInterval: 60_000,
  retry: 1,
});
const supplyQO = queryOptions({
  queryKey: ["legacy", "supply"],
  queryFn: () => getMoneySupply(),
  refetchInterval: 120_000,
  retry: 1,
});
const hashpsQO = queryOptions({
  queryKey: ["legacy", "hashps"],
  queryFn: () => getNetworkHashps(),
  refetchInterval: 60_000,
  retry: 1,
});
const rewardQO = queryOptions({
  queryKey: ["mining", "reward-stats", 100],
  queryFn: () => api.rewardStats(100),
  refetchInterval: 120_000,
});
const priceHistoryQO = queryOptions({
  queryKey: ["market", "txc", "history"],
  queryFn: () => getPriceHistory(),
  refetchInterval: 5 * 60_000,
  retry: 1,
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TXC Explorer — TEXITcoin Block Explorer" },
      {
        name: "description",
        content:
          "Live TEXITcoin (TXC) network stats and the latest confirmed blocks. Search by block, transaction, or address.",
      },
      {
        property: "og:title",
        content: "TXC Explorer — TEXITcoin Block Explorer",
      },
      {
        property: "og:description",
        content:
          "Live TEXITcoin (TXC) network stats and the latest confirmed blocks.",
      },
    ],
  }),
  loader: ({ context: { queryClient } }) => {
    void queryClient.ensureQueryData(blocksQO).catch(() => {});
    void queryClient.ensureQueryData(feesQO).catch(() => {});
    void queryClient.ensureQueryData(diffQO).catch(() => {});
  },
  component: Index,
});

function Index() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-10">
      <section className="space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="label-eyebrow">TEXITcoin · TXC</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-emerald-400">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
              </span>
              Live
            </span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight">
            The chain, <span className="text-primary">right now.</span>
          </h1>
          <p className="text-muted-foreground max-w-xl text-sm">
            Honest money, mined in Texas. Browse blocks, transactions, and
            addresses on the TEXITcoin network. 3-minute blocks. Sub-cent fees.
          </p>
        </div>
        <SearchBar size="lg" />
      </section>

      <Charts />
      <Market />
      <Stats />
      <Mining />
      <LatestBlocks />
      <LatestTransactions />
    </div>
  );
}

function Charts() {
  const history = useQuery(priceHistoryQO).data;
  const hashrate = useQuery(hashrateQO).data;
  const price = history?.points ?? [];

  const priceData = price.map((p) => ({ x: p.t, y: p.p }));
  const volData = price
    .filter((p) => p.v != null)
    .map((p) => ({ x: p.t, y: p.v! }));
  const hashData = (hashrate?.hashrates ?? []).map((h) => ({
    x: h.timestamp,
    y: h.avgHashrate,
  }));

  const priceFirst = priceData[0]?.y ?? 0;
  const priceLast = priceData[priceData.length - 1]?.y ?? 0;
  const priceChange = priceFirst ? ((priceLast - priceFirst) / priceFirst) * 100 : 0;
  const priceUp = priceChange >= 0;

  const hashLast = hashData[hashData.length - 1]?.y ?? 0;
  const hashFirst = hashData[0]?.y ?? 0;
  const hashChange = hashFirst ? ((hashLast - hashFirst) / hashFirst) * 100 : 0;
  const hashUp = hashChange >= 0;

  const volLast = volData[volData.length - 1]?.y ?? 0;
  const volFirst = volData[0]?.y ?? 0;
  const volChange = volFirst ? ((volLast - volFirst) / volFirst) * 100 : 0;
  const volUp = volChange >= 0;

  const fmtDate = (t: number) =>
    new Date(t * 1000).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });

  const historySource = history?.source === "coinmarketcap"
    ? "via CoinMarketCap"
    : history?.source === "coingecko"
      ? "via CoinGecko"
      : "";

  return (
    <section className="grid gap-3 md:grid-cols-3">
      <ChartCard
        label="Price · 30d"
        value={priceLast ? formatUsd(priceLast) : "—"}
        change={priceChange}
        up={priceUp}
        source={historySource}
      >
        <SparkChart
          data={priceData}
          color={priceUp ? "oklch(0.72 0.17 155)" : "var(--destructive)"}
          formatY={(v) => formatUsd(v)}
          formatX={fmtDate}
        />
      </ChartCard>
      <ChartCard
        label="Volume · 30d"
        value={volLast ? formatUsd(volLast, { compact: true }) : "—"}
        change={volChange}
        up={volUp}
        source={historySource}
      >
        <SparkChart
          data={volData}
          color="var(--primary)"
          formatY={(v) => formatUsd(v, { compact: true })}
          formatX={fmtDate}
        />
      </ChartCard>
      <ChartCard
        label="Network hashrate · 7 days"
        value={hashLast ? formatHashrate(hashLast) : "—"}
        change={hashChange}
        up={hashUp}
      >
        <SparkChart
          data={hashData}
          color="var(--primary)"
          formatY={(v) => formatHashrate(v)}
          formatX={fmtDate}
        />
      </ChartCard>
    </section>
  );
}

function ChartCard({
  label,
  value,
  change,
  up,
  source,
  children,
}: {
  label: string;
  value: React.ReactNode;
  change: number;
  up: boolean;
  source?: string;
  children: React.ReactNode;
}) {
  const changeColor = up ? "text-emerald-400" : "text-destructive";
  return (
    <div className="border border-border bg-card p-4 space-y-3">
      <div className="flex items-baseline justify-between">
        <span className="label-eyebrow">{label}</span>
        <div className="flex items-center gap-2">
          {source && (
            <span className="text-[10px] tracking-wider text-muted-foreground/60 font-mono uppercase">
              {source}
            </span>
          )}
          <span className={`text-xs font-mono ${changeColor}`}>
            {up ? "+" : ""}
            {change.toFixed(2)}%
          </span>
        </div>
      </div>
      <div className="text-2xl font-semibold tracking-tight font-mono">
        {value}
      </div>
      {children}
    </div>
  );
}

function Market() {
  const market = useQuery(marketQO).data;
  const supply = useQuery(supplyQO).data;
  if (!market) return null;
  const change = market.priceChange24h;
  const changeColor =
    change >= 0 ? "text-emerald-400" : "text-destructive";
  const changeSign = change >= 0 ? "+" : "";
  // Prefer authoritative on-chain supply; fall back to market provider only if unavailable.
  const circulating = supply ?? 0;
  const marketCap =
    market.marketCapUsd && market.marketCapUsd > 0
      ? (supply && market.priceUsd ? supply * market.priceUsd : market.marketCapUsd)
      : circulating * market.priceUsd;
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 className="label-eyebrow">Market</h2>
        <span className="text-[10px] tracking-widest text-muted-foreground/70 font-mono uppercase">
          {market.source === "coinmarketcap"
            ? "via CoinMarketCap"
            : market.source === "coingecko"
              ? "via CoinGecko"
              : "no source"}
          {market.rank ? ` · rank #${market.rank}` : ""}
        </span>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile
          label="Price (USD)"
          value={formatUsd(market.priceUsd)}
          sub={
            <span className={`${changeColor}`}>
              {changeSign}
              {change.toFixed(2)}% 24h
            </span>
          }
        />
        <StatTile
          label="Market cap"
          value={formatUsd(marketCap, { compact: true })}
          sub={
            market.volume24hUsd
              ? `vol ${formatUsd(market.volume24hUsd, { compact: true })} 24h`
              : undefined
          }
        />
        <StatTile
          label="Circulating supply"
          value={supply == null ? "—" : `${Math.round(circulating).toLocaleString()} TXC`}
          sub={
            market.maxSupply
              ? `of ${Math.round(market.maxSupply).toLocaleString()} max`
              : market.totalSupply
              ? `of ${Math.round(market.totalSupply).toLocaleString()} total`
              : undefined
          }
        />
        <StatTile
          label="24h change"
          value={
            <span className={changeColor}>
              {changeSign}
              {change.toFixed(2)}%
            </span>
          }
          sub="vs USD"
        />
      </div>
    </section>
  );
}

function Stats() {
  const blocks = useSuspenseQuery(blocksQO).data;
  const fees = useSuspenseQuery(feesQO).data;
  const diff = useSuspenseQuery(diffQO).data;
  const hashrate = useQuery(hashrateQO).data;
  const hashps = useQuery(hashpsQO).data;

  const tipHeight = blocks[0]?.height ?? 0;
  const avgBlockTime =
    blocks.length > 1
      ? Math.round(
          (blocks[0].timestamp - blocks[blocks.length - 1].timestamp) /
            (blocks.length - 1),
        )
      : 0;

  return (
    <section className="space-y-3">
      <h2 className="label-eyebrow">Network</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        <StatTile label="Block height" value={tipHeight.toLocaleString()} />
        <StatTile
          label="Network hashrate"
          value={
            hashps
              ? formatHashrate(hashps)
              : hashrate
                ? formatHashrate(hashrate.currentHashrate)
                : "—"
          }
        />
        <StatTile
          label="Difficulty"
          value={formatDifficulty(blocks[0]?.difficulty ?? 0)}
          sub={`${diff.difficultyChange >= 0 ? "+" : ""}${diff.difficultyChange.toFixed(2)}% in ${diff.remainingBlocks} blk`}
        />
        <StatTile
          label="Fastest fee"
          value={`${fees.fastestFee} sat/vB`}
          sub={`econ ${fees.economyFee} · min ${fees.minimumFee}`}
        />
        <StatTile
          label="Avg block time"
          value={
            avgBlockTime
              ? `${Math.floor(avgBlockTime / 60)}m ${avgBlockTime % 60}s`
              : "—"
          }
          sub={`last ${blocks.length} blocks`}
        />
        <StatTile
          label="Last block"
          value={blocks[0] ? <TimeAgo unix={blocks[0].timestamp} /> : "—"}
        />
      </div>
      <RetargetCard diff={diff} />
    </section>
  );
}

function RetargetCard({ diff }: { diff: { progressPercent: number; difficultyChange: number; remainingBlocks: number; estimatedRetargetDate: number; nextRetargetHeight: number } }) {
  const changeColor = diff.difficultyChange >= 0 ? "text-emerald-400" : "text-destructive";
  const changeSign = diff.difficultyChange >= 0 ? "+" : "";
  // API returns milliseconds
  const eta = new Date(diff.estimatedRetargetDate > 1e12 ? diff.estimatedRetargetDate : diff.estimatedRetargetDate * 1000);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  const msLeft = now != null ? Math.max(0, eta.getTime() - now) : 0;
  const hours = Math.floor(msLeft / 3600000);
  const minutes = Math.floor((msLeft % 3600000) / 60000);

  return (
    <div className="border border-border bg-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="label-eyebrow">Difficulty retarget</span>
        <span className={`text-xs font-mono ${changeColor}`}>
          {changeSign}{diff.difficultyChange.toFixed(2)}% est.
        </span>
      </div>
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-muted-foreground font-mono">
          <span>Block #{diff.nextRetargetHeight - 2016}</span>
          <span>#{diff.nextRetargetHeight.toLocaleString()}</span>
        </div>
        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${diff.progressPercent}%` }}
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <div>
          <span className="label-eyebrow">Blocks left</span>
          <div className="font-mono text-lg">{diff.remainingBlocks.toLocaleString()}</div>
        </div>
        <div>
          <span className="label-eyebrow">Est. time</span>
          <div className="font-mono text-lg">
            {hours}h {minutes}m
          </div>
        </div>
        <div>
          <span className="label-eyebrow">Progress</span>
          <div className="font-mono text-lg">{diff.progressPercent.toFixed(1)}%</div>
        </div>
      </div>
    </div>
  );
}

function LatestBlocks() {
  const blocks = useSuspenseQuery(blocksQO).data;
  return (
    <section className="space-y-3">
      <h2 className="label-eyebrow">Latest blocks</h2>
      <div className="border border-border bg-card overflow-hidden">
        <div className="grid grid-cols-12 gap-2 px-4 py-2 text-xs text-muted-foreground border-b border-border bg-secondary/40">
          <div className="col-span-2">Height</div>
          <div className="col-span-2">Age</div>
          <div className="col-span-1 text-right">Txs</div>
          <div className="col-span-2 text-right">Size</div>
          <div className="col-span-5">Hash</div>
        </div>
        {blocks.map((b: Block) => (
          <div
            key={b.id}
            className="grid grid-cols-12 gap-2 px-4 py-2.5 text-sm border-b border-border last:border-b-0 hover:bg-secondary/30"
          >
            <div className="col-span-2 font-mono">
              <Link
                to="/block/$hash"
                params={{ hash: b.id }}
                className="text-primary hover:underline"
              >
                #{b.height.toLocaleString()}
              </Link>
            </div>
            <div className="col-span-2 text-muted-foreground font-mono">
              <TimeAgo unix={b.timestamp} />
            </div>
            <div className="col-span-1 text-right font-mono">{b.tx_count}</div>
            <div className="col-span-2 text-right font-mono text-muted-foreground">
              {formatBytes(b.size)}
            </div>
            <div className="col-span-5 truncate">
              <HashLink hash={b.id} kind="block" head={10} tail={10} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function LatestTransactions() {
  const blocks = useSuspenseQuery(blocksQO).data;
  const latestBlock = blocks[0];
  const txids = useQuery({
    queryKey: ["block-txids", latestBlock?.id],
    queryFn: () => (latestBlock ? api.blockTxids(latestBlock.id) : Promise.resolve([])),
    enabled: !!latestBlock,
  }).data;

  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 className="label-eyebrow">Latest transactions</h2>
        {latestBlock && (
          <span className="text-[10px] tracking-widest text-muted-foreground/70 font-mono uppercase">
            Block #{latestBlock.height.toLocaleString()}
          </span>
        )}
      </div>
      <div className="border border-border bg-card divide-y divide-border overflow-hidden">
        {!txids && (
          <div className="px-4 py-6 text-sm text-muted-foreground">
            Loading transactions…
          </div>
        )}
        {txids?.length === 0 && (
          <div className="px-4 py-6 text-sm text-muted-foreground">
            No transactions in this block.
          </div>
        )}
        {txids?.slice(0, 20).map((txid) => (
          <div key={txid} className="px-4 py-2.5 hover:bg-secondary/30">
            <HashLink hash={txid} kind="tx" head={16} tail={16} />
          </div>
        ))}
        {txids && txids.length > 20 && (
          <div className="px-4 py-3 text-xs text-muted-foreground">
            Showing first 20 of {txids.length}.
            <Link
              to="/block/$hash"
              params={{ hash: latestBlock!.id }}
              className="text-primary hover:underline ml-1"
            >
              View all →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

function Mining() {
  const stats = useQuery(rewardQO).data;
  const blocks = useSuspenseQuery(blocksQO).data;
  if (!stats) return null;
  const reward = Number(stats.totalReward);
  const fees = Number(stats.totalFee);
  const txs = Number(stats.totalTx);
  const blockCount = stats.endBlock - stats.startBlock + 1;
  const avgReward = reward / blockCount;
  const subsidy = reward - fees;
  const feePct = reward > 0 ? (fees / reward) * 100 : 0;
  // Top miner from the recent on-screen blocks (best-effort, mempool extras pool name).
  const poolCounts = new Map<string, number>();
  for (const b of blocks) {
    const name = b.extras?.pool?.name;
    if (name) poolCounts.set(name, (poolCounts.get(name) ?? 0) + 1);
  }
  const topPool = [...poolCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 className="label-eyebrow">Mining · last {blockCount} blocks</h2>
        <span className="text-[10px] tracking-widest text-muted-foreground/70 font-mono uppercase">
          #{stats.startBlock.toLocaleString()} – #{stats.endBlock.toLocaleString()}
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatTile
          label="Total reward"
          value={formatSats(reward)}
          sub={`subsidy ${formatSats(subsidy)}`}
        />
        <StatTile
          label="Total fees"
          value={formatSats(fees)}
          sub={`${feePct.toFixed(2)}% of reward`}
        />
        <StatTile
          label="Avg reward / block"
          value={formatSats(avgReward)}
          sub={`${txs.toLocaleString()} txs total`}
        />
        <StatTile
          label="Top miner (recent)"
          value={topPool ? topPool[0] : "—"}
          sub={topPool ? `${topPool[1]} of last ${blocks.length}` : undefined}
        />
      </div>
    </section>
  );
}

