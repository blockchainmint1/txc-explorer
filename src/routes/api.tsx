import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api")({
  head: () => ({
    meta: [
      { title: "API — TXC Explorer" },
      {
        name: "description",
        content:
          "Public REST API endpoints for TEXITcoin network data — blocks, transactions, mempool, fees, and difficulty.",
      },
      { property: "og:title", content: "TEXITcoin Explorer API" },
      {
        property: "og:description",
        content:
          "Public REST endpoints for TEXITcoin: blocks, transactions, mempool, fees.",
      },
    ],
  }),
  component: ApiPage,
});

type Group = {
  title: string;
  description: string;
  base?: string;
  endpoints: { method: "GET"; path: string; description: string; example?: string }[];
};

const BASE = "https://api.mempool.texitcoin.org";
// Legacy Iquidus-style endpoints are answered by this explorer itself (from
// the TXC node and the mempool indexer) — they do NOT live on the mempool API host.
const LEGACY_BASE = "https://explorer.texitcoin.org";

// Real on-chain values so every docs link opens a working example.
const EX_BLOCK = "8232ffe23efaa768d06468c9ee23443c6bb97d999c6ef854033af4dbe22b203d";
const EX_TX = "94c18508dee8aafa3666bab778f276e84ea9542945f91de68c39eeceb636f4e8";
const EX_ADDR = "TcL9W7pfcMsJ8D9NHotmFTjG5QRDVtmXtF";
function exampleUrl(path: string): string {
  const isAddr = /address|balance|\/qr\//i.test(path);
  return path
    .replace(/\{(hash|address)\}/g, isAddr ? EX_ADDR : EX_BLOCK)
    .replace(/\{txid\}/g, EX_TX)
    .replace(/\{start\}/g, "0")
    .replace(/\{length\}/g, "10")
    .replace(/\{height\}|\{index\}/g, "1000")
    .replace(/\{[^}]+\}/g, "1");
}

const groups: Group[] = [
  {
    title: "Blocks",
    description: "Read block data, by height or hash.",
    endpoints: [
      { method: "GET", path: "/api/v1/blocks/tip/height", description: "Current chain tip height." },
      { method: "GET", path: "/api/v1/blocks/tip/hash", description: "Current chain tip hash." },
      { method: "GET", path: "/api/v1/blocks", description: "Latest 10 confirmed blocks." },
      { method: "GET", path: "/api/v1/blocks/{startHeight}", description: "10 blocks starting at height." },
      { method: "GET", path: "/api/v1/block/{hash}", description: "Block details by hash." },
      { method: "GET", path: "/api/v1/block/{hash}/txids", description: "All txids in a block." },
      { method: "GET", path: "/api/v1/block-height/{height}", description: "Block hash for a given height." },
    ],
  },
  {
    title: "Transactions",
    description: "Inspect any confirmed or pending transaction.",
    endpoints: [
      { method: "GET", path: "/api/v1/tx/{txid}", description: "Decoded transaction with status." },
    ],
  },
  {
    title: "Addresses",
    description: "Balances and history for any TXC address.",
    endpoints: [
      { method: "GET", path: "/api/v1/address/{address}", description: "Balance and tx counts (chain + mempool)." },
      { method: "GET", path: "/api/v1/address/{address}/txs", description: "Recent transactions for an address." },
      { method: "GET", path: "/api/address/_richlist?limit=500", description: "Top holders (up to 500)." },
    ],
  },
  {
    title: "Legacy explorer endpoints",
    description:
      "Mirrors of the old explorer.texitcoin.org Iquidus API. Kept live so anything still pointing at the old host keeps working.",
    base: LEGACY_BASE,
    endpoints: [
      { method: "GET", path: "/api/getdifficulty", description: "Current network difficulty." },
      { method: "GET", path: "/api/getconnectioncount", description: "Peer count." },
      { method: "GET", path: "/api/getblockcount", description: "Current tip height." },
      { method: "GET", path: "/api/getblockhash?index={h}", description: "Block hash for a height." },
      { method: "GET", path: "/api/getblock?hash={h}", description: "Raw block by hash." },
      { method: "GET", path: "/api/getrawtransaction?txid={id}&decrypt=1", description: "Raw transaction." },
      { method: "GET", path: "/api/getmoneysupply", description: "Circulating supply (TXC)." },
      { method: "GET", path: "/api/getnetworkhashps", description: "Network hashrate (H/s)." },
      { method: "GET", path: "/api/getvotelist", description: "Current vote list." },
      { method: "GET", path: "/api/getmasternodecount", description: "Masternode count (0 for TXC)." },
      { method: "GET", path: "/ext/getmoneysupply", description: "Circulating supply." },
      { method: "GET", path: "/ext/getlasttxs/0/{min}/{count}", description: "Recent large movements ≥ min TXC." },
      { method: "GET", path: "/ext/getnetworkpeers", description: "Known peers." },
      { method: "GET", path: "/ext/getcurrentprice", description: "Current USD price." },
      { method: "GET", path: "/ext/getaddress/{hash}", description: "Address info from the legacy index." },
      { method: "GET", path: "/ext/getaddresstxs/{hash}/{start}/{length}", description: "Recent txs for an address." },
      { method: "GET", path: "/ext/getbalance/{hash}", description: "Balance for an address." },
      { method: "GET", path: "/ext/gettx/{txid}", description: "Transaction info from the legacy index." },
      { method: "GET", path: "/ext/getdistribution", description: "Wealth distribution stats." },
      { method: "GET", path: "/ext/getbasicstats", description: "Basic stats bundle." },
      { method: "GET", path: "/ext/getsummary", description: "Full summary bundle." },
      { method: "GET", path: "/qr/{hash}", description: "SVG QR code for an address." },
    ],
  },
  {
    title: "Mempool & fees",
    description: "What's pending right now and what to pay.",
    endpoints: [
      { method: "GET", path: "/api/v1/mempool", description: "Pending tx count, vsize, total fee." },
      { method: "GET", path: "/api/v1/fees/recommended", description: "Suggested sat/vB rates." },
      { method: "GET", path: "/api/v1/statistics/2h", description: "Mempool history, last 2 hours." },
    ],
  },
  {
    title: "Mining",
    description: "Difficulty and rewards.",
    endpoints: [
      { method: "GET", path: "/api/v1/difficulty-adjustment", description: "Next retarget projection." },
      { method: "GET", path: "/api/v1/mining/hashrate/3d", description: "3-day hashrate & difficulty series." },
      { method: "GET", path: "/api/v1/mining/reward-stats/{n}", description: "Reward stats over last N blocks." },
    ],
  },
];

function ApiPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-8">
      <div className="space-y-2">
        <span className="label-eyebrow">Developers</span>
        <h1 className="text-3xl font-semibold tracking-tight">Public API</h1>
        <p className="text-sm text-muted-foreground max-w-2xl">
          The TEXITcoin mempool node speaks an Esplora / mempool.space-compatible
          REST API. Everything is open, no key required, CORS is wide open.
        </p>
      </div>

      <div className="border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="label-eyebrow">Base URL</div>
          <code className="font-mono text-sm text-primary">{BASE}</code>
        </div>
        <a
          href="https://texitcoin.org/build"
          target="_blank"
          rel="noreferrer"
          className="text-xs text-muted-foreground hover:text-foreground underline"
        >
          More on texitcoin.org/build →
        </a>
      </div>

      {groups.map((g) => (
        <section key={g.title} className="space-y-3">
          <div>
            <h2 className="label-eyebrow">{g.title}</h2>
            <p className="text-xs text-muted-foreground">{g.description}</p>
            <p className="text-[10px] tracking-widest text-muted-foreground/60 font-mono uppercase mt-1">
              base · {g.base ?? BASE}
            </p>
          </div>
          <div className="border border-border bg-card divide-y divide-border">
            {g.endpoints.map((e) => (
              <div
                key={e.path}
                className="px-4 py-3 flex flex-wrap items-center gap-3"
              >
                <span className="text-[10px] tracking-widest text-primary font-mono">
                  {e.method}
                </span>
                <a
                  href={`${g.base ?? BASE}${exampleUrl(e.path)}`}
                  className="font-mono text-sm hover:text-primary"
                  target="_blank"
                  rel="noreferrer"
                >
                  {e.path}
                </a>
                <span className="text-xs text-muted-foreground ml-auto">
                  {e.description}
                </span>
              </div>
            ))}
          </div>
        </section>
      ))}

      <section className="space-y-2">
        <h2 className="label-eyebrow">Notes</h2>
        <ul className="text-xs text-muted-foreground list-disc pl-5 space-y-1">
          <li>
            Hashrate series may take a few days to fill in on a freshly-started
            mempool node.
          </li>
          <li>
            The same endpoints are also served on this domain (
            <span className="font-mono">explorer.texitcoin.org</span>) so you
            can point at either host.
          </li>
          <li>
            Be a good citizen: cache responses where you can. Polling intervals
            of 10–30 seconds are plenty.
          </li>
        </ul>
      </section>
    </div>
  );
}