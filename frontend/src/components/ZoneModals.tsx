"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import type { HostedZone } from "@/lib/types";
import Alert from "./Alert";
import Modal from "./Modal";

interface DeleteZoneModalProps {
  zone?: HostedZone;
  zones?: HostedZone[];
  onClose: () => void;
  onDeleted: (count: number) => void;
}

// Same safeguard as the real console: you have to type a word before the button enables.
const CONFIRM_WORD = "delete";

export function DeleteZoneModal({ zone, zones, onClose, onDeleted }: DeleteZoneModalProps) {
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const targets = zones ?? (zone ? [zone] : []);
  const many = targets.length > 1;
  const confirmed = confirmText === CONFIRM_WORD;

  const deleteZones = async () => {
    setDeleting(true);
    setError("");
    let deletedCount = 0;
    try {
      for (const item of targets) {
        await api(`/api/hosted-zones/${item.id}`, { method: "DELETE" });
        deletedCount++;
      }
      onDeleted(deletedCount);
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
      <button type="button" className="btn btn-primary" onClick={deleteZones} disabled={!confirmed || deleting}>
        Delete
      </button>
    </>
  );

  return (
    <Modal title={many ? `Delete ${targets.length} hosted zones` : "Delete hosted zone"} onClose={onClose} footer={footer}>
      {error && <Alert>{error}</Alert>}
      {many ? (
        <>
          <p>
            Are you sure you want to permanently delete these <b>{targets.length}</b> hosted zones? This
            can&apos;t be undone.
          </p>
          <ul>
            {targets.map((z) => (
              <li key={z.id}>
                <b>{z.name}</b>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>
          Are you sure you want to permanently delete the hosted zone <b>{targets[0]?.name}</b>? This
          can&apos;t be undone.
        </p>
      )}
      <p className="muted modal-note">
        A zone can only be deleted when it contains no records other than the default NS and SOA
        records.
      </p>
      <div className="field last">
        <label htmlFor="confirm">
          To confirm deletion, type <i>{CONFIRM_WORD}</i> in the field.
        </label>
        <input
          id="confirm"
          className="input"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder={CONFIRM_WORD}
          autoFocus
          onKeyDown={(e) => e.key === "Enter" && confirmed && deleteZones()}
        />
      </div>
    </Modal>
  );
}
