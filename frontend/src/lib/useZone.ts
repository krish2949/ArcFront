import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import { useZoneBreadcrumb } from "./breadcrumbs";
import type { HostedZone } from "./types";

/** Loads one hosted zone and exposes `reload` for after something changed it. */
export function useZone(zoneId: string) {
  const [zone, setZone] = useState<HostedZone | null>(null);
  const [error, setError] = useState("");
  const { setZoneCrumb } = useZoneBreadcrumb();

  const reload = useCallback(async () => {
    try {
      const loaded = await api<HostedZone>(`/api/hosted-zones/${zoneId}`);
      setZone(loaded);
      setZoneCrumb({ zoneId: loaded.id, zoneName: loaded.name });
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [zoneId, setZoneCrumb]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { zone, setZone, error, reload };
}
