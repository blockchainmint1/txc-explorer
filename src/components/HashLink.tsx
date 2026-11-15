import { Link } from "@tanstack/react-router";
import { Copy, Check } from "lucide-react";
import { useState } from "react";
import { shortHash } from "@/lib/txc-api";

type Kind = "block" | "tx" | "address";

export function HashLink({
  hash,
  kind,
  full = false,
  head,
  tail,
  className = "",
}: {
  hash: string;
  kind: Kind;
  full?: boolean;
  head?: number;
  tail?: number;
  className?: string;
}) {
  const label = full ? hash : shortHash(hash, head ?? 8, tail ?? 8);
  const cls = `font-mono text-primary hover:underline break-all ${className}`;
  return (
    <span className="inline-flex items-center gap-1.5 group">
      {kind === "block" ? (
        <Link to="/block/$hash" params={{ hash }} className={cls}>
          {label}
        </Link>
      ) : kind === "tx" ? (
        <Link to="/tx/$txid" params={{ txid: hash }} className={cls}>
          {label}
        </Link>
      ) : (
        <Link to="/address/$address" params={{ address: hash }} className={cls}>
          {label}
        </Link>
      )}
      <CopyButton text={hash} />
    </span>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };
  return (
    <button
      onClick={handleCopy}
      className="opacity-0 focus-visible:opacity-100 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground"
      title="Copy"
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
    </button>
  );
}