"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import type { DnsRecord } from "@/lib/types";
import Alert from "./Alert";
import Modal from "./Modal";

interface DeleteRecordsModalProps {
  zoneId: string;
  records: DnsRecord[];
  onClose: () => void;
  onDeleted: (count: number) => void;
}

export default function DeleteRecordsModal({ zoneId, records, onClose, onDeleted }: DeleteRecordsModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const many = records.length > 1;
  // The server would skip these anyway, but it's clearer to stop the user up front.
  const includesDefaultRecords = records.some((record) => record.is_default);

  const deleteRecords = async () => {
    setDeleting(true);
    try {
      const result = await api<{ deleted: number }>(`/api/hosted-zones/${zoneId}/records/bulk-delete`, {
        method: "POST",
        body: { ids: records.map((record) => record.id) },
      });
      onDeleted(result.deleted);
    } catch (e) {
      setError((e as Error).message);
      setDeleting(false);
    }
  };

  const footer = (
    <>
      <button type="button" className="btn" onClick={onClose}>
        Cancel
      </button>
      <button
        type="button"
        className="btn btn-primary"
        onClick={deleteRecords}
        disabled={deleting || includesDefaultRecords}
      >
        Delete
      </button>
    </>
  );

  return (
    <Modal title={many ? `Delete ${records.length} records?` : "Delete record?"} onClose={onClose} footer={footer}>
      {error && <Alert>{error}</Alert>}
      {includesDefaultRecords && (
        <Alert>
          The default NS and SOA records of a hosted zone can&apos;t be deleted. Deselect them to continue.
        </Alert>
      )}
      <p>The following {many ? "records are" : "record is"} permanently deleted:</p>
      <ul>
        {records.map((record) => (
          <li key={record.id}>
            <b>{record.name}</b> ({record.type})
          </li>
        ))}
      </ul>
    </Modal>
  );
}
