"use client";
import { createContext, useCallback, useContext, useState } from "react";

export type FlashType = "success" | "error" | "info" | "warning";

export interface FlashItem {
  id: number;
  type: FlashType;
  header?: string;
  message: string;
}

interface FlashContextValue {
  items: FlashItem[];
  push: (type: FlashType, message: string, header?: string) => void;
  dismiss: (id: number) => void;
  clear: () => void;
}

const FlashContext = createContext<FlashContextValue | undefined>(undefined);

export function useFlash() {
  const context = useContext(FlashContext);
  if (!context) {
    throw new Error("useFlash must be used within a FlashProvider.");
  }
  return context;
}

const MAX_VISIBLE = 3;
const SUCCESS_AUTO_DISMISS_MS = 12_000;

let nextId = 1;

export function FlashProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<FlashItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (type: FlashType, message: string, header?: string) => {
      const id = nextId++;
      // keep the newest few so the bar doesn't grow forever
      setItems((current) => [...current.slice(-(MAX_VISIBLE - 1)), { id, type, message, header }]);

      // errors and warnings stay until someone closes them
      if (type === "success") setTimeout(() => dismiss(id), SUCCESS_AUTO_DISMISS_MS);
    },
    [dismiss]
  );

  const clear = useCallback(() => setItems([]), []);

  return (
    <FlashContext.Provider value={{ items, push, dismiss, clear }}>{children}</FlashContext.Provider>
  );
}
