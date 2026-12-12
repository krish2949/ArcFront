import { useCallback, useEffect, useState } from "react";
import { api, toQueryString } from "./api";
import { useFlash } from "./flash";
import { useDebounced } from "./hooks";
import type { DnsRecord, Page } from "./types";

/**
 * State behind the records table: filters, pagination, the current page of data
 * and which rows are selected. Lives in a hook so it survives switching tabs.
 */
export function useRecordList(zoneId: string) {
  const { push: pushFlash } = useFlash();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const [type, setType] = useState("all");
  const [routingPolicy, setRoutingPolicy] = useState("all");
  const [alias, setAlias] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [data, setData] = useState<Page<DnsRecord> | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<DnsRecord[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = toQueryString({
        search: debouncedSearch,
        type,
        routing_policy: routingPolicy,
        alias,
        page,
        page_size: pageSize,
      });
      setData(await api<Page<DnsRecord>>(`/api/hosted-zones/${zoneId}/records${query}`));
    } catch (e) {
      pushFlash("error", (e as Error).message, "Failed to load records");
    } finally {
      setLoading(false);
    }
  }, [zoneId, debouncedSearch, type, routingPolicy, alias, page, pageSize, pushFlash]);

  useEffect(() => {
    load();
  }, [load]);

  // A new filter or page size means the old page number may not exist any more.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, type, routingPolicy, alias, pageSize]);

  // Selection only makes sense for the rows currently on screen.
  useEffect(() => {
    setSelected([]);
  }, [page, debouncedSearch, type, routingPolicy, alias, pageSize]);

  const isFiltered = !!(debouncedSearch || type !== "all" || routingPolicy !== "all" || alias !== "all");

  const clearFilters = () => {
    setSearch("");
    setType("all");
    setRoutingPolicy("all");
    setAlias("all");
  };

  const isSelected = (record: DnsRecord) => selected.some((s) => s.id === record.id);

  const toggleSelected = (record: DnsRecord) => {
    setSelected((current) =>
      current.some((s) => s.id === record.id)
        ? current.filter((s) => s.id !== record.id)
        : [...current, record]
    );
  };

  const allSelected = !!data?.items.length && data.items.every(isSelected);

  const toggleAll = () => setSelected(allSelected ? [] : [...(data?.items || [])]);

  const refresh = () => {
    load();
    setSelected([]);
  };

  return {
    data,
    loading,
    selected,
    isSelected,
    toggleSelected,
    allSelected,
    toggleAll,
    refresh,
    isFiltered,
    clearFilters,
    search,
    setSearch,
    type,
    setType,
    routingPolicy,
    setRoutingPolicy,
    alias,
    setAlias,
    page,
    setPage,
    pageSize,
    setPageSize,
  };
}

export type RecordList = ReturnType<typeof useRecordList>;
