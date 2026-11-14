import { notFound, createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { api, formatBytes, formatSats, shortHash } from "@/lib/txc-api";
import { NotFoundError } from "@/lib/txc-api";
import { HashLink } from "@/components/HashLink";
import { TimeAgo } from "@/components/TimeAgo";

const blockQO = (hash: string) =>
  queryOptions({ queryKey: ["block", hash], queryFn: () => api.block(hash) });
const txidsQO = (hash: string) =>
  queryOptions({
    queryKey: ["block-txids", hash],
    queryFn: () => api.blockTxids(hash),
  });
const tipQO = queryOptions({
  queryKey: ["blocks", "tip-height"],
  queryFn: () => api.tipHeight(),
  refetchInterval: 30_000,
});

export const Route = createFileRoute("/block/$hash")({
  head: ({ params }) => ({
    meta: [
      { title: `Block ${shortHash(params.hash)} — TXC Explorer` },
      {
        name: "description",
        content: `TEXITcoin block ${params.hash} — full block details, transactions, and metadata.`,
      },
    ],
  }),
  loader: async ({ params, context: { queryClient } }) => {
    void queryClient.prefetchQuery(txidsQO(params.hash));
    try {
      await queryClient.ensureQueryData(blockQO(params.hash));
    } catch (e) {
      if (e instanceof NotFoundError) throw notFound();
      throw e;
    }
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-3">
      <h1 className="text-2xl font-semibold">Block not found</h1>
      <p className="text-sm text-muted-foreground">
        Nothing on the TEXITcoin chain matches that ID. Double-check it and try the search bar.
      </p>
    </div>
  ),
  component: BlockPage,
});

function BlockPage() {
  const { hash } = Route.useParams();
  const block = useSuspenseQuery(blockQO(hash)).data;
  const txids = useQuery(txidsQO(hash)).data;
  const tip = useQuery(tipQO).data ?? block.height;
  const confirmations = Math.max(0, tip - block.height + 1);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      <div className="space-y-2">
        <span className="label-eyebrow">Block</span>
        <h1 className="text-3xl font-semibold font-mono">
          <span className="text-primary">#{block.height.toLocaleString()}</span>
        </h1>
        <p className="font-mono text-xs text-muted-foreground break-all">
          {block.id}
        </p>
      </div>

      {block.extras?.pool && (
        <div className="border border-primary/40 bg-primary/5 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="label-eyebrow">Mined by</span>
            <div className="text-lg font-semibold mt-0.5">
              {block.extras.pool.name}
            </div>
          </div>
          {block.extras.reward != null && (
            <div className="text-right">
              <span className="label-eyebrow">Reward</span>
              <div className="font-mono text-lg">
                {formatSats(block.extras.reward)}
              </div>
              {block.extras.totalFees != null && (
                <div className="text-xs text-muted-foreground font-mono">
                  fees {formatSats(block.extras.totalFees)}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <Field label="Confirmations">
          <span className={confirmations >= 6 ? "text-emerald-400" : "text-primary"}>
            {confirmations.toLocaleString()}
          </span>
        </Field>
        <Field label="Timestamp">
          {new Date(block.timestamp * 1000).toUTCString()}
          <div className="text-xs text-muted-foreground">
            <TimeAgo unix={block.timestamp} />
          </div>
        </Field>
        <Field label="Transactions">{block.tx_count}</Field>
        <Field label="Size">{formatBytes(block.size)}</Field>
        <Field label="Weight">{block.weight.toLocaleString()} WU</Field>
        <Field label="Difficulty">{block.difficulty.toLocaleString()}</Field>
        {block.extras?.avgFee != null && (
          <Field label="Avg fee">{block.extras.avgFee} sat/vB</Field>
        )}
        {block.extras?.medianFee != null && (
          <Field label="Median fee">{block.extras.medianFee} sat/vB</Field>
        )}
        <Field label="Nonce">{block.nonce}</Field>
        <Field label="Version">{block.version}</Field>
        <Field label="Bits">{block.bits}</Field>
        <Field label="Median time">
          {new Date(block.mediantime * 1000).toUTCString()}
        </Field>
        <Field label="Merkle root" wide>
          <span className="font-mono break-all">{block.merkle_root}</span>
        </Field>
        <Field label="Previous block" wide>
          <HashLink hash={block.previousblockhash} kind="block" full />
        </Field>
      </div>

      <div className="flex flex-wrap gap-3 text-sm">
        <Link
          to="/block/$hash"
          params={{ hash: block.previousblockhash }}
          className="border border-border bg-card px-3 py-2 hover:border-primary font-mono"
        >
          ← Prev block
        </Link>
        {block.height < tip && (
          <NextBlockLink height={block.height + 1} />
        )}
      </div>

      <section className="space-y-3">
        <h2 className="label-eyebrow">
          Transactions {txids ? `(${txids.length})` : ""}
        </h2>
        <div className="border border-border bg-card divide-y divide-border">
          {!txids && (
            <div className="px-4 py-6 text-sm text-muted-foreground">
              Loading transactions…
            </div>
          )}
          {txids?.slice(0, 50).map((txid) => (
            <div key={txid} className="px-4 py-2.5">
              <HashLink hash={txid} kind="tx" head={16} tail={16} />
            </div>
          ))}
          {txids && txids.length > 50 && (
            <div className="px-4 py-3 text-xs text-muted-foreground">
              Showing first 50 of {txids.length}.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function NextBlockLink({ height }: { height: number }) {
  const { data } = useQuery({
    queryKey: ["block-hash-by-height", height],
    queryFn: () => api.blockHashByHeight(height),
  });
  if (!data) return null;
  return (
    <Link
      to="/block/$hash"
      params={{ hash: data }}
      className="border border-border bg-card px-3 py-2 hover:border-primary font-mono"
    >
      Next block →
    </Link>
  );
}

function Field({
  label,
  children,
  wide,
}: {
  label: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className={`border border-border bg-card p-4 flex flex-col gap-1 ${wide ? "sm:col-span-2 lg:col-span-3" : ""}`}
    >
      <span className="label-eyebrow">{label}</span>
      <div className="font-mono text-sm">{children}</div>
    </div>
  );
}