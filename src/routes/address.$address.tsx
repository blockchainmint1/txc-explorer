import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { QRCodeSVG } from "qrcode.react";
import {
  api,
  formatSats,
  shortHash,
  timeAgo,
  type AddressTokensResponse,
  type AddressTokenTxsResponse,
} from "@/lib/txc-api";
import { HashLink } from "@/components/HashLink";
import { Copy, Check } from "lucide-react";
import { useState } from "react";
import { labelFor, CATEGORY_META } from "@/lib/address-labels";

const addrQO = (address: string) =>
  queryOptions({
    queryKey: ["address", address],
    queryFn: () => api.address(address),
    retry: false,
  });
const addrTxsQO = (address: string) =>
  queryOptions({
    queryKey: ["address-txs", address],
    queryFn: () => api.addressTxs(address),
    retry: false,
  });
const addrTokensQO = (address: string) =>
  queryOptions({
    queryKey: ["address-tokens", address],
    queryFn: () => api.addressTokens(address),
    retry: false,
  });
const addrTokenTxsQO = (address: string) =>
  queryOptions({
    queryKey: ["address-token-txs", address],
    queryFn: () => api.addressTokenTxs(address),
    retry: false,
  });

export const Route = createFileRoute("/address/$address")({
  head: ({ params }) => ({
    meta: [
      { title: `Address ${shortHash(params.address, 6, 6)} — TXC Explorer` },
      {
        name: "description",
        content: `TEXITcoin address ${params.address} — balance, transaction count, and recent history.`,
      },
    ],
  }),
  component: AddressPage,
});

