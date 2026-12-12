"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Alert from "@/components/Alert";
import RecordForm from "@/components/RecordForm";
import Spinner from "@/components/Spinner";
import { api } from "@/lib/api";
import type { DnsRecord } from "@/lib/types";
import { useZone } from "@/lib/useZone";

export default function EditRecordPage() {
  const { zoneId, recordId } = useParams<{ zoneId: string; recordId: string }>();
  const { zone, error: zoneError } = useZone(zoneId);
  const [record, setRecord] = useState<DnsRecord | null>(null);
  const [recordError, setRecordError] = useState("");

  useEffect(() => {
    api<DnsRecord>(`/api/hosted-zones/${zoneId}/records/${recordId}`)
      .then(setRecord)
      .catch((e) => setRecordError(e.message));
  }, [zoneId, recordId]);

  const error = zoneError || recordError;
  if (error) return <Alert>{error}</Alert>;
  if (!zone || !record) {
    return (
      <div className="empty">
        <Spinner />
      </div>
    );
  }
  return <RecordForm zone={zone} record={record} />;
}
