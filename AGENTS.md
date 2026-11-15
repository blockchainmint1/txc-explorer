# TXC Explorer — engineering rules

- Circulating supply always comes from the mempool indexer (`src/lib/supply.server.ts`), never from market providers or the node's `gettxoutsetinfo` — the UTXO scan is too expensive for visitor requests.
- Paid/expensive upstream calls (CoinMarketCap, node RPC) go through `cached()` in `src/lib/cache.server.ts` — protects quota and the node from visitor traffic.
- Node RPC calls carry an 8s timeout and use `btoa` (not `Buffer`) — runs on Cloudflare Workers.
- The `/api/v1/*` proxy is GET-only except `POST /api/v1/tx` (≤100 KB) — prevents it acting as an open relay.
- Server functions return `null` for unavailable values and the UI shows "—" — an outage must never read as a zero balance or zero supply.
- JSON API helpers reject non-JSON and redirects; 4xx/redirect maps to `NotFoundError` → route `notFound()`.
- React Query state is hydrated via `setupRouterSsrQueryIntegration` — avoids double fetching on page load.
