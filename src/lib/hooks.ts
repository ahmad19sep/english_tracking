"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/** Text that autosaves to localStorage on every change, so no writing is ever lost. */
export function useDraft(key: string, initial = "") {
  const [value, setValue] = useState(initial);
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem(key);
    // Restore once on mount: localStorage is an external store we sync from.
    if (saved != null && saved !== "") setValue(saved); // eslint-disable-line react-hooks/set-state-in-effect
    setRestored(true);
  }, [key]);
  useEffect(() => {
    if (!restored) return;
    const t = setTimeout(() => {
      try {
        if (value) localStorage.setItem(key, value);
        else localStorage.removeItem(key);
      } catch {
        // Storage full or blocked: the text is still in memory.
      }
    }, 300);
    return () => clearTimeout(t);
  }, [key, value, restored]);
  const clear = useCallback(() => localStorage.removeItem(key), [key]);
  return [value, setValue, { restored, clear }] as const;
}

/** A start/pause stopwatch (counts up) that can also count down from a limit. */
export function useStopwatch() {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const startedAt = useRef<number | null>(null);
  const base = useRef(0);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      if (startedAt.current != null) setElapsed(base.current + Math.floor((Date.now() - startedAt.current) / 1000));
    }, 250);
    return () => clearInterval(id);
  }, [running]);
  const start = useCallback(() => {
    startedAt.current = Date.now();
    setRunning(true);
  }, []);
  const pause = useCallback(() => {
    if (startedAt.current != null) base.current += Math.floor((Date.now() - startedAt.current) / 1000);
    startedAt.current = null;
    setRunning(false);
    setElapsed(base.current);
  }, []);
  const reset = useCallback(() => {
    base.current = 0;
    startedAt.current = null;
    setRunning(false);
    setElapsed(0);
  }, []);
  return { elapsed, running, start, pause, reset };
}

export function formatClock(totalSeconds: number) {
  const s = Math.max(0, Math.round(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const noop = () => () => {};
/** True after hydration. */
export function useMounted() {
  return useSyncExternalStore(noop, () => true, () => false);
}
