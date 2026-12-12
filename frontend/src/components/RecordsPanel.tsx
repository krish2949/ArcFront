import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { RECORD_TYPES, ROUTING_POLICIES } from "@/lib/constants";
import type { RecordList } from "@/lib/useRecordList";
import type { HostedZone } from "@/lib/types";
import Icon from "./Icon";
import Pagination, { type ColumnPreference } from "./Pagination";
import SearchBox from "./SearchBox";
import SortHeader from "./SortHeader";
import Spinner from "./Spinner";

const RECORD_COLUMNS: ColumnPreference[] = [
  { id: "name", label: "Record name" },
  { id: "type", label: "Type" },
  { id: "routingPolicy", label: "Routing policy" },
  { id: "differentiator", label: "Differentiator" },
  { id: "alias", label: "Alias" },
  { id: "value", label: "Value/Route traffic to" },
  { id: "ttl", label: "TTL (seconds)" },
  { id: "healthCheck", label: "Health check ID" },
  { id: "evaluateHealth", label: "Evaluate target health" },
  { id: "recordId", label: "Record ID" },
  { id: "protection", label: "Record protection" },
];

const DEFAULT_RECORD_COLUMNS: Record<string, boolean> = Object.fromEntries(
  RECORD_COLUMNS.map((c) => [c.id, true])
);

interface RecordsPanelProps {
  zone: HostedZone;
  list: RecordList;
  searchInputRef?: React.RefObject<HTMLInputElement>;
  onDeleteSelected?: () => void;
  readOnly?: boolean;
}

// SOA can't be created or edited, but it does show up in the table, so it's a valid filter.
const FILTERABLE_TYPES = [...RECORD_TYPES, "SOA"];