function AddressPage() {
  const { address } = Route.useParams();
  const infoQ = useQuery(addrQO(address));
  const txsQ = useQuery(addrTxsQO(address));
  const tokensQ = useQuery(addrTokensQO(address));
  const tokenTxsQ = useQuery(addrTokenTxsQO(address));
  const info = infoQ.data;
  const txs = txsQ.data;

  if (infoQ.error) {
    const msg = String((infoQ.error as Error).message ?? "");
    const notSupported = msg.includes("405");
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 space-y-4">
        <span className="label-eyebrow">Address</span>
        <h1 className="font-mono text-lg break-all text-primary">{address}</h1>
        <div className="border border-border bg-card p-6 space-y-2">
          <p className="text-sm">
            {notSupported
              ? "Address lookups aren't available on this node yet."
              : "Couldn't load this address."}
          </p>
          <p className="text-xs text-muted-foreground">
            The TXC mempool backend currently runs against bitcoind without an
            address index. Try searching by block height, block hash, or txid
            instead.
          </p>
          <p className="text-xs text-muted-foreground font-mono">{msg}</p>
        </div>
      </div>
    );
  }

  if (!info) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted-foreground">
        Loading address…
      </div>
    );
  }

  const confirmedBalance =
    info.chain_stats.funded_txo_sum - info.chain_stats.spent_txo_sum;
  const mempoolBalance =
    info.mempool_stats.funded_txo_sum - info.mempool_stats.spent_txo_sum;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      <div className="space-y-2">
        <span className="label-eyebrow">Address</span>
        <h1 className="font-mono text-lg sm:text-xl break-all text-primary">
          {address}
        </h1>
        <AddressCopy address={address} />
        <LabelBanner address={address} />
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="sm:col-span-2 lg:col-span-1 border border-border bg-card p-4 flex items-center justify-center">
          <QRCodeSVG value={address} size={128} bgColor="transparent" fgColor="currentColor" />
        </div>
        <Field label="Balance">{formatSats(confirmedBalance)}</Field>
        <Field label="Unconfirmed">{formatSats(mempoolBalance)}</Field>
        <Field label="Total received">
          {formatSats(info.chain_stats.funded_txo_sum)}
        </Field>
        <Field label="Total sent">
          {formatSats(info.chain_stats.spent_txo_sum)}
        </Field>
        <Field label="Tx count">{info.chain_stats.tx_count}</Field>
        <Field label="Funded outputs">{info.chain_stats.funded_txo_count}</Field>
        <Field label="Spent outputs">{info.chain_stats.spent_txo_count}</Field>
        <Field label="Mempool txs">{info.mempool_stats.tx_count}</Field>
      </div>

      <TokenBalancesSection tokensQ={tokensQ} />
      <TokenTxsSection tokenTxsQ={tokenTxsQ} />

      <section className="space-y-3">
        <h2 className="label-eyebrow">Recent transactions</h2>
        <div className="border border-border bg-card divide-y divide-border">
          {!txs && (
            <div className="px-4 py-6 text-sm text-muted-foreground">
              Loading…
            </div>
          )}
          {txs?.length === 0 && (
            <div className="px-4 py-6 text-sm text-muted-foreground">
              No transactions.
            </div>
          )}
          {txs?.map((tx) => (
            <div
              key={tx.txid}
              className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
            >
              <HashLink hash={tx.txid} kind="tx" head={14} tail={10} />
              <div className="flex gap-4 text-xs text-muted-foreground font-mono">
                <span>
                  {tx.status.confirmed
                    ? `#${tx.status.block_height?.toLocaleString()}`
                    : "unconfirmed"}
                </span>
                {tx.status.block_time && (
                  <span>{timeAgo(tx.status.block_time)}</span>
                )}
                <span>fee {formatSats(tx.fee)}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

type TokensQ = UseQueryResult<AddressTokensResponse>;
type TokenTxsQ = UseQueryResult<AddressTokenTxsResponse>;

function SyncNote({ synced, omniHeight }: { synced: boolean; omniHeight: number }) {
  if (synced) return null;
  return (
    <p className="text-xs text-muted-foreground">
      Token scanner is still catching up (at block #{omniHeight.toLocaleString()}) —
      balances may be incomplete.
    </p>
  );
}

function TokenBalancesSection({ tokensQ }: { tokensQ: TokensQ }) {
  const data = tokensQ.data;
  if (tokensQ.error) return null;
  if (!data) {
    return (
      <section className="space-y-3">
        <h2 className="label-eyebrow">Token balances</h2>
        <div className="border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
          Loading…
        </div>
      </section>
    );
  }
  if (data.tokens.length === 0) {
    return (
      <section className="space-y-3">
        <h2 className="label-eyebrow">Token balances</h2>
        <div className="border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
          No Omni-Layer tokens held by this address.
        </div>
        <SyncNote synced={data.synced} omniHeight={data.omni_height} />
      </section>
    );
  }
  return (
    <section className="space-y-3">
      <h2 className="label-eyebrow">Token balances</h2>
      <div className="border border-border bg-card divide-y divide-border">
        {data.tokens.map((t) => (
          <div
            key={t.property_id}
            className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
          >
            <div className="flex items-center gap-3">
              <Link
                to="/token/$id"
                params={{ id: String(t.property_id) }}
                className="font-medium text-primary hover:underline"
              >
                {t.name || `Token #${t.property_id}`}
              </Link>
              <span className="text-xs text-muted-foreground font-mono">
                #{t.property_id}
              </span>
            </div>
            <span className="font-mono">{t.balance}</span>
          </div>
        ))}
      </div>
      <SyncNote synced={data.synced} omniHeight={data.omni_height} />
    </section>
  );
}

function TokenTxsSection({ tokenTxsQ }: { tokenTxsQ: TokenTxsQ }) {
  const data = tokenTxsQ.data;
  if (tokenTxsQ.error || !data || data.txs.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="label-eyebrow">Token transactions</h2>
      <div className="border border-border bg-card divide-y divide-border">
        {data.txs.map((tx) => (
          <div
            key={tx.txid}
            className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
          >
            <div className="flex items-center gap-3">
              <HashLink hash={tx.txid} kind="tx" head={14} tail={10} />
              {tx.valid ? (
                <span className="text-[10px] tracking-wider uppercase font-mono px-1.5 py-0.5 bg-primary/15 text-primary rounded">
                  valid
                </span>
              ) : (
                <span
                  className="text-[10px] tracking-wider uppercase font-mono px-1.5 py-0.5 bg-destructive/15 text-destructive rounded"
                  title={tx.reason ?? undefined}
                >
                  invalid
                </span>
              )}
            </div>
            <div className="flex gap-4 text-xs text-muted-foreground font-mono">
              {tx.detail?.property_id != null && (
                <span>token #{tx.detail.property_id}</span>
              )}
              <span>#{tx.height.toLocaleString()}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border border-border bg-card p-4 flex flex-col gap-1">
      <span className="label-eyebrow">{label}</span>
      <div className="font-mono text-sm">{children}</div>
    </div>
  );
}

function AddressCopy({ address }: { address: string }) {
  return <AddressCopyImpl address={address} />;
}

function LabelBanner({ address }: { address: string }) {
  const label = labelFor(address);
  if (!label) return null;
  return (
    <div className="mt-3 border border-primary/40 bg-primary/5 p-3 rounded-md flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="text-[10px] tracking-wider uppercase font-mono px-1.5 py-0.5 bg-primary/15 text-primary rounded">
        {CATEGORY_META[label.category].label}
      </span>
      <span className="text-sm font-medium text-foreground">{label.name}</span>
      {label.verified && (
        <span className="text-[10px] tracking-wider uppercase font-mono text-primary">
          verified
        </span>
      )}
      <p className="text-xs text-muted-foreground w-full">
        {label.description}
        {label.url && (
          <>
            {" "}
            <a
              href={label.url}
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline"
            >
              link ↗
            </a>
          </>
        )}
      </p>
    </div>
  );
}

function AddressCopyImpl({ address }: { address: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };
  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
      {copied ? "Copied" : "Copy address"}
    </button>
  );
}