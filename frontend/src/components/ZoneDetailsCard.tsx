import Link from "next/link";
import { formatDate } from "@/lib/format";
import type { HostedZone } from "@/lib/types";
import Icon from "./Icon";

interface ZoneDetailsCardProps {
  zone: HostedZone;
  open: boolean;
  onToggle: () => void;
}

/** The collapsible "Hosted zone details" box at the top of the zone page. */
export default function ZoneDetailsCard({ zone, open, onToggle }: ZoneDetailsCardProps) {
  return (
    <div className="card details-card">
      <div className={`card-head ${open ? "" : "collapsed"}`}>
        <button type="button" className="disclosure" onClick={onToggle} aria-expanded={open}>
          <Icon name={open ? "chevDown" : "chevRight"} size={14} />
          <span>Hosted zone details</span>
        </button>
        <Link href={`/hosted-zones/${zone.id}/edit`} className="btn">
          Edit hosted zone
        </Link>
      </div>

      {open && (
        <div className="card-body kv">
          <Detail label="Hosted zone name">{zone.name}</Detail>
          <Detail label="Hosted zone ID" mono>
            {zone.id}
          </Detail>
          <Detail label="Description">{zone.comment || "-"}</Detail>
          <Detail label="Type">{zone.is_private ? "Private hosted zone" : "Public hosted zone"}</Detail>
          <Detail label="Record count">{zone.record_count}</Detail>
          <Detail label="Created">{formatDate(zone.created_at)}</Detail>

          {zone.is_private ? (
            <Detail label="Associated VPC">
              {zone.vpc_id} ({zone.vpc_region})
            </Detail>
          ) : (
            <Detail label="Name servers" mono>
              {zone.name_servers.map((server) => (
                <div key={server}>{server}</div>
              ))}
            </Detail>
          )}
        </div>
      )}
    </div>
  );
}

function Detail({ label, mono, children }: { label: string; mono?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <div className="k">{label}</div>
      <div className={`v ${mono ? "mono" : ""}`}>{children}</div>
    </div>
  );
}
