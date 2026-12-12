export interface NavItem {
  label: string;
  href: string;
  badge?: string;
  external?: boolean;
}

export interface NavSection {
  section: string;
  items: NavItem[];
}

export type NavEntry = NavItem | NavSection;

export function isSection(entry: NavEntry): entry is NavSection {
  return "section" in entry;
}

export const NAV: NavEntry[] = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Hosted zones", href: "/hosted-zones" },
  { label: "Health checks", href: "/health-checks" },
  { label: "Profiles", href: "/profiles" },
  {
    section: "Global Resolver",
    items: [
      { label: "Global resolvers", href: "/global-resolvers", badge: "New" },
      { label: "Shared DNS views", href: "/shared-dns-views", badge: "New" },
    ],
  },
  {
    section: "VPC Resolver",
    items: [
      { label: "VPCs", href: "/resolver/vpcs" },
      { label: "Inbound endpoints", href: "/resolver/inbound-endpoints" },
      { label: "Outbound endpoints", href: "/resolver/outbound-endpoints" },
      { label: "Rules", href: "/resolver/rules" },
      { label: "Query logging", href: "/resolver/query-logging" },
      { label: "Outposts", href: "/resolver/outposts" },
    ],
  },
  {
    section: "Domains",
    items: [
      { label: "Registered domains", href: "/registered-domains" },
      { label: "Requests", href: "/domain-requests" },
    ],
  },
  {
    section: "IP-based routing",
    items: [{ label: "CIDR collections", href: "/cidr-collections" }],
  },
  {
    section: "Traffic flow",
    items: [
      { label: "Traffic policies", href: "/traffic-policies" },
      { label: "Policy records", href: "/policy-records" },
    ],
  },
];

export const EXTERNAL_NAV: NavItem[] = [
  { label: "DNS Firewall", href: "/dns-firewall", external: true },
  { label: "Application Recovery Controller", href: "/application-recovery-controller", external: true },
];

/**
 * Every nav entry except Hosted zones is a "Coming soon" placeholder.
 * Maps the URL path to the title shown on that placeholder page.
 */
export const PLACEHOLDER_TITLES: Record<string, string> = { "/resolver": "Resolver" };

for (const entry of [...NAV, ...EXTERNAL_NAV]) {
  const items = isSection(entry) ? entry.items : [entry];
  for (const item of items) {
    if (item.href !== "/hosted-zones") PLACEHOLDER_TITLES[item.href] = item.label;
  }
}
