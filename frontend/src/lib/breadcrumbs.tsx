"use client";
import { createContext, useContext, useState } from "react";

interface ZoneCrumbState {
  zoneId: string;
  zoneName: string;
}

interface BreadcrumbContextValue {
  zoneCrumb: ZoneCrumbState | null;
  setZoneCrumb: (crumb: ZoneCrumbState | null) => void;
}

const BreadcrumbContext = createContext<BreadcrumbContextValue>({
  zoneCrumb: null,
  setZoneCrumb: () => {},
});

export function BreadcrumbProvider({ children }: { children: React.ReactNode }) {
  const [zoneCrumb, setZoneCrumb] = useState<ZoneCrumbState | null>(null);
  return <BreadcrumbContext.Provider value={{ zoneCrumb, setZoneCrumb }}>{children}</BreadcrumbContext.Provider>;
}

export function useZoneBreadcrumb() {
  return useContext(BreadcrumbContext);
}
