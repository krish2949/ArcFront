"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import Alert from "@/components/Alert";
import DeleteRecordsModal from "@/components/DeleteRecordsModal";
import RecordsPanel from "@/components/RecordsPanel";
import Spinner from "@/components/Spinner";
import ZoneDetailsCard from "@/components/ZoneDetailsCard";
import { DeleteZoneModal } from "@/components/ZoneModals";
import ZoneTagsPanel from "@/components/ZoneTagsPanel";
import { useFlash } from "@/lib/flash";
import { useHotkeys } from "@/lib/hooks";
import { useRecordList } from "@/lib/useRecordList";
import { useZone } from "@/lib/useZone";

type TabId = "records" | "recovery" | "dnssec" | "guardrails" | "history" | "protections" | "tags";
type ModalName = "deleteZone" | "deleteRecords";

export default function ZoneDetailPage() {
  const { zoneId } = useParams<{ zoneId: string }>();
  const router = useRouter();
  const flash = useFlash();
  const searchRef = useRef<HTMLInputElement>(null);

  const { zone, error: zoneError, reload: reloadZone } = useZone(zoneId);
  const records = useRecordList(zoneId);

  const [tab, setTab] = useState<TabId>("records");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [modal, setModal] = useState<ModalName | null>(null);

  useHotkeys(searchRef, { c: () => router.push(`/hosted-zones/${zoneId}/records/new`) });

  const closeModal = () => setModal(null);

  // Refresh the zone too so record_count stays in sync after deletes.
  const refreshAll = () => {
    reloadZone();
    records.refresh();
  };

  if (zoneError) {
    return (
      <>
        <Alert>{zoneError}</Alert>
        <Link href="/hosted-zones" className="btn">
          Back to hosted zones
        </Link>
      </>
    );
  }
  if (!zone) {
    return (
      <div className="empty">
        <Spinner />
      </div>
    );
  }

  const tabs: { id: TabId; label: string }[] = [
    { id: "records", label: `Records (${zone.record_count})` },
    { id: "recovery", label: "Accelerated recovery" },
    { id: "dnssec", label: "DNSSEC signing" },
    { id: "guardrails", label: "Change guardrails" },
    { id: "history", label: "Change history" },
    { id: "protections", label: "Record protections" },
    { id: "tags", label: `Hosted zone tags (${zone.tags.length})` },
  ];

  const currentTabLabel = tabs.find((t) => t.id === tab)?.label || "Feature";

  return (
    <>
      <div className="row page-header">
        <h1 className="page-title">
          <span>{zone.name}</span>
          <span className="console-badge">Standard</span>
          <span className="console-badge">{zone.is_private ? "Private" : "Public"}</span>
          <span className="info-link">Info</span>
        </h1>
        <div className="actions">
          <button type="button" className="btn">
            Upgrade to advanced
          </button>
          <button type="button" className="btn" onClick={() => setModal("deleteZone")}>
            Delete zone
          </button>
          <button type="button" className="btn">
            Test record
          </button>
          <button type="button" className="btn">
            Configure query logging
          </button>
        </div>
      </div>

      <ZoneDetailsCard zone={zone} open={detailsOpen} onToggle={() => setDetailsOpen(!detailsOpen)} />

      <div className="tabs" role="tablist">
        {tabs.map(({ id, label }) => (
          <button
            type="button"
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={`tab ${tab === id ? "on" : ""}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "records" && (
        <RecordsPanel
          zone={zone}
          list={records}
          searchInputRef={searchRef}
          onDeleteSelected={() => setModal("deleteRecords")}
        />
      )}
      {tab === "tags" && <ZoneTagsPanel tags={zone.tags} />}
      {tab !== "records" && tab !== "tags" && (
        <div className="card">
          <div className="empty">
            <h3>Coming soon</h3>
            <p>{currentTabLabel} isn&apos;t available in this Route 53 clone yet.</p>
          </div>
        </div>
      )}

      {modal === "deleteZone" && (
        <DeleteZoneModal
          zone={zone}
          onClose={closeModal}
          onDeleted={() => {
            flash.push("success", `Successfully deleted hosted zone ${zone.name}.`);
            router.push("/hosted-zones");
          }}
        />
      )}
      {modal === "deleteRecords" && (
        <DeleteRecordsModal
          zoneId={zone.id}
          records={records.selected}
          onClose={closeModal}
          onDeleted={(count) => {
            closeModal();
            flash.push("success", `Successfully deleted ${count} record${count === 1 ? "" : "s"}.`);
            refreshAll();
          }}
        />
      )}
    </>
  );
}
