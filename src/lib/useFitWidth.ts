import { useLayoutEffect, type RefObject } from "react";

export const useFitWidth = (
  outerRef: RefObject<HTMLElement | null>,
  innerRef: RefObject<HTMLElement | null>,
  dep: unknown,
  enabled = true,
  maxScale = Infinity
) => {
  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!enabled || !outer || !inner) return;

    let rafId = 0;
    const fit = () => {
      outer.style.removeProperty("font-size");
      const style = getComputedStyle(outer);
      const maxFont = parseFloat(style.fontSize) * maxScale;
      const availWidth =
        outer.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      let currentSize = parseFloat(style.fontSize);

      for (let step = 0; step < 4; step++) {
        const innerW = inner.offsetWidth;
        if (!innerW || availWidth <= 0) return;
        const nextSize = Math.min(maxFont, (availWidth / innerW) * currentSize);
        if (Math.abs(nextSize / currentSize - 1) < 0.002) return;
        currentSize = nextSize;
        outer.style.fontSize = `${currentSize}px`;
      }
    };

    const scheduleFit = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(fit);
    };

    fit();
    const ro = new ResizeObserver(scheduleFit);
    ro.observe(outer);
    document.fonts?.ready.then(scheduleFit);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      outer.style.removeProperty("font-size");
    };
  }, [outerRef, innerRef, dep, enabled, maxScale]);
};

