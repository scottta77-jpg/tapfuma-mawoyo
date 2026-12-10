import { useEffect, useState } from "react";
import { ReactLenis, useLenis } from "lenis/react";
import type { LenisOptions } from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

function GsapLenisBridge() {
  const lenis = useLenis(ScrollTrigger.update);
  useEffect(() => {
    if (!lenis) return;
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
    };
  }, [lenis]);
  return null;
}

export interface SmoothScrollProps {
  syncGsap?: boolean;
  options?: LenisOptions;
}

export function SmoothScroll({ syncGsap = false, options }: SmoothScrollProps) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    setEnabled(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  if (!enabled) return null;

  if (syncGsap) {
    return (
      <>
        <ReactLenis root options={{ lerp: 0.1, anchors: true, ...options, autoRaf: false }} />
        <GsapLenisBridge />
      </>
    );
  }

  return <ReactLenis root options={{ lerp: 0.1, anchors: true, ...options }} />;
}

