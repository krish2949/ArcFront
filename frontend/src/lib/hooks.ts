import { useEffect, useRef, useState } from "react";

/** Returns `value` once it has stopped changing for `delay` ms. Handy for search boxes. */
export function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

/** Calls `onOutside` whenever the user presses the mouse outside of `ref`'s element. */
export function useClickOutside(ref: React.RefObject<HTMLElement>, onOutside: () => void) {
  useEffect(() => {
    const handleMouseDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onOutside();
    };
    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [ref, onOutside]);
}

/**
 * Keyboard shortcuts for list pages. "/" focuses the filter input and any extra
 * single-key shortcuts can be passed in `shortcuts` (e.g. { c: createThing }).
 * Ignored while typing in a form field or when a modifier key is held.
 */
export function useHotkeys(
  focusRef: React.RefObject<HTMLInputElement>,
  shortcuts: Record<string, () => void> = {}
) {
  // Keep the latest shortcuts in a ref so the listener doesn't need to be re-attached every render.
  const shortcutsRef = useRef(shortcuts);
  shortcutsRef.current = shortcuts;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const isTyping = ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
      if (isTyping || event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === "/") {
        event.preventDefault();
        focusRef.current?.focus();
      } else if (shortcutsRef.current[event.key]) {
        event.preventDefault();
        shortcutsRef.current[event.key]();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [focusRef]);
}
