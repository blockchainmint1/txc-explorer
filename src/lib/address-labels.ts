// Curated registry of well-known TEXITcoin addresses. Edit this file to add,
// remove, or update labels — no backend required. Signature-verified
// user-submitted claims can layer on top of this later.

export type LabelCategory =
  | "system"
  | "team"
  | "exchange"
  | "pool"
  | "community"
  | "burn"
  | "other";

export interface AddressLabel {
  address: string;
  name: string;
  category: LabelCategory;
  description: string;
  url?: string;
  verified?: boolean; // set true when we've confirmed ownership
}

// NOTE to maintainers: replace these entries with the real system addresses
// as we confirm them. Keep the list short and only include addresses whose
// role is public knowledge.
export const ADDRESS_LABELS: AddressLabel[] = [
  // Add confirmed addresses here, e.g.
  // { address: "T...", name: "...", category: "team", description: "...", verified: true },
];

const BY_ADDRESS = new Map(
  ADDRESS_LABELS.map((l) => [l.address, l] as const),
);

export function labelFor(address: string): AddressLabel | undefined {
  return BY_ADDRESS.get(address);
}

export function labelsByCategory(): Record<LabelCategory, AddressLabel[]> {
  const out = {
    system: [],
    team: [],
    exchange: [],
    pool: [],
    community: [],
    burn: [],
    other: [],
  } as Record<LabelCategory, AddressLabel[]>;
  for (const l of ADDRESS_LABELS) out[l.category].push(l);
  return out;
}

export const CATEGORY_META: Record<
  LabelCategory,
  { label: string; description: string }
> = {
  system: {
    label: "System",
    description: "Protocol-level addresses used by the chain itself.",
  },
  team: {
    label: "Team & Foundation",
    description: "Addresses controlled by the TEXITcoin team or Foundation.",
  },
  exchange: {
    label: "Exchanges",
    description: "Known hot/cold wallets used by exchanges.",
  },
  pool: {
    label: "Mining pools",
    description: "Pool payout addresses.",
  },
  community: {
    label: "Community",
    description: "Charities, grants, and community-run addresses.",
  },
  burn: {
    label: "Burn",
    description: "Unspendable addresses used to remove coins from supply.",
  },
  other: {
    label: "Other",
    description: "Miscellaneous verified addresses.",
  },
};