/** The "Records" (or "Existing records") card: actions, filters, table, and empty states. */
export default function RecordsPanel({
  zone,
  list,
  searchInputRef,
  onDeleteSelected,
  readOnly = false,
}: RecordsPanelProps) {
  const router = useRouter();
  const { data, selected } = list;
  const isEmpty = !!data && data.total === 0 && !list.loading;
  const [wrapLines, setWrapLines] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>(DEFAULT_RECORD_COLUMNS);
  const show = (id: string) => visibleColumns[id] !== false;

  const editSelected = () => {
    if (selected.length === 1) {
      router.push(`/hosted-zones/${zone.id}/records/${selected[0].id}/edit`);
    }
  };

  return (
    <div className="card records-card">
      <div className="card-head">
        <div>
          <div className="h2">
            {readOnly ? "Existing records" : "Records"}{" "}
            <span className="count">({data?.total ?? 0})</span> <span className="info-link">Info</span>
          </div>
          <div className="muted card-subtitle">
            Automatic mode is the current search behavior optimized for best filter results.{" "}
            <strong className="underline-text">To change modes go to settings.</strong>
          </div>
        </div>
        {!readOnly && (
          <div className="actions">
            <button type="button" className="btn btn-refresh" onClick={list.refresh} aria-label="Refresh records">
              <Icon name="refresh" size={14} />
            </button>
            <button type="button" className="btn" disabled>
              Manage record protection <Icon name="chevDown" size={12} />
            </button>
            {selected.length === 1 && (
              <button type="button" className="btn" onClick={editSelected}>
                Edit record
              </button>
            )}
            <button type="button" className="btn" disabled={selected.length === 0} onClick={onDeleteSelected}>
              Delete record{selected.length > 1 ? "s" : ""}
            </button>
            <button type="button" className="btn">
              Import zone file
            </button>
            <Link href={`/hosted-zones/${zone.id}/records/new`} className="btn btn-primary">
              Create record
            </Link>
          </div>
        )}
      </div>

      <div className="toolbar">
        <div className="row toolbar-filters">
          <SearchBox
            inputRef={searchInputRef}
            value={list.search}
            onChange={list.setSearch}
            placeholder="Filter records by property or value"
          />
          <select
            className="select filter-select"
            value={list.type}
            onChange={(e) => list.setType(e.target.value)}
            aria-label="Filter by type"
          >
            <option value="all">Type</option>
            {FILTERABLE_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          <select
            className="select filter-select"
            value={list.routingPolicy}
            onChange={(e) => list.setRoutingPolicy(e.target.value)}
            aria-label="Filter by routing policy"
          >
            <option value="all">Routing policy</option>
            {ROUTING_POLICIES.map((policy) => (
              <option key={policy.value} value={policy.value}>
                {policy.label}
              </option>
            ))}
          </select>
          <select
            className="select filter-select"
            value={list.alias}
            onChange={(e) => list.setAlias(e.target.value)}
            aria-label="Filter by alias"
          >
            <option value="all">Alias</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </div>
        <Pagination
          page={list.page}
          pageSize={list.pageSize}
          total={data?.total ?? 0}
          onPage={list.setPage}
          onPageSize={list.setPageSize}
          columns={RECORD_COLUMNS}
          visibleColumns={visibleColumns}
          wrapLines={wrapLines}
          onConfirmPreferences={(prefs) => {
            list.setPageSize(prefs.pageSize);
            setWrapLines(prefs.wrapLines);
            setVisibleColumns(prefs.visibleColumns);
          }}
        />
      </div>

      <div className={`tbl-wrap ${wrapLines ? "wrap-lines" : ""}`}>
        <table className="tbl records-tbl">
          <thead>
            <tr>
              {!readOnly && (
                <th className="sel-col">
                  <input
                    type="checkbox"
                    checked={list.allSelected}
                    onChange={list.toggleAll}
                    aria-label="Select all records on page"
                  />
                </th>
              )}
              {show("name") && <SortHeader label="Record name" />}
              {show("type") && <SortHeader label="Type" />}
              {show("routingPolicy") && <SortHeader label="Routing policy" />}
              {show("differentiator") && <SortHeader label="Differentiator" />}
              {show("alias") && <SortHeader label="Alias" />}
              {show("value") && <SortHeader label="Value/Route traffic to" />}
              {show("ttl") && <SortHeader label="TTL (seconds)" />}
              {show("healthCheck") && <SortHeader label="Health check ID" />}
              {show("evaluateHealth") && <SortHeader label="Evaluate target health" />}
              {show("recordId") && <SortHeader label="Record ID" />}
              {show("protection") && <SortHeader label="Record protection" />}
            </tr>
          </thead>
          <tbody>
            {data?.items.map((record) => {
              const isSelected = !readOnly && list.isSelected(record);
              return (
                <tr
                  key={record.id}
                  className={isSelected ? "sel" : ""}
                  onClick={readOnly ? undefined : () => list.toggleSelected(record)}
                >
                  {!readOnly && (
                    <td className="sel-col">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => list.toggleSelected(record)}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Select ${record.name} ${record.type}`}
                      />
                    </td>
                  )}
                  {show("name") && (
                    <td className="break record-name-cell" title={record.name}>
                      {record.name}
                    </td>
                  )}
                  {show("type") && <td>{record.type}</td>}
                  {show("routingPolicy") && <td>{record.routing_policy}</td>}
                  {show("differentiator") && <td>{record.set_identifier || "-"}</td>}
                  {show("alias") && <td>{record.alias ? "Yes" : "No"}</td>}
                  {show("value") && (
                    <td className="break vals">
                      {record.alias
                        ? record.alias_target
                        : record.values.map((value, i) => <div key={i}>{value}</div>)}
                    </td>
                  )}
                  {show("ttl") && (
                    <td>{record.alias || record.ttl === null ? "-" : record.ttl.toLocaleString()}</td>
                  )}
                  {show("healthCheck") && <td>{record.health_check_id || "-"}</td>}
                  {show("evaluateHealth") && (
                    <td>{record.alias ? (record.evaluate_target_health ? "Yes" : "No") : "-"}</td>
                  )}
                  {show("recordId") && <td>{record.set_identifier || "-"}</td>}
                  {show("protection") && (
                    <td className="nowrap">
                      <span className="prot-no">
                        <Icon name="notProtected" size={13} /> Not protected
                      </span>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>

        {list.loading && !data && (
          <div className="empty">
            <Spinner />
          </div>
        )}

        {isEmpty && list.isFiltered && (
          <div className="empty">
            <h3>No matches</h3>
            <p>We can&apos;t find a match.</p>
            <button type="button" className="btn" onClick={list.clearFilters}>
              Clear filter
            </button>
          </div>
        )}

        {isEmpty && !list.isFiltered && (
          <div className="empty">
            <h3>No records</h3>
            <p>This hosted zone has no records.</p>
          </div>
        )}
      </div>
    </div>
  );
}
