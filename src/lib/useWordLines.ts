import { useLayoutEffect, useState, type RefObject } from "react";

export const useWordLines = (containerRef: RefObject<HTMLElement | null>, text: string) => {
  const [lines, setLines] = useState<number[]>([]);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let rafId = 0;
    let alive = true;

    const measure = () => {
      const next: number[] = [];
      let prevTop = NaN;
      let lineIdx = -1;
      el.querySelectorAll<HTMLElement>("[data-word]").forEach((word) => {
        if (lineIdx < 0 || Math.abs(word.offsetTop - prevTop) > 2) {
          lineIdx++;
          prevTop = word.offsetTop;
        }
        next.push(lineIdx);
      });
      setLines((prev) => (prev.join() === next.join() ? prev : next));
    };

    const schedule = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(measure);
    };

    measure();
    document.fonts.ready.then(() => alive && schedule());
    const ro = new ResizeObserver(schedule);
    ro.observe(el);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [containerRef, text]);

  return lines;
};

