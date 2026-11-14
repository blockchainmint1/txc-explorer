import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { api, formatHashrate } from "@/lib/txc-api";
import {
  getNetworkPeers,
  getConnectionCount,
  getNetworkHashps,
  type LegacyPeer,
} from "@/lib/legacy.functions";
import { StatTile } from "@/components/StatTile";

const peersQO = queryOptions({
  queryKey: ["legacy", "peers"],
  queryFn: () => getNetworkPeers(),
  refetchInterval: 60_000,
});
const connQO = queryOptions({
  queryKey: ["legacy", "conn"],
  queryFn: () => getConnectionCount(),
  refetchInterval: 30_000,
});
const hashpsQO = queryOptions({
  queryKey: ["legacy", "hashps"],
  queryFn: () => getNetworkHashps(),
  refetchInterval: 60_000,
});
const diffQO = queryOptions({
  queryKey: ["difficulty-adjustment"],
  queryFn: () => api.difficultyAdjustment(),
  refetchInterval: 60_000,
});

export const Route = createFileRoute("/network")({
  head: () => ({
    meta: [
      { title: "Network Peers — TXC Explorer" },
      {
        name: "description",
        content:
          "TEXITcoin network peers, connection counts, hashrate, and addnode entries for your wallet.",
      },
      { property: "og:title", content: "TEXITcoin Network Peers" },
      {
        property: "og:description",
        content:
          "Live peer list, geography, and addnode lines for the TEXITcoin network.",
      },
    ],
  }),
  loader: ({ context: { queryClient } }) => {
    void queryClient.ensureQueryData(peersQO).catch(() => {});
    void queryClient.ensureQueryData(connQO).catch(() => {});
    void queryClient.ensureQueryData(hashpsQO).catch(() => {});
  },
  component: NetworkPage,
});

function NetworkPage() {
  const peers = useSuspenseQuery(peersQO).data;
  const conn = useSuspenseQuery(connQO).data;
  const hashps = useSuspenseQuery(hashpsQO).data;
  const diff = useQuery(diffQO).data;

  const countries = countryBreakdown(peers);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      <div className="space-y-2">
        <span className="label-eyebrow">Network</span>
        <h1 className="text-3xl font-semibold tracking-tight">Peers & nodes</h1>
        <p className="text-sm text-muted-foreground max-w-xl">
          TEXITcoin network peers that have connected to the explorer node in the
          last 24 hours. Use the addnode lines below to bootstrap your wallet.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatTile label="Connected peers" value={conn == null ? "—" : String(conn)} />
        <StatTile label="Network hashrate" value={hashps == null ? "—" : formatHashrate(hashps)} />
        <StatTile
          label="Avg block time"
          value={diff ? `${(diff.timeAvg / 1000 / 60).toFixed(2)} min` : "—"}
        />
        <StatTile
          label="Next retarget"
          value={diff ? `#${diff.nextRetargetHeight.toLocaleString()}` : "—"}
        />
      </div>

      {countries.length > 0 && (
        <section className="space-y-3">
          <h2 className="label-eyebrow">Geographic distribution</h2>
          <div className="border border-border bg-card p-4 space-y-2">
            {countries.map((c) => (
              <div key={c.code} className="grid grid-cols-12 items-center gap-3 text-sm">
                <div className="col-span-4 sm:col-span-3 flex items-center gap-2">
                  <span>{c.code ? flagEmoji(c.code) : "🌐"}</span>
                  <span className="truncate">{c.name || "Unknown"}</span>
                </div>
                <div className="col-span-6 sm:col-span-8">
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${c.pct}%` }}
                    />
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1 text-right font-mono text-xs text-muted-foreground">
                  {c.count}
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Based on the peers connected to our explorer node in the last 24 hours.
          </p>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="label-eyebrow">Peers ({peers.length})</h2>
        <div className="border border-border bg-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground bg-secondary/40">
              <tr>
                <th className="text-left px-4 py-2 font-normal">Address</th>
                <th className="text-left px-4 py-2 font-normal">Protocol</th>
                <th className="text-left px-4 py-2 font-normal">Sub-version</th>
                <th className="text-left px-4 py-2 font-normal">Country</th>
              </tr>
            </thead>
            <tbody>
              {peers.map((p: LegacyPeer) => (
                <tr
                  key={`${p.address}:${p.port}`}
                  className="border-t border-border hover:bg-secondary/30"
                >
                  <td className="px-4 py-2 font-mono">{p.address}</td>
                  <td className="px-4 py-2 font-mono text-muted-foreground">
                    {p.protocol}
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-muted-foreground">
                    {p.version}
                  </td>
                  <td className="px-4 py-2 text-muted-foreground">
                    {p.country_code ? `${flagEmoji(p.country_code)} ` : ""}
                    {p.country || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="label-eyebrow">addnode lines</h2>
        <p className="text-xs text-muted-foreground">
          Paste these into your <span className="font-mono">texitcoin.conf</span>{" "}
          and restart your wallet to bootstrap connections.
        </p>
        <pre className="border border-border bg-card p-4 text-xs font-mono overflow-x-auto">
          {peers.map((p: LegacyPeer) => `addnode=${p.address}`).join("\n")}
        </pre>
      </section>
    </div>
  );
}

function flagEmoji(cc: string): string {
  if (!cc || cc.length !== 2) return "";
  return String.fromCodePoint(
    ...cc.toUpperCase().split("").map((c) => 0x1f1e6 - 65 + c.charCodeAt(0)),
  );
}

function countryBreakdown(peers: LegacyPeer[]) {
  const counts = new Map<string, { code: string; name: string; count: number }>();
  for (const p of peers) {
    const code = (p.country_code || "").toUpperCase();
    const key = code || "__";
    const cur = counts.get(key) ?? { code, name: p.country || "", count: 0 };
    cur.count += 1;
    if (!cur.name && p.country) cur.name = p.country;
    counts.set(key, cur);
  }
  const total = peers.length || 1;
  return [...counts.values()]
    .sort((a, b) => b.count - a.count)
    .map((c) => ({ ...c, pct: (c.count / total) * 100 }));
}