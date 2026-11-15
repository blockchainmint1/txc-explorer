import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import appCss from "../styles.css?url";
import { Logo } from "@/components/Logo";
import { SearchBar } from "@/components/SearchBar";
import { ThemeToggle } from "@/components/ThemeToggle";

const themeScript = `!function(){try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.classList.add("dark")}else{document.documentElement.classList.remove("dark")}}catch(e){}}();`;

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "TXC Explorer — TEXITcoin Block Explorer" },
      {
        name: "description",
        content:
          "Browse blocks, transactions, and addresses on the TEXITcoin (TXC) network.",
      },
      { name: "author", content: "TXC Explorer" },
      { property: "og:title", content: "TXC Explorer — TEXITcoin Block Explorer" },
      {
        property: "og:description",
        content:
          "Browse blocks, transactions, and addresses on the TEXITcoin (TXC) network.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "TXC Explorer — TEXITcoin Block Explorer" },
      { name: "twitter:description", content: "Browse blocks, transactions, and addresses on the TEXITcoin (TXC) network." },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <SiteHeader />
        <main className="flex-1">
          {/* Required: nested routes render here. */}
          <Outlet />
        </main>
        <SiteFooter />
      </div>
    </QueryClientProvider>
  );
}

const NAV = [
  { to: "/mempool" as const, label: "Mempool" },
  { to: "/movement" as const, label: "Movement" },
  { to: "/network" as const, label: "Network" },
  { to: "/richlist" as const, label: "Richlist" },
  { to: "/tokens" as const, label: "Tokens" },
  { to: "/markets" as const, label: "Markets" },
  { to: "/api" as const, label: "API" },
];

function MobileMenu() {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden relative">
      <button
        type="button"
        aria-label="Open menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="p-2 hover:text-foreground"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-48 border border-border bg-card shadow-lg py-1 z-40">
          <Link to="/" className="block px-4 py-2 hover:bg-secondary" onClick={() => setOpen(false)}>
            Home
          </Link>
          {NAV.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className="block px-4 py-2 hover:bg-secondary hover:text-foreground"
              activeProps={{ className: "text-foreground" }}
            >
              {l.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function SiteHeader() {
  const router = useRouter();
  const isHome = router.state.location.pathname === "/";
  return (
    <header className="border-b border-border bg-card/60 backdrop-blur sticky top-0 z-30">
      <div className="mx-auto max-w-6xl px-4 h-14 flex items-center gap-4">
        <Link to="/" className="flex items-center gap-3 shrink-0">
          <Logo />
          <span className="hidden sm:inline text-[10px] tracking-[0.18em] uppercase text-muted-foreground border-l border-border pl-3">
            Block Explorer
          </span>
        </Link>
        {!isHome && (
          <div className="flex-1 max-w-md ml-2 hidden md:block">
            <SearchBar />
          </div>
        )}
        <nav className="ml-auto flex items-center gap-4 text-sm text-muted-foreground">
          {NAV.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="hover:text-foreground transition-colors hidden lg:inline"
              activeProps={{ className: "text-foreground" }}
            >
              {l.label}
            </Link>
          ))}
          <MobileMenu />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-border mt-16">
      <div className="mx-auto max-w-6xl px-4 py-8 grid gap-6 sm:grid-cols-4 text-xs text-muted-foreground">
        <div className="sm:col-span-2 space-y-2">
          <div className="flex items-center gap-3">
            <Logo />
          </div>
          <p className="max-w-sm">
            Part of the{" "}
            <a
              href="https://honest.money"
              target="_blank"
              rel="noreferrer"
              className="text-foreground hover:text-primary"
            >
              honest.money
            </a>{" "}
            ecosystem. Honest money, mined in Texas. 3-minute blocks. Sub-cent fees.
          </p>
          <p>
            Data from{" "}
            <a
              href="https://api.mempool.texitcoin.org"
              target="_blank"
              rel="noreferrer"
              className="text-foreground hover:text-primary font-mono"
            >
              api.mempool.texitcoin.org
            </a>
          </p>
        </div>
        <div className="space-y-2">
          <div className="label-eyebrow">Explore</div>
          <ul className="space-y-1.5">
            <li><Link to="/mempool" className="hover:text-foreground">Mempool</Link></li>
            <li><Link to="/movement" className="hover:text-foreground">Movement</Link></li>
            <li><Link to="/network" className="hover:text-foreground">Network peers</Link></li>
            <li><Link to="/richlist" className="hover:text-foreground">Richlist</Link></li>
            <li><Link to="/tokens" className="hover:text-foreground">Tokens</Link></li>
            <li><Link to="/markets" className="hover:text-foreground">Markets</Link></li>
            <li><Link to="/api" className="hover:text-foreground">API</Link></li>
          </ul>
        </div>
        <div className="space-y-2">
          <div className="label-eyebrow">More</div>
          <ul className="space-y-1.5">
            <li>
              <a href="https://texitcoin.org" target="_blank" rel="noreferrer" className="hover:text-foreground">
                texitcoin.org
              </a>
            </li>
            <li>
              <a href="https://texitcoin.org/build" target="_blank" rel="noreferrer" className="hover:text-foreground">
                Build on TXC
              </a>
            </li>
            <li><Link to="/claim" className="hover:text-foreground">Claim Address</Link></li>
            <li><Link to="/privacy" className="hover:text-foreground">Privacy</Link></li>
            <li><Link to="/terms" className="hover:text-foreground">Terms</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-3 text-[11px] text-muted-foreground/70 font-mono flex flex-wrap justify-between gap-2">
          <span>© 2026 TXC Explorer · unofficial, community-built</span>
          <span>Mined in Texas 🤠</span>
        </div>
      </div>
    </footer>
  );
}
