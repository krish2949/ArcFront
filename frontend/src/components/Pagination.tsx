"use client";
import { useState } from "react";
import Icon from "./Icon";
import Modal from "./Modal";

const PAGE_SIZES = [10, 30, 50, 100];

const SEARCH_MODES = [
  {
    value: "automatic",
    label: "Automatic",
    desc: "The service chooses a filter mode based on the total number of items.",
  },
  {
    value: "full",
    label: "Full",
    desc: "All search filters are available, but search performance might be slower.",
  },
  {
    value: "fast",
    label: "Fast",
    desc: "Some advanced searches may not be available, but search performance will be faster.",
  },
] as const;

export interface ColumnPreference {
  id: string;
  label: string;
}

type PageItem = number | "ellipsis";

/** Page buttons to show: first, last, and the pages next to the current one, with "…" in the gaps. */
function buildPageItems(current: number, totalPages: number): PageItem[] {
  const items: PageItem[] = [];
  for (let n = 1; n <= totalPages; n++) {
    const isEdge = n === 1 || n === totalPages;
    const isNearCurrent = Math.abs(n - current) <= 1;
    if (isEdge || isNearCurrent) {
      items.push(n);
    } else if (items[items.length - 1] !== "ellipsis") {
      items.push("ellipsis");
    }
  }
  return items;
}

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  columns?: ColumnPreference[];
  visibleColumns?: Record<string, boolean>;
  wrapLines?: boolean;
  onConfirmPreferences?: (prefs: {
    pageSize: number;
    wrapLines: boolean;
    visibleColumns: Record<string, boolean>;
  }) => void;
}

export default function Pagination({
  page,
  pageSize,
  total,
  onPage,
  onPageSize,
  columns = [],
  visibleColumns = {},
  wrapLines = false,
  onConfirmPreferences,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [draftPageSize, setDraftPageSize] = useState(pageSize);
  const [draftWrapLines, setDraftWrapLines] = useState(wrapLines);
  const [searchMode, setSearchMode] = useState<"automatic" | "full" | "fast" | "">("");
  const [draftSearchMode, setDraftSearchMode] = useState<"automatic" | "full" | "fast" | "">("");
  const [draftColumns, setDraftColumns] = useState<Record<string, boolean>>(visibleColumns);

  const openPrefs = () => {
    setDraftPageSize(pageSize);
    setDraftWrapLines(wrapLines);
    setDraftSearchMode(searchMode);
    setDraftColumns({ ...visibleColumns });
    setPrefsOpen(true);
  };

  const confirmPrefs = () => {
    setSearchMode(draftSearchMode);
    if (onConfirmPreferences) {
      onConfirmPreferences({
        pageSize: draftPageSize,
        wrapLines: draftWrapLines,
        visibleColumns: draftColumns,
      });
    } else {
      onPageSize(draftPageSize);
    }
    setPrefsOpen(false);
  };

  const toggleColumn = (id: string) => {
    setDraftColumns((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <>
      <div className="pager">
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <Icon name="chevLeft" size={13} />
        </button>

        {buildPageItems(page, totalPages).map((item, index) =>
          item === "ellipsis" ? (
            <span key={`gap-${index}`} className="gap">
              …
            </span>
          ) : (
            <button
              type="button"
              key={item}
              className={item === page ? "cur" : ""}
              onClick={() => onPage(item)}
              aria-current={item === page ? "page" : undefined}
            >
              {item}
            </button>
          )
        )}

        <button type="button" disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Next page">
          <Icon name="chevRight" size={13} />
        </button>

        <span className="pager-sep" aria-hidden="true" />

        <button
          type="button"
          className="pager-gear"
          onClick={openPrefs}
          aria-label="Table preferences"
          aria-expanded={prefsOpen}
        >
          <Icon name="gear" size={16} />
        </button>
      </div>

      {prefsOpen && (
        <Modal
          title="Preferences"
          onClose={() => setPrefsOpen(false)}
          className="prefs-modal"
          footer={
            <>
              <button type="button" className="btn btn-cancel" onClick={() => setPrefsOpen(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={confirmPrefs}>
                Confirm
              </button>
            </>
          }
        >
          <div className="prefs-grid">
            <div className="prefs-left">
              <div className="prefs-group">
                <div className="prefs-heading">Page size</div>
                <div className="prefs-radios">
                  {PAGE_SIZES.map((size) => (
                    <label key={size} className="prefs-option">
                      <input
                        type="radio"
                        name="prefs-page-size"
                        checked={draftPageSize === size}
                        onChange={() => setDraftPageSize(size)}
                      />
                      <span>{size} items</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="prefs-group">
                <label className="prefs-option prefs-wrap-option">
                  <input
                    type="checkbox"
                    checked={draftWrapLines}
                    onChange={(e) => setDraftWrapLines(e.target.checked)}
                  />
                  <div>
                    <div className="prefs-option-title">Wrap lines</div>
                    <div className="prefs-option-desc">Check to see all the text and wrap the lines.</div>
                  </div>
                </label>
              </div>

              <div className="prefs-group last">
                <div className="prefs-heading">Search mode</div>
                <div className="prefs-radios">
                  {SEARCH_MODES.map((mode) => (
                    <label key={mode.value} className="prefs-option">
                      <input
                        type="radio"
                        name="prefs-search-mode"
                        checked={draftSearchMode === mode.value}
                        onChange={() => setDraftSearchMode(mode.value)}
                      />
                      <div>
                        <div className="prefs-option-title">{mode.label}</div>
                        <div className="prefs-option-desc">{mode.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="prefs-right">
              <div className="prefs-heading">Select visible columns</div>
              <div className="prefs-subhead">Properties</div>
              <div className="prefs-cols">
                {columns.map((col) => {
                  const checked = draftColumns[col.id] !== false;
                  return (
                    <div key={col.id} className="prefs-col-row">
                      <span>{col.label}</span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={checked}
                        aria-label={col.label}
                        className={`switch-pill ${checked ? "on" : ""}`}
                        onClick={() => toggleColumn(col.id)}
                      >
                        <span className="switch-knob" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
