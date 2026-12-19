"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** A message that clears itself after `ms` (toasts: 4 s; copy-button labels: 2 s). */
export function useFlash<T = string>(ms: number): [T | null, (v: T) => void] {
  const [value, setValue] = useState<T | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback(
    (v: T) => {
      setValue(v);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setValue(null), ms);
    },
    [ms],
  );
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return [value, show];
}
