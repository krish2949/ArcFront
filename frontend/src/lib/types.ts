export interface User {
  id: number;
  account_id: string;
  username: string;
  display_name: string;
}

export interface Tag {
  key: string;
  value: string;
}

export interface HostedZone {
  id: string;
  name: string;
  comment: string;
  is_private: boolean;
  vpc_region: string | null;
  vpc_id: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  record_count: number;
  tags: Tag[];
  name_servers: string[];
}

export interface DnsRecord {
  id: number;
  zone_id: string;
  name: string;
  type: string;
  ttl: number | null;
  values: string[];
  alias: boolean;
  alias_target: string | null;
  evaluate_target_health: boolean;
  routing_policy: string;
  set_identifier: string | null;
  weight: number | null;
  failover: string | null;
  region: string | null;
  health_check_id: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

/** What the record form sends when creating or updating a record. */
export interface RecordInput {
  name: string;
  type: string;
  ttl: number | null;
  values: string[];
  alias: boolean;
  alias_target: string | null;
  evaluate_target_health: boolean;
  routing_policy: string;
  set_identifier: string | null;
  weight: number | null;
  failover: string | null;
  region: string | null;
  health_check_id: string | null;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}
