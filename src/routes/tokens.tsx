import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/txc-api";

const tokensQO = queryOptions({
  queryKey: ["tokens"],
  queryFn: () => api.tokens(),
  refetchInterval: 60_000,
});

export const Route = createFileRoute("/tokens")({
  head: () => ({
    meta: [
      { title: "Tokens — TXC Explorer" },
      {
        name: "description",
        content:
          "All Omni-Layer tokens issued on the TEXITcoin blockchain — properties, issuers, and holder counts.",
      },
      { property: "og:title", content: "Tokens — TXC Explorer" },
      {
        property: "og:description",
        content: "All Omni-Layer tokens issued on the TEXITcoin blockchain.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TokensPage,
});

function TokensPage() {
  const { data, error } = useQuery(tokensQO);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <div className="space-y-2">
        <span className="label-eyebrow">Omni Layer 2</span>
        <h1 className="text-2xl font-semibold">Tokens</h1>
        <p className="text-sm text-muted-foreground">
          Every token issued on the TEXITcoin Omni layer, straight from the
          on-chain index.
        </p>
      </div>

      {error && (
        <div className="border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
          Couldn't load the token list.
        </div>
      )}

      {!data && !error && (
        <div className="border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
          Loading…
        </div>
      )}

      {data && (
        <>
          {!data.synced && (
            <p className="text-xs text-muted-foreground">
              Token scanner is still catching up (at block #
              {data.omni_height.toLocaleString()} of #
              {data.indexed_tip.toLocaleString()}) — this list may be
              incomplete.
            </p>
          )}
          <div className="border border-border bg-card divide-y divide-border">
            <div className="px-4 py-2 grid grid-cols-[4rem_1fr_6rem_6rem] gap-2 label-eyebrow">
              <span>ID</span>
              <span>Name</span>
              <span className="text-right">Holders</span>
              <span className="text-right">Created</span>
            </div>
            {data.properties.length === 0 && (
              <div className="px-4 py-6 text-sm text-muted-foreground">
                No tokens found yet.
              </div>
            )}
            {data.properties.map((t) => (
              <Link
                key={t.id}
                to="/token/$id"
                params={{ id: String(t.id) }}
                className="px-4 py-3 grid grid-cols-[4rem_1fr_6rem_6rem] gap-2 text-sm items-center hover:bg-muted/40 transition-colors"
              >
                <span className="font-mono text-muted-foreground">#{t.id}</span>
                <span className="font-medium text-primary truncate">
                  {t.name || `Token #${t.id}`}
                  {t.category && (
                    <span className="ml-2 text-xs text-muted-foreground font-normal">
                      {t.category}
                      {t.subcategory ? ` / ${t.subcategory}` : ""}
                    </span>
                  )}
                </span>
                <span className="text-right font-mono">{t.holders}</span>
                <span className="text-right font-mono text-muted-foreground">
                  #{t.height.toLocaleString()}
                </span>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
