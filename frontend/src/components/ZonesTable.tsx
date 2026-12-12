import Link from "next/link";
import type { HostedZone } from "@/lib/types";
import type { ColumnPreference } from "./Pagination";
import SortHeader from "./SortHeader";
import Spinner from "./Spinner";

export const ZONE_COLUMNS: ColumnPreference[] = [
  { id: "name", label: "Hosted zone name" },
  { id: "tier", label: "Tier" },
  { id: "type", label: "Type" },
  { id: "acceleratedRecovery", label: "Accelerated recovery" },
  { id: "createdBy", label: "Created by" },
  { id: "recordCount", label: "Record count" },
  { id: "description", label: "Description" },
  { id: "id", label: "Hosted zone ID" },
];

export const DEFAULT_ZONE_COLUMNS: Record<string, boolean> = {
  name: true,
  tier: true,
  type: true,
  acceleratedRecovery: false,
  createdBy: true,
  recordCount: true,
  description: true,
  id: true,
};

interface ZonesTableProps {
  zones: HostedZone[] | undefined;
  loading: boolean;
  /** True when a search filter is active, which changes the empty state. */
  filtered: boolean;
  selectedIds: string[];
  allSelected: boolean;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  onClearFilters: () => void;
  visibleColumns: Record<string, boolean>;
  wrapLines: boolean;
}

export default function ZonesTable({
  zones,
  loading,
  filtered,
  selectedIds,
  allSelected,
  onToggle,
  onToggleAll,
  onClearFilters,
  visibleColumns,
  wrapLines,
}: ZonesTableProps) {
  const isEmpty = zones !== undefined && zones.length === 0 && !loading;
  const show = (id: string) => visibleColumns[id] !== false;

  return (
    <div className={`tbl-wrap ${wrapLines ? "wrap-lines" : ""}`}>
      <table className="tbl zones-tbl">
        <thead>
          <tr>
            <th className="sel-col">
              <input
                type="checkbox"
                checked={allSelected}
                disabled={!zones?.length}
                onChange={onToggleAll}
                aria-label="Select all hosted zones on page"
              />
            </th>
            {show("name") && <SortHeader label="Hosted zone name" />}
            {show("tier") && <SortHeader label="Tier" />}
            {show("type") && <SortHeader label="Type" />}
            {show("acceleratedRecovery") && <SortHeader label="Accelerated recovery" />}
            {show("createdBy") && <SortHeader label="Created by" />}
            {show("recordCount") && <SortHeader label="Record count" />}
            {show("description") && <SortHeader label="Description" />}
            {show("id") && <SortHeader label="Hosted zone ID" />}
          </tr>
        </thead>
        <tbody>
          {zones?.map((zone) => {
            const isSelected = selectedIds.includes(zone.id);
            return (
              <tr key={zone.id} className={isSelected ? "sel" : ""} onClick={() => onToggle(zone.id)}>
                <td className="sel-col">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggle(zone.id)}
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`Select ${zone.name}`}
                  />
                </td>
                {show("name") && (
                  <td>
                    <Link href={`/hosted-zones/${zone.id}`} onClick={(e) => e.stopPropagation()}>
                      {zone.name}
                    </Link>
                  </td>
                )}
                {show("tier") && <td>Standard</td>}
                {show("type") && <td>{zone.is_private ? "Private" : "Public"}</td>}
                {show("acceleratedRecovery") && <td>-</td>}
                {show("createdBy") && <td>{zone.created_by}</td>}
                {show("recordCount") && <td>{zone.record_count}</td>}
                {show("description") && <td>{zone.comment || "-"}</td>}
                {show("id") && (
                  <td className={`mono ${wrapLines ? "" : "zone-id-cell"}`} title={zone.id}>
                    {zone.id}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>

      {loading && !zones && (
        <div className="empty">
          <Spinner /> <span className="loading-label">Loading hosted zones</span>
        </div>
      )}

      {isEmpty && filtered && (
        <div className="empty">
          <h3>No matches</h3>
          <p>We can&apos;t find a match.</p>
          <button type="button" className="btn" onClick={onClearFilters}>
            Clear filter
          </button>
        </div>
      )}

      {isEmpty && !filtered && (
        <div className="empty">
          <h3>No hosted zones</h3>
          <p>You have no hosted zones.</p>
          <Link href="/hosted-zones/create" className="btn btn-primary">
            Create hosted zone
          </Link>
        </div>
      )}
    </div>
  );
}
