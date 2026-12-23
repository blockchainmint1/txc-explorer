<div align="center">

# ✦ TXC Explorer

### The TEXITcoin blockchain, beautifully visible.

**Honest money, mined in Texas.**<br />
Search the chain, follow the market, explore Omni tokens, and see the network at work.

[![Live Explorer](https://img.shields.io/badge/OPEN_THE_EXPLORER-ef233c?style=for-the-badge)](https://explorer.texitcoin.org)
[![TEXITcoin](https://img.shields.io/badge/BUILT_FOR-TEXITCOIN-161616?style=for-the-badge)](https://texitcoin.org)
[![Honest Money](https://img.shields.io/badge/PART_OF-HONEST_MONEY-e9a23b?style=for-the-badge)](https://honest.money)

[Live Explorer](https://explorer.texitcoin.org) · [API Documentation](https://explorer.texitcoin.org/api) · [Build on TXC](https://texitcoin.org/build) · [Honest Money](https://honest.money)

</div>

---

<br />

<div align="center">
  <a href="https://explorer.texitcoin.org">
    <img src="docs/images/explorer-home.png" alt="TXC Explorer showing live TEXITcoin market charts, network statistics, mining activity, and the latest blocks" width="1100" />
  </a>
  <p><sub>A live look at the TXC Explorer. Market and network values change with the chain.</sub></p>
</div>

## One chain. Everything in view.

TXC Explorer is a community-built block explorer for [TEXITcoin (TXC)](https://texitcoin.org), the Scrypt proof-of-work network at the center of the Honest Money Ecosystem. It turns raw chain data into a fast, readable experience for miners, builders, holders, and the simply curious.

**One search box handles it all:** block height, block hash, transaction ID, or TXC address.

### Explorer highlights

|     | Feature                     | What you can do                                                                                                  |
| --- | --------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 🔎  | **Universal search**        | Jump straight to any block, transaction, or address.                                                             |
| ⛓️  | **Live chain activity**     | Follow new blocks, recent transactions, fees, difficulty, mining rewards, and hashrate.                          |
| 🪙  | **Omni token support**      | Browse the token directory, inspect holder lists, and see token balances and transfers on addresses.             |
| 📊  | **Richlist & distribution** | Explore the top 500 addresses and see how supply is distributed across the top 100, next 400, and everyone else. |
| 🌐  | **Network intelligence**    | Meet connected peers, review client versions, and view geographic distribution when location data is available.  |
| 💹  | **Markets**                 | Track TXC price, volume, market capitalization, 30-day history, and active trading venues.                       |
| 🧾  | **Movement feed**           | Spot large transfers as they move across the chain.                                                              |
| 🔌  | **Developer-friendly APIs** | Use the mempool API, familiar legacy-compatible endpoints, and QR code generation.                               |
| 🌗  | **Light & dark themes**     | Explore comfortably day or night, on desktop or mobile.                                                          |

### Take the tour

<p align="center">
  <a href="https://explorer.texitcoin.org/mempool">Mempool</a> ·
  <a href="https://explorer.texitcoin.org/movement">Movement</a> ·
  <a href="https://explorer.texitcoin.org/network">Network</a> ·
  <a href="https://explorer.texitcoin.org/richlist">Richlist</a> ·
  <a href="https://explorer.texitcoin.org/tokens">Tokens</a> ·
  <a href="https://explorer.texitcoin.org/markets">Markets</a> ·
  <a href="https://explorer.texitcoin.org/claim">Claim an address label</a>
</p>

---

## Part of something bigger: Honest Money

The [Honest Money Ecosystem](https://honest.money) is a family of networks, coins, tools, apps, and services built around a simple mission: **honest money for everyone.**

### Three chains. One honest money.

| Coin    | Network              | Role in the ecosystem                                                                                                                                                        | Learn more                                                                    |
| ------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **TXC** | **TEXITcoin**        | The Layer 1 at the center of the ecosystem. Scrypt proof of work, three-minute blocks, no premine, and an Omni Layer 2 for tokens such as the Texas Stable Dollar.           | [texitcoin.org](https://texitcoin.org) · [Build](https://texitcoin.org/build) |
| **ISK** | **Iskander Coin**    | TEXITcoin’s sister chain, operated by the Iskander Network, a Wyoming DUNA. It uses the familiar TXC-family proof-of-work design and wallet path `m/44'/969696'`.            | [iskandernetwork.com](https://iskandernetwork.com)                            |
| **ZCU** | **Zero Chill Units** | The coin behind Zero Chill’s gaming ecosystem, where Proof of Play earns on-chain rewards. ZCU is an EVM-compatible chain secured by Scrypt proof of work and merged mining. | [zerochill.com](https://zerochill.com) · [Build](https://zerochill.com/build) |

### Tools built for the mission

| Tool                                                            | Purpose                                                                                                 |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| [Honest Money Hub](https://honest.money/hub)                    | News, events, learning, community resources, and the wider ecosystem.                                   |
| [TXC Explorer](https://explorer.texitcoin.org)                  | This project: a clear window into blocks, transactions, addresses, tokens, markets, and network health. |
| [TXC Mempool](https://mempool.texitcoin.org)                    | The mempool and indexing service powering TXC chain-data views and APIs.                                |
| [mineTXC](https://mine.honest.money)                            | Mining resources for participating in the TEXITcoin network.                                            |
| [Texas Stable Dollar](https://tsd.honest.money)                 | The TSD dollar token living on TEXITcoin’s Omni Layer 2.                                                |
| [TEXITcoin builder documentation](https://texitcoin.org/build)  | Instructions and resources for building with TXC and Omni.                                              |
| [Zero Chill builder documentation](https://zerochill.com/build) | Guides for building on the ZCU network.                                                                 |

---

## Data you can trust

The explorer deliberately separates **chain truth** from **market information**.

| Data                                                      | Source                                                         |
| --------------------------------------------------------- | -------------------------------------------------------------- |
| Blocks, transactions, addresses, mempool, and Omni tokens | [api.mempool.texitcoin.org](https://api.mempool.texitcoin.org) |
| Circulating supply                                        | The mempool indexer — never a market-data provider’s estimate  |
| Peer, difficulty, and selected network data               | Direct TEXITcoin node RPC                                      |
| Price, volume, and market history                         | CoinMarketCap, with CoinGecko fallback                         |
| Trading venues                                            | CoinGecko ticker data                                          |

Expensive upstream calls are cached, node requests have timeouts, and unavailable values appear as **“—”** rather than pretending an outage means zero.

## Under the hood

- **React 19 + TanStack Start** for server-rendered pages and server functions.
- **TanStack Router + Query** for file-based routing, data loading, and hydrated client state.
- **Tailwind CSS 4** for the TXC-branded interface and light/dark themes.
- **Recharts** for market, hashrate, and supply-distribution visualizations.
- **Cloudflare Workers** for the production runtime.
- **Lovable** for rapid, collaborative product development.

## Run it locally

### Prerequisites

- [Bun](https://bun.sh)
- Access to the public TXC mempool API
- TEXITcoin node RPC credentials for node-backed features
- Optional: a CoinMarketCap API key for the primary market-data integration

### Setup

```sh
git clone <repository-url>
cd <repository-directory>
bun install
bun run dev
```

Open **http://localhost:8080**.

### Server configuration

Configure these values in **Project Settings → Secrets** when working in Lovable, or in your server environment when self-hosting.

| Variable           | Required                 | Purpose                                                             |
| ------------------ | ------------------------ | ------------------------------------------------------------------- |
| `TXC_RPC_ADDRESS`  | For node-backed features | TEXITcoin JSON-RPC address, with or without `http://` / `https://`. |
| `TXC_RPC_USER`     | For node-backed features | RPC username.                                                       |
| `TXC_RPC_PASSWORD` | For node-backed features | RPC password.                                                       |
| `CMC_API`          | Optional                 | CoinMarketCap API key; CoinGecko provides market fallback data.     |

> Keep RPC credentials and API keys server-side. Never expose them through browser code or commit them to the repository.

### Useful commands

```sh
bun run dev       # Start the development server
bun run build     # Create a production build
bun run lint      # Check the codebase
bun run format    # Format project files
```

## Continue building

Continue developing in the [Lovable editor](https://lovable.dev/projects/97d01727-97c2-46ad-bb3c-6b20ff557eeb). Changes made in Lovable sync to the repository, and changes pushed to GitHub sync back into Lovable.

---

<div align="center">

### ✦ Honest money. Open exploration. Built in Texas.

**[Explore TXC](https://explorer.texitcoin.org) · [Build on TXC](https://texitcoin.org/build) · [Join the ecosystem](https://honest.money)**

<sub>
Part of the <a href="https://honest.money">honest.money</a> ecosystem ·
<a href="https://explorer.texitcoin.org/terms">Terms</a> ·
<a href="https://explorer.texitcoin.org/privacy">Privacy</a> ·
<a href="https://honest.money/manifesto">Manifesto</a>
<br /><br />
Community-built for the TEXITcoin network. Mined in Texas. 🤠
</sub>

</div>
