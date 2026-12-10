import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";

const noop = () => {};

interface WebildWindow extends Window {
  __webildPending?: number;
}

export const claimPending = (): (() => void) => {
  if (typeof window === "undefined") return noop;
  const win = window as WebildWindow;
  win.__webildPending = (win.__webildPending ?? 0) + 1;
  let active = true;
  return () => {
    if (active) {
      active = false;
      win.__webildPending = Math.max(0, (win.__webildPending ?? 1) - 1);
    }
  };
};

export function useViewportPending(ref: RefObject<HTMLElement | null>, enabled = true) {
  const releaseRef = useRef(noop);
  useLayoutEffect(() => {
    if (!enabled) return;
    const rect = ref?.current?.getBoundingClientRect();
    if (
      rect &&
      (rect.bottom <= 0 || rect.top >= window.innerHeight || rect.width === 0 || rect.height === 0)
    ) {
      return;
    }
    const release = claimPending();
    releaseRef.current = release;
    return release;
  }, [ref, enabled]);
  return useCallback(() => releaseRef.current(), []);
}

