import { createFileRoute } from "@tanstack/react-router";

// Mirror the legacy Iquidus /api/<fn> surface that used to be served by
// explorer.texitcoin.org. Everything is answered from txcd RPC directly so
// this survives cutting over the DNS to point at this app.

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "Content-Type, Authorization",
} as const;

function text(body: string, status = 200) {
  return new Response(body, {
    status,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=5",
      ...CORS,
    },
  });
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=5",
      ...CORS,
    },
  });
}

function err(msg: string, status = 500) {
  return text(msg, status);
}

export const Route = createFileRoute("/api/$fn")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const url = new URL(request.url);
        const { rpcCalls } = await import("@/lib/txc-rpc.server");
        try {
          switch (params.fn) {
            case "getdifficulty":
              return text(String(await rpcCalls.getdifficulty()));
            case "getconnectioncount":
              return text(String(await rpcCalls.getconnectioncount()));
            case "getblockcount":
              return text(String(await rpcCalls.getblockcount()));
            case "getnetworkhashps":
              return text(String(await rpcCalls.getnetworkhashps()));
            case "getblockhash": {
              const idx = Number(url.searchParams.get("index"));
              if (!Number.isInteger(idx) || idx < 0 || idx > 100_000_000) return err("index required", 400);
              return text(await rpcCalls.getblockhash(idx));
            }
            case "getblock": {
              const hash = url.searchParams.get("hash");
              if (!hash) return err("hash required", 400);
              return json(await rpcCalls.getblock(hash, 1));
            }
            case "getrawtransaction": {
              const txid = url.searchParams.get("txid");
              if (!txid) return err("txid required", 400);
              const decrypt = url.searchParams.get("decrypt") === "1";
              const result = await rpcCalls.getrawtransaction(txid, decrypt);
              return decrypt ? json(result) : text(String(result));
            }
            case "getmoneysupply": {
              // Old explorer returned "This method is disabled"; we can now
              // answer it from RPC (UTXO set total).
              const { getSupplyTxc } = await import("@/lib/supply.server");
              const s = await getSupplyTxc();
              return s == null ? err("supply unavailable", 502) : text(String(s));
            }
            case "getmaxmoney":
              // TEXITcoin hard cap.
              return text("2000000000");
            case "getvotelist":
              return json([]);
            case "getmasternodecount":
              return text("0");
            default:
              return new Response("Not found", { status: 404, headers: CORS });
          }
        } catch (e) {
          console.error("legacy api error", params.fn, e);
          return err("upstream unavailable", 502);
        }
      },
      OPTIONS: async () =>
        new Response(null, {
          status: 204,
          headers: { ...CORS, "access-control-max-age": "86400" },
        }),
    },
  },
});