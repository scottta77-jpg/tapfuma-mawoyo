import { useEffect, useState, type RefObject } from "react";

export const usePreloadSectionImages = (
  ref: RefObject<HTMLElement | null>,
  margin = "150%"
) => {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          el.querySelectorAll("img").forEach((img) => {
            if (img.loading === "lazy") {
              img.loading = "eager";
            }
          });
          observer.disconnect();
        }
      },
      { rootMargin: `${margin} 0px` }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, margin]);
};

export const useImageLoaded = (
  ref: RefObject<HTMLElement | null>,
  enabled = true,
  timeoutMs = 2500
) => {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!enabled || loaded) return;
    const el = ref.current;
    const img = el instanceof HTMLImageElement ? el : el?.querySelector("img");
    if (!img || img.complete) {
      setLoaded(true);
      return;
    }
    if (img.loading === "lazy") {
      img.setAttribute("loading", "eager");
    }
    const done = () => setLoaded(true);
    img.addEventListener("load", done);
    img.addEventListener("error", done);
    const timer = window.setTimeout(done, timeoutMs);
    return () => {
      img.removeEventListener("load", done);
      img.removeEventListener("error", done);
      window.clearTimeout(timer);
    };
  }, [ref, enabled, loaded, timeoutMs]);
  return loaded;
};

export interface KitMotionTokens {
  ease: [number, number, number, number];
  easeInOut: [number, number, number, number];
  fast: number;
  base: number;
  slow: number;
  distance: string;
}

const DEFAULT_TOKENS: KitMotionTokens = {
  ease: [0.22, 1, 0.36, 1],
  easeInOut: [0.65, 0, 0.35, 1],
  fast: 0.3,
  base: 0.7,
  slow: 1.2,
  distance: "24px",
};

const parseBezier = (
  raw: string,
  fallback: [number, number, number, number]
): [number, number, number, number] => {
  const match = raw.match(/cubic-bezier\(([^)]+)\)/);
  if (!match) return fallback;
  const nums = match[1].split(",").map((part) => Number(part.trim()));
  return nums.length === 4 && nums.every((n) => Number.isFinite(n))
    ? [nums[0], nums[1], nums[2], nums[3]]
    : fallback;
};

const parseSeconds = (raw: string, fallback: number): number => {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  const val = parseFloat(trimmed);
  if (!Number.isFinite(val)) return fallback;
  return trimmed.endsWith("ms") ? val / 1000 : val;
};

export const getKitMotion = (el?: Element): KitMotionTokens => {
  if (typeof window === "undefined") return DEFAULT_TOKENS;
  const style = getComputedStyle(el ?? document.documentElement);
  const prop = (name: string) => style.getPropertyValue(name);
  return {
    ease: parseBezier(prop("--ease-out"), DEFAULT_TOKENS.ease),
    easeInOut: parseBezier(prop("--ease-in-out"), DEFAULT_TOKENS.easeInOut),
    fast: parseSeconds(prop("--dur-fast"), DEFAULT_TOKENS.fast),
    base: parseSeconds(prop("--dur-base"), DEFAULT_TOKENS.base),
    slow: parseSeconds(prop("--dur-slow"), DEFAULT_TOKENS.slow),
    distance: prop("--reveal-distance").trim() || DEFAULT_TOKENS.distance,
  };
};

export const useKitMotion = (): KitMotionTokens => {
  const [tokens, setTokens] = useState<KitMotionTokens>(DEFAULT_TOKENS);
  useEffect(() => {
    setTokens(getKitMotion());
  }, []);
  return tokens;
};

export const clampRange = (start: number, end: number): [number, number] => {
  const safeEnd = Math.min(1, Math.max(0.001, end));
  return [Math.min(safeEnd - 0.001, Math.max(0, start)), safeEnd];
};

