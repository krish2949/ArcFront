"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import Pagination from "@/components/Pagination";
import SearchBox from "@/components/SearchBox";
import Spinner from "@/components/Spinner";
import { DeleteZoneModal } from "@/components/ZoneModals";
import ZonesTable, { DEFAULT_ZONE_COLUMNS, ZONE_COLUMNS } from "@/components/ZonesTable";
import { api, toQueryString } from "@/lib/api";
import { useFlash } from "@/lib/flash";
import { useDebounced, useHotkeys } from "@/lib/hooks";
import type { HostedZone, Page } from "@/lib/types";

function HostedZonesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { push: pushFlash } = useFlash();
  const searchRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const debouncedSearch = useDebounced(search);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [wrapLines, setWrapLines] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>(DEFAULT_ZONE_COLUMNS);

  const [data, setData] = useState<Page<HostedZone> | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useHotkeys(searchRef, { c: () => router.push("/hosted-zones/create") });

  useEffect(() => {
    const q = searchParams.get("search");
    if (q !== null) setSearch(q);
  }, [searchParams]);

  const loadZones = useCallback(async () => {
    setLoading(true);
    try {
      const query = toQueryString({ search: debouncedSearch, page, page_size: pageSize });
      setData(await api<Page<HostedZone>>(`/api/hosted-zones${query}`));
    } catch (e) {
      pushFlash("error", (e as Error).message, "Failed to load hosted zones");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page, pageSize, pushFlash]);

  useEffect(() => {
    loadZones();
  }, [loadZones]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, pageSize]);

  useEffect(() => {
    setSelectedIds([]);
  }, [page, debouncedSearch, pageSize]);

  const items = data?.items || [];
  const selectedZones = items.filter((zone) => selectedIds.includes(zone.id));
  const singleZone = selectedZones.length === 1 ? selectedZones[0] : null;
  const allSelected = items.length > 0 && items.every((zone) => selectedIds.includes(zone.id));
  const isFiltered = !!debouncedSearch;

  const toggleZone = (id: string) => {
    setSelectedIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  };

  const toggleAllZones = () => {
    setSelectedIds(allSelected ? [] : items.map((zone) => zone.id));
  };

  return (
    <>
      <section className="hosted-zone-list">
        <div className="hosted-zone-list-head">
          <div>
            <h1 className="page-title">
              Hosted zones <span className="count">({data?.total ?? 0})</span>{" "}
              <span className="info-link">Info</span>
            </h1>
            <div className="muted card-subtitle">
              Automatic mode is the current search behavior optimized for best filter results.{" "}
              <strong className="underline-text">To change modes go to settings.</strong>
            </div>
          </div>
          <div className="actions">
            <button
              type="button"
              className="btn btn-refresh"
              onClick={() => {
                setSelectedIds([]);
                loadZones();
              }}
              aria-label="Refresh hosted zones"
            >
              <Icon name="refresh" size={14} />
            </button>
            <button
              type="button"
              className="btn"
              disabled={!singleZone}
              onClick={() => singleZone && router.push(`/hosted-zones/${singleZone.id}`)}
            >
              View details
            </button>
            <button
              type="button"
              className="btn"
              disabled={!singleZone}
              onClick={() => singleZone && router.push(`/hosted-zones/${singleZone.id}/edit`)}
            >
              Edit
            </button>
            <button type="button" className="btn" disabled>
              Manage tier <Icon name="chevDown" size={12} />
            </button>
            <button
              type="button"
              className="btn"
              disabled={selectedZones.length === 0}
              onClick={() => setDeleteOpen(true)}
            >
              Delete
            </button>
            <Link href="/hosted-zones/create" className="btn btn-primary">
              Create hosted zone
            </Link>
          </div>
        </div>

        <div className="toolbar">
          <div className="row toolbar-filters">
            <SearchBox
              inputRef={searchRef}
              value={search}
              onChange={setSearch}
              placeholder="Filter records by property or value"
            />
          </div>
          <Pagination
            page={page}
            pageSize={pageSize}
            total={data?.total ?? 0}
            onPage={setPage}
            onPageSize={setPageSize}
            columns={ZONE_COLUMNS}
            visibleColumns={visibleColumns}
            wrapLines={wrapLines}
            onConfirmPreferences={(prefs) => {
              setPageSize(prefs.pageSize);
              setWrapLines(prefs.wrapLines);
              setVisibleColumns(prefs.visibleColumns);
            }}
          />
        </div>

        <ZonesTable
          zones={data?.items}
          loading={loading}
          filtered={isFiltered}
          selectedIds={selectedIds}
          allSelected={allSelected}
          onToggle={toggleZone}
          onToggleAll={toggleAllZones}
          onClearFilters={() => setSearch("")}
          visibleColumns={visibleColumns}
          wrapLines={wrapLines}
        />
      </section>

      {deleteOpen && selectedZones.length > 0 && (
        <DeleteZoneModal
          zones={selectedZones}
          onClose={() => setDeleteOpen(false)}
          onDeleted={(count) => {
            setDeleteOpen(false);
            setSelectedIds([]);
            pushFlash(
              "success",
              count === 1
                ? `Successfully deleted hosted zone ${selectedZones[0].name}.`
                : `Successfully deleted ${count} hosted zones.`
            );
            loadZones();
          }}
        />
      )}
    </>
  );
}

export default function HostedZonesPage() {
  return (
    <Suspense
      fallback={
        <div className="empty">
          <Spinner />
        </div>
      }
    >
      <HostedZonesContent />
    </Suspense>
  );
}
