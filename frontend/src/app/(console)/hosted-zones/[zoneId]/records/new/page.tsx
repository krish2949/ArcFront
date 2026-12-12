"use client";
import { useParams } from "next/navigation";
import Alert from "@/components/Alert";
import RecordForm from "@/components/RecordForm";
import Spinner from "@/components/Spinner";
import { useZone } from "@/lib/useZone";

export default function NewRecordPage() {
  const { zoneId } = useParams<{ zoneId: string }>();
  const { zone, error } = useZone(zoneId);

  if (error) return <Alert>{error}</Alert>;
  if (!zone) {
    return (
      <div className="empty">
        <Spinner />
      </div>
    );
  }
  return <RecordForm zone={zone} />;
}
