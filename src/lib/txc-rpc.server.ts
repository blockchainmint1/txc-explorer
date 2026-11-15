// Server-only helper for TEXITcoin JSON-RPC calls to txcd/txitcoind.
// Import ONLY from inside a server-function `.handler()` body or a server
// route handler body via dynamic import — never at module scope of a route
// file or a `*.functions.ts` module.

type RpcSuccess<T> = { result: T; error: null; id: string | number };
type RpcFailure = { result: null; error: { code: number; message: string }; id: string | number };

function baseUrl(): string {
  const raw = process.env.TXC_RPC_ADDRESS ?? "";
  if (!raw) throw new Error("TXC_RPC_ADDRESS not configured");
  return /^https?:\/\//i.test(raw) ? raw.replace(/\/+$/, "") : `http://${raw.replace(/\/+$/, "")}`;
}

function authHeader(): string {
  const user = process.env.TXC_RPC_USER ?? "";
  const pass = process.env.TXC_RPC_PASSWORD ?? "";
  return "Basic " + btoa(`${user}:${pass}`);
}

export async function rpc<T = unknown>(
  method: string,
  params: unknown[] = [],
): Promise<T> {
  const res = await fetch(baseUrl(), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: authHeader(),
    },
    body: JSON.stringify({ jsonrpc: "1.0", id: method, method, params }),
    signal: AbortSignal.timeout(8000),
  });
  const text = await res.text();
  let body: RpcSuccess<T> | RpcFailure;
  try {
    body = JSON.parse(text) as RpcSuccess<T> | RpcFailure;
  } catch {
    throw new Error(`rpc ${method} non-JSON response (${res.status}): ${text.slice(0, 200)}`);
  }
  if (body.error) {
    throw new Error(`rpc ${method} failed: ${body.error.message}`);
  }
  return body.result as T;
}

// Convenience wrappers for the calls used by the legacy mirror.
export const rpcCalls = {
  getblockcount: () => rpc<number>("getblockcount"),
  getdifficulty: () => rpc<number>("getdifficulty"),
  getconnectioncount: () => rpc<number>("getconnectioncount"),
  getnetworkhashps: (blocks?: number, height?: number) =>
    rpc<number>("getnetworkhashps", [blocks ?? 120, height ?? -1]),
  getblockhash: (height: number) => rpc<string>("getblockhash", [height]),
  getblock: (hash: string, verbosity: 0 | 1 | 2 = 1) =>
    rpc<unknown>("getblock", [hash, verbosity]),
  getrawtransaction: (txid: string, verbose = true) =>
    rpc<unknown>("getrawtransaction", [txid, verbose]),
  getpeerinfo: () => rpc<RpcPeer[]>("getpeerinfo"),
  gettxoutsetinfo: () => rpc<RpcTxOutSet>("gettxoutsetinfo"),
  getblockchaininfo: () => rpc<RpcChainInfo>("getblockchaininfo"),
  getmininginfo: () => rpc<RpcMiningInfo>("getmininginfo"),
};

export interface RpcPeer {
  id: number;
  addr: string;
  addrlocal?: string;
  services?: string;
  lastsend?: number;
  lastrecv?: number;
  conntime?: number;
  timeoffset?: number;
  version?: number;
  subver?: string;
  inbound?: boolean;
  startingheight?: number;
  synced_blocks?: number;
  synced_headers?: number;
}

export interface RpcTxOutSet {
  height: number;
  bestblock: string;
  transactions: number;
  txouts: number;
  bogosize?: number;
  hash_serialized_2?: string;
  disk_size?: number;
  total_amount: number; // TXC
}

export interface RpcChainInfo {
  chain: string;
  blocks: number;
  headers: number;
  bestblockhash: string;
  difficulty: number;
  mediantime: number;
  verificationprogress: number;
  size_on_disk?: number;
}

export interface RpcMiningInfo {
  blocks: number;
  difficulty: number;
  networkhashps: number;
  pooledtx: number;
  chain: string;
}