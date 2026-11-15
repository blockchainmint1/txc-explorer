import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy — TXC Explorer" },
      {
        name: "description",
        content: "Privacy policy for the TXC Explorer block explorer.",
      },
      { property: "og:title", content: "TXC Explorer — Privacy" },
      {
        property: "og:description",
        content: "We don't track you. Read how the TXC Explorer handles data.",
      },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 space-y-6">
      <div className="space-y-2">
        <span className="label-eyebrow">Legal</span>
        <h1 className="text-3xl font-semibold tracking-tight">Privacy</h1>
        <p className="text-xs text-muted-foreground">
          Last updated: November 14, 2026
        </p>
      </div>

      <div className="prose-invert space-y-4 text-sm text-muted-foreground leading-relaxed">
        <p>
          TXC Explorer reads public TEXITcoin blockchain data and shows it to
          you. We don't run accounts, we don't run ads, and we don't set
          tracking cookies.
        </p>

        <h2 className="text-base font-semibold text-foreground pt-2">
          What we collect
        </h2>
        <p>
          When you load this site, our hosting provider (Cloudflare) records
          standard request logs: IP address, user-agent, and the URL you
          requested. These logs are used to keep the site online and to
          investigate abuse. We don't sell or share them.
        </p>

        <h2 className="text-base font-semibold text-foreground pt-2">
          What we proxy
        </h2>
        <p>
          Block, transaction, address, token, supply, and richlist data are
          fetched from{" "}
          <span className="font-mono">api.mempool.texitcoin.org</span>. Network
          peer, connection, and hashrate figures come from our own TEXITcoin
          node. USD market data comes from CoinMarketCap, with CoinGecko as a
          backup and as the source for the exchange list.
        </p>
        <p>
          When you search for a block height, transaction id, or address, that
          query is sent to those upstream APIs to fetch the answer. Don't
          search for anything you wouldn't want logged by a public REST API.
        </p>

        <h2 className="text-base font-semibold text-foreground pt-2">
          Cookies and storage
        </h2>
        <p>
          No cookies and no analytics scripts. The only thing stored in your
          browser is your light/dark theme choice, so the site remembers it
          next visit.
        </p>

        <h2 className="text-base font-semibold text-foreground pt-2">
          Questions
        </h2>
        <p>
          For anything else, reach out via{" "}
          <a
            href="https://texitcoin.org"
            className="text-primary hover:underline"
            target="_blank"
            rel="noreferrer"
          >
            texitcoin.org
          </a>
          .
        </p>
      </div>
    </div>
  );
}