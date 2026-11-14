import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { api, formatBytes } from "@/lib/txc-api";
import { StatTile } from "@/components/StatTile";

const mempoolQO = queryOptions({
  queryKey: ["mempool"],
  queryFn: () => api.mempool(),
  refetchInterval: 10_000,
});
const statsQO = queryOptions({
  queryKey: ["mempool", "2h"],
  queryFn: () => api.mempoolStats2h().catch(() => []),
  refetchInterval: 30_000,
});
const feesQO = queryOptions({
  queryKey: ["fees"],
  queryFn: () => api.fees(),
  refetchInterval: 30_000,
});

export const Route = createFileRoute("/mempool")({
  head: () => ({
    meta: [
      { title: "Mempool — TXC Explorer" },
      {
        name: "description",
        content:
          "Live TEXITcoin mempool: pending transaction count, virtual size, total fees, and fee recommendations.",
      },
      { property: "og:title", content: "TEXITcoin Mempool" },
      {
        property: "og:description",
        content: "Pending TEXITcoin transactions, fees, and 2-hour traffic.",
      },
    ],
  }),
  loader: ({ context: { queryClient } }) => {
    void queryClient.ensureQueryData(mempoolQO).catch(() => {});
    void queryClient.ensureQueryData(statsQO).catch(() => {});
    void queryClient.ensureQueryData(feesQO).catch(() => {});
  },
  component: MempoolPage,
});

function MempoolPage() {
  const m = useSuspenseQuery(mempoolQO).data;
  const stats = useSuspenseQuery(statsQO).data;
  const fees = useSuspenseQuery(feesQO).data;

  const recent = stats.slice(0, 24); // ~2h at 5-min cadence
  const maxCount = Math.max(1, ...recent.map((s) => s.count));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      <div className="space-y-2">
        <span className="label-eyebrow">Mempool</span>
        <h1 className="text-3xl font-semibold tracking-tight">
          Pending transactions
        </h1>
        <p className="text-sm text-muted-foreground max-w-xl">
          What's currently waiting to be confirmed on the TEXITcoin network.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatTile label="Pending txs" value={m.count.toLocaleString()} />
        <StatTile label="Virtual size" value={formatBytes(m.vsize)} />
        <StatTile
          label="Total fees"
          value={
            m.total_fee != null
              ? `${(m.total_fee / 1e8).toFixed(8)} TXC`
              : "—"
          }
        />
        <StatTile
          label="Fastest fee"
          value={`${fees.fastestFee} sat/vB`}
          sub={`econ ${fees.economyFee} · min ${fees.minimumFee}`}
        />
      </div>

      <section className="space-y-3">
        <h2 className="label-eyebrow">Last ~2 hours · tx count</h2>
        <div className="border border-border bg-card p-4">
          <div className="flex items-end gap-1 h-32">
            {recent
              .slice()
              .reverse()
              .map((s, i) => (
                <div
                  key={`${s.added}-${i}`}
                  title={`${new Date(s.added * 1000).toLocaleTimeString()} — ${s.count} tx`}
                  className="flex-1 bg-primary/70 hover:bg-primary transition-colors"
                  style={{ height: `${(s.count / maxCount) * 100}%` }}
                />
              ))}
          </div>
          <div className="mt-2 text-xs text-muted-foreground font-mono flex justify-between">
            <span>~2h ago</span>
            <span>now</span>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="label-eyebrow">Last ~2 hours · min fee rate</h2>
        <FeeHistory stats={recent} />
      </section>

      <section className="space-y-3">
        <h2 className="label-eyebrow">Fee distribution · sat/vB</h2>
        <FeeHistogram histogram={m.fee_histogram} />
      </section>
    </div>
  );
}

function FeeHistogram({
  histogram,
}: {
  histogram: [number, number][];
}) {
  if (!histogram.length) {
    return (
      <div className="border border-border bg-card p-6 text-sm text-muted-foreground text-center">
        No fee histogram data available.
      </div>
    );
  }
  // fee_histogram is array of [feeRate, vsize] tuples, sorted by feeRate ascending
  const maxVsize = Math.max(1, ...histogram.map(([, v]) => v));
  return (
    <div className="border border-border bg-card p-4 space-y-3">
      <div className="flex items-end gap-0.5 h-32">
        {histogram.map(([rate, vsize], i) => (
          <div
            key={`${rate}-${i}`}
            title={`${rate}+ sat/vB — ${vsize.toLocaleString()} vbytes`}
            className="flex-1 bg-primary/60 hover:bg-primary transition-colors"
            style={{ height: `${(vsize / maxVsize) * 100}%` }}
          />
        ))}
      </div>
      <div className="text-xs text-muted-foreground font-mono flex justify-between">
        <span>low fee</span>
        <span>high fee</span>
      </div>
    </div>
  );
}

function FeeHistory({ stats }: { stats: { added: number; min_fee: number }[] }) {
  if (!stats.length) {
    return (
      <div className="border border-border bg-card p-6 text-sm text-muted-foreground text-center">
        No fee history available.
      </div>
    );
  }
  const data = stats.slice().reverse();
  const maxFee = Math.max(1, ...data.map((s) => s.min_fee));
  return (
    <div className="border border-border bg-card p-4">
      <div className="flex items-end gap-1 h-32">
        {data.map((s, i) => (
          <div
            key={`${s.added}-${i}`}
            title={`${new Date(s.added * 1000).toLocaleTimeString()} — ${s.min_fee} sat/vB`}
            className="flex-1 bg-primary/70 hover:bg-primary transition-colors"
            style={{ height: `${(s.min_fee / maxFee) * 100}%` }}
          />
        ))}
      </div>
      <div className="mt-2 text-xs text-muted-foreground font-mono flex justify-between">
        <span>~2h ago</span>
        <span>now</span>
      </div>
    </div>
  );
}