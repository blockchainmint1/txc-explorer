// In the browser we hit the same-origin proxy at /api/v1/* (see
// src/routes/api.$.ts) — the upstream mempool node emits duplicate CORS
// headers on several endpoints which the browser rejects. On the server we
// call the upstream directly.
const BASE =
  typeof window === "undefined" ? "https://api.mempool.texitcoin.org" : "";

export class NotFoundError extends Error {}

async function fetchOk(path: string): Promise<Response> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { accept: "application/json, text/plain" },
    redirect: "manual",
  });
  const redirected = res.type === "opaqueredirect" || (res.status >= 300 && res.status < 400);
  if (redirected || res.status === 404 || res.status === 400) throw new NotFoundError(`${res.status} — ${path}`);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} — ${path}`);
  return res;
}

// JSON endpoints: refuse anything that isn't JSON (e.g. a redirect to an HTML page).
async function get<T>(path: string): Promise<T> {
  const res = await fetchOk(path);
  const ct = res.headers.get("content-type") ?? "";
  if (!ct.includes("json")) throw new Error(`Unexpected response for ${path}`);
  return res.json() as Promise<T>;
}

async function getText(path: string): Promise<string> {
  return (await fetchOk(path)).text();
}

const seg = (s: string) => encodeURIComponent(s);

export interface Block {
  id: string;
  height: number;
  version: number;
  timestamp: number;
  tx_count: number;
  size: number;
  weight: number;
  merkle_root: string;
  previousblockhash: string;
  mediantime: number;
  nonce: number;
  bits: number;
  difficulty: number;
  extras?: {
    pool?: { id: number; name: string; slug: string };
    reward?: number;
    totalFees?: number;
    avgFee?: number;
    medianFee?: number;
  };
}

export interface TxVin {
  txid: string;
  vout: number;
  prevout: TxVout | null;
  scriptsig: string;
  scriptsig_asm: string;
  is_coinbase: boolean;
  sequence: number;
}

export interface TxVout {
  scriptpubkey: string;
  scriptpubkey_asm: string;
  scriptpubkey_type: string;
  scriptpubkey_address?: string;
  value: number;
}

export interface Tx {
  txid: string;
  version: number;
  locktime: number;
  vin: TxVin[];
  vout: TxVout[];
  size: number;
  weight: number;
  fee: number;
  status: {
    confirmed: boolean;
    block_height?: number;
    block_hash?: string;
    block_time?: number;
  };
}

export interface AddressInfo {
  address: string;
  chain_stats: {
    funded_txo_count: number;
    funded_txo_sum: number;
    spent_txo_count: number;
    spent_txo_sum: number;
    tx_count: number;
  };
  mempool_stats: {
    funded_txo_count: number;
    funded_txo_sum: number;
    spent_txo_count: number;
    spent_txo_sum: number;
    tx_count: number;
  };
}

export interface RecommendedFees {
  fastestFee: number;
  halfHourFee: number;
  hourFee: number;
  economyFee: number;
  minimumFee: number;
}

export interface DifficultyAdjustment {
  progressPercent: number;
  difficultyChange: number;
  estimatedRetargetDate: number;
  remainingBlocks: number;
  remainingTime: number;
  previousRetarget: number;
  nextRetargetHeight: number;
  timeAvg: number;
  adjustedTimeAvg: number;
}

export interface HashrateResponse {
  hashrates: { timestamp: number; avgHashrate: number }[];
  difficulty: { timestamp: number; difficulty: number; height: number }[];
  currentHashrate: number;
  currentDifficulty: number;
}

export const api = {
  tipHeight: async () => Number(await getText(`/api/v1/blocks/tip/height`)),
  blocks: (startHeight?: number) =>
    get<Block[]>(startHeight != null ? `/api/v1/blocks/${startHeight}` : `/api/v1/blocks`),
  block: (hash: string) => get<Block>(`/api/v1/block/${seg(hash)}`),
  blockTxids: (hash: string) => get<string[]>(`/api/v1/block/${seg(hash)}/txids`),
  blockHashByHeight: async (height: number) =>
    (await getText(`/api/v1/block-height/${height}`)).trim(),
  tx: (txid: string) => get<Tx>(`/api/v1/tx/${seg(txid)}`),
  address: (address: string) => get<AddressInfo>(`/api/v1/address/${seg(address)}`),
  addressTxs: (address: string) => get<Tx[]>(`/api/v1/address/${seg(address)}/txs`),
  fees: () => get<RecommendedFees>(`/api/v1/fees/recommended`),
  hashrate3d: () => get<HashrateResponse>(`/api/v1/mining/hashrate/3d`),
  difficultyAdjustment: () =>
    get<DifficultyAdjustment>(`/api/v1/difficulty-adjustment`),
  mempool: () => get<MempoolInfo>(`/api/v1/mempool`),
  mempoolStats2h: () => get<MempoolStatPoint[]>(`/api/v1/statistics/2h`),
  rewardStats: (n = 100) =>
    get<RewardStats>(`/api/v1/mining/reward-stats/${n}`),
  // Omni-Layer token endpoints (indexed by the mempool backend's token scanner)
  tokens: () => get<TokenListResponse>(`/api/v1/address/_tokens`),
  token: (id: number, limit = 100) =>
    get<TokenDetailResponse>(`/api/v1/address/_token/${id}?limit=${limit}`),
  addressTokens: (address: string) =>
    get<AddressTokensResponse>(`/api/v1/address/${seg(address)}/tokens`),
  addressTokenTxs: (address: string) =>
    get<AddressTokenTxsResponse>(`/api/v1/address/${seg(address)}/token-txs`),
  omniStatus: () => get<OmniStatus>(`/api/v1/address/_omni/status`),
};

export interface OmniStatus {
  omni_height: number;
  indexed_tip: number;
  synced: boolean;
}

export interface TokenProperty {
  id: number;
  ecosystem: number;
  divisible: boolean;
  managed: boolean;
  name: string;
  category: string;
  subcategory: string;
  url: string;
  data: string;
  issuer: string;
  create_txid: string;
  height: number;
  holders: number;
}

export interface TokenListResponse extends OmniStatus {
  properties: TokenProperty[];
}

export interface TokenDetailResponse extends OmniStatus {
  property: TokenProperty;
  holders: number;
  top: { address: string; balance_raw: string; balance: string }[];
}

export interface AddressTokenBalance {
  property_id: number;
  name: string;
  divisible: boolean;
  ecosystem: number;
  balance_raw: string;
  balance: string;
}

export interface AddressTokensResponse extends OmniStatus {
  address: string;
  tokens: AddressTokenBalance[];
}

export interface AddressTokenTx {
  txid: string;
  height: number;
  type: number;
  sender: string;
  reference: string | null;
  valid: number;
  reason: string | null;
  detail: { property_id?: number; amount?: string; to?: string } | null;
}

export interface AddressTokenTxsResponse extends OmniStatus {
  address: string;
  txs: AddressTokenTx[];
}

export interface MempoolInfo {
  count: number;
  vsize: number;
  total_fee: number | null;
  fee_histogram: [number, number][];
}

export interface MempoolStatPoint {
  added: number;
  count: number;
  vbytes_per_second: number;
  mempool_byte_weight: number;
  total_fee: number;
  min_fee: number;
  vsizes: number[];
}

export interface RewardStats {
  startBlock: number;
  endBlock: number;
  totalReward: string;
  totalFee: string;
  totalTx: string;
}

// Legacy explorer data moved to src/lib/legacy.functions.ts as server functions
// (bypasses CORS and works under SSR without a relative URL).

// ----- formatters -----

export function formatSats(sats: number): string {
  const txc = sats / 1e8;
  return `${txc.toLocaleString(undefined, { maximumFractionDigits: 8 })} TXC`;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(2)} kB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export function formatHashrate(hps: number): string {
  const units = ["H/s", "kH/s", "MH/s", "GH/s", "TH/s", "PH/s", "EH/s"];
  let i = 0;
  let v = hps;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i++;
  }
  return `${v.toFixed(2)} ${units[i]}`;
}

export function formatDifficulty(d: number): string {
  if (d >= 1e12) return `${(d / 1e12).toFixed(2)} T`;
  if (d >= 1e9) return `${(d / 1e9).toFixed(2)} G`;
  if (d >= 1e6) return `${(d / 1e6).toFixed(2)} M`;
  if (d >= 1e3) return `${(d / 1e3).toFixed(2)} k`;
  return d.toFixed(2);
}

export function timeAgo(unixSeconds: number): string {
  const diff = Math.max(0, Math.floor(Date.now() / 1000) - unixSeconds);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) {
    const h = Math.floor(diff / 3600);
    const m = Math.floor((diff % 3600) / 60);
    return `${h}h ${m}m ago`;
  }
  return `${Math.floor(diff / 86400)}d ago`;
}

export function shortHash(h: string, head = 8, tail = 8): string {
  if (h.length <= head + tail + 1) return h;
  return `${h.slice(0, head)}…${h.slice(-tail)}`;
}