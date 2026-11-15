import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getLargeMovements, type LegacyMovement } from "@/lib/legacy.functions";
import { HashLink } from "@/components/HashLink";
import { TimeAgo } from "@/components/TimeAgo";

const movementQO = queryOptions({
  queryKey: ["legacy", "movement", 5000],
  queryFn: () => getLargeMovements({ data: { min: 5000, count: 50 } }),
  refetchInterval: 60_000,
});

export const Route = createFileRoute("/movement")({
  head: () => ({
    meta: [
      { title: "Coin Movements — TXC Explorer" },
      {
        name: "description",
        content:
          "Large TEXITcoin movements — transactions of 5,000 TXC or more, sorted newest first.",
      },
      { property: "og:title", content: "TEXITcoin Coin Movements" },
      {
        property: "og:description",
        content: "Whale-watch the TEXITcoin network. Transactions of 5,000 TXC or more.",
      },
    ],
  }),
  loader: ({ context: { queryClient } }) =>
    queryClient.ensureQueryData(movementQO),
  component: MovementPage,
});

function MovementPage() {
  const txs = useSuspenseQuery(movementQO).data;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <div className="space-y-2">
        <span className="label-eyebrow">Movement</span>
        <h1 className="text-3xl font-semibold tracking-tight">
          Large coin movements
        </h1>
        <p className="text-sm text-muted-foreground max-w-xl">
          Transactions where 5,000 TXC or more moved in a single transaction,
          from roughly the last 45 blocks. Newest first.
        </p>
      </div>

      <div className="border border-border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted-foreground bg-secondary/40">
            <tr>
              <th className="text-left px-4 py-2 font-normal">Block</th>
              <th className="text-left px-4 py-2 font-normal">Tx</th>
              <th className="text-right px-4 py-2 font-normal">Recipients</th>
              <th className="text-right px-4 py-2 font-normal">Amount</th>
              <th className="text-right px-4 py-2 font-normal">When</th>
            </tr>
          </thead>
          <tbody>
            {txs.map((t: LegacyMovement) => (
              <tr
                key={t.txid}
                className="border-t border-border hover:bg-secondary/30"
              >
                <td className="px-4 py-2 font-mono">
                  <Link
                    to="/block/$hash"
                    params={{ hash: t.blockhash }}
                    className="text-primary hover:underline"
                  >
                    #{t.blockindex.toLocaleString()}
                  </Link>
                </td>
                <td className="px-4 py-2 font-mono truncate max-w-[280px]">
                  <HashLink hash={t.txid} kind="tx" head={10} tail={8} />
                </td>
                <td className="px-4 py-2 text-right font-mono text-muted-foreground">
                  {t.recipients}
                </td>
                <td className="px-4 py-2 text-right font-mono">
                  {t.amount.toLocaleString(undefined, {
                    maximumFractionDigits: 4,
                  })}{" "}
                  <span className="text-muted-foreground">TXC</span>
                </td>
                <td className="px-4 py-2 text-right font-mono text-muted-foreground">
                  <TimeAgo unix={t.timestamp} />
                </td>
              </tr>
            ))}
            {txs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No transfers of 5,000 TXC or more in the most recent blocks.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}