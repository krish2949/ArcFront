export const RECORD_TYPES = ["A", "AAAA", "CAA", "CNAME", "MX", "NS", "PTR", "SRV", "TXT"];

/** Only these record types can be turned into alias records. */
export const ALIAS_TYPES = ["A", "AAAA", "CNAME"];

/** Descriptions shown next to each type in the record type dropdown (same wording as the console). */
export const TYPE_HELP: Record<string, string> = {
  A: "Routes traffic to an IPv4 address and some AWS resources",
  AAAA: "Routes traffic to an IPv6 address and some AWS resources",
  CAA: "Restricts CAs that can create SSL/TLS certificates for the domain",
  CNAME: "Routes traffic to another domain name and to some AWS resources",
  MX: "Routes traffic to mail servers",
  NS: "Identifies the name servers for the hosted zone",
  PTR: "Maps an IP address to a domain name",
  SRV: "Application-specific values that identify servers",
  TXT: "Used to verify email senders and for application-specific values",
};

export const TYPE_PLACEHOLDER: Record<string, string> = {
  A: "192.0.2.235",
  AAAA: "2001:db8:85a3::8a2e:370:7334",
  CAA: '0 issue "letsencrypt.org"',
  CNAME: "www.example.com",
  MX: "10 mail.example.com",
  NS: "ns-1.example.com",
  PTR: "host.example.com",
  SRV: "10 5 5060 sip.example.com",
  TXT: '"v=spf1 include:example.com ~all"',
};

export const ROUTING_POLICIES = [
  { value: "Simple", label: "Simple routing" },
  { value: "Weighted", label: "Weighted" },
  { value: "Failover", label: "Failover" },
  { value: "Latency", label: "Latency" },
  { value: "Multivalue answer", label: "Multivalue answer" },
];

export const REGIONS = [
  "us-east-1",
  "us-east-2",
  "us-west-1",
  "us-west-2",
  "ca-central-1",
  "eu-west-1",
  "eu-west-2",
  "eu-central-1",
  "ap-south-1",
  "ap-southeast-1",
  "ap-southeast-2",
  "ap-northeast-1",
  "sa-east-1",
];

export const MAX_TAGS = 50;

export const THEME_KEY = "r53_theme";
