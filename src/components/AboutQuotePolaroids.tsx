import { useEffect, useRef, useSyncExternalStore, type CSSProperties } from "react";
import { animate, useReducedMotion } from "motion/react";
import { cn } from "../lib/cn";
import { Media } from "../lib/Media";
import { usePreloadSectionImages } from "../lib/kitMotion";
import { cssUrl, PebbleOverlay, TEXTURES } from "./PebbleTexture";

export interface PolaroidQuoteItem {
  imageSrc: string;
  imageAlt?: string;
}

const DESKTOP_MQ = "(min-width: 880px)";
const POLAROID_ROTATIONS = [-4, 2, -2];
const POLAROID_SHIFTS_X = [-3, 4, -1];
const DEFAULT_LEAD_SVH = 150;
const HOLD_SVH = 236;
const START_ZOOM = 14;
const SETTLE_Y_FACTOR = -5.3;
const DOT_RADIUS_SCALE = 0.2;
const DOT_IN_END = 0.74;
const TEXT_REVEAL_START = 0.74;
const DOT_JITTER = 0.1;

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const easeOutQuad = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : 1 - (1 - v) * (1 - v));

const subscribeDesktop = (cb: () => void) => {
  const mq = window.matchMedia(DESKTOP_MQ);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

const useIsDesktop = () =>
  useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP_MQ).matches,
    () => true
  );

const splitQuoteLines = (text: string, targetLines: number): string[] => {
  const words = text.trim().split(/\s+/);
  if (words.length < targetLines * 2) return [words.join(" ")];
  const avgLen = text.length / targetLines;
  const lines: string[] = [];
  let current: string[] = [];
  words.forEach((word) => {
    const joined = [...current, word].join(" ");
    if (current.length && lines.length < targetLines - 1 && joined.length > avgLen + word.length / 2) {
      lines.push(current.join(" "));
      current = [word];
    } else {
      current.push(word);
    }
  });
  lines.push(current.join(" "));
  return lines;
};

function QuoteMarksSvg({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 116 42"
      style={style}
      className={cn(
        "fill-[color-mix(in_srgb,var(--muted-foreground)_60%,var(--background))]",
        className
      )}
    >
      <path d="M46.1385 8.06617C43.7725 8.92656 41.8364 10.4322 40.3307 12.5832C38.8251 14.7342 38.0722 17.8531 38.0722 21.94V24.0372H45.6545V41.7827H28.7155V22.5853C28.7155 15.487 30.3287 10.0558 33.5552 6.29162C36.8892 2.5274 41.0837 0.430196 46.1385 0V8.06617ZM17.4228 8.06617C15.0567 8.92656 13.1209 10.4322 11.6152 12.5832C10.1095 14.7342 9.35668 17.8531 9.35668 21.94V24.0372H16.9389V41.7827H0V22.5853C0 15.487 1.6132 10.0558 4.83966 6.29162C8.17368 2.5274 12.368 0.430196 17.4228 0V8.06617Z" />
      <path d="M69.6072 33.717C71.9733 32.8566 73.9094 31.351 75.415 29.2C76.9207 27.049 77.6736 23.9301 77.6736 19.8432V17.746H70.0913V0.000454978H87.0302V19.1979C87.0302 26.2962 85.417 31.7274 82.1906 35.4916C78.8566 39.2558 74.662 41.353 69.6072 41.7832V33.717ZM98.323 33.717C100.689 32.8566 102.625 31.351 104.131 29.2C105.636 27.049 106.389 23.9301 106.389 19.8432V17.746H98.8069V0.000454978H115.746V19.1979C115.746 26.2962 114.133 31.7274 110.906 35.4916C107.572 39.2558 103.378 41.353 98.323 41.7832V33.717Z" />
    </svg>
  );
}

function PolaroidCard({
  item,
  className,
}: {
  item: PolaroidQuoteItem;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-[4px] bg-[linear-gradient(175deg,var(--paper)_0%,var(--paper-shade)_100%)] shadow-[0_30px_80px_rgba(0,0,0,0.45)]",
        className
      )}
    >
      <div className="relative aspect-[409/564] w-full overflow-hidden">
        <Media
          src={item.imageSrc}
          alt={item.imageAlt ?? ""}
          loading="lazy"
          sizes="(min-width: 880px) 26vw, 60vw"
          className="size-full object-cover"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-multiply"
          style={{
            backgroundImage: cssUrl(TEXTURES.paper),
            backgroundSize: "40%",
            backgroundRepeat: "repeat",
          }}
        />
      </div>
    </div>
  );
}

interface TextDot {
  line: number;
  nx: number;
  ny: number;
  base: number;
  rnd: number;
}

const sampleQuoteDots = (lineEls: HTMLElement[], stepPx: number): TextDot[] => {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];

  const rects = lineEls.map((el) => el.getBoundingClientRect());
  const valid = rects.filter((r) => r.width > 2 && r.height > 2);
  if (!valid.length) return [];

  const minLeft = Math.min(...valid.map((r) => r.left));
  const totalWidth = Math.max(1, Math.max(...valid.map((r) => r.right)) - minLeft);
  const dots: TextDot[] = [];

  lineEls.forEach((lineEl, lineIdx) => {
    const rect = rects[lineIdx];
    if (rect.width < 2 || rect.height < 2) return;

    const lineStartFrac = (rect.left - minLeft) / totalWidth;
    const lineWidthFrac = rect.width / totalWidth;
    const style = getComputedStyle(lineEl);
    const scale = 200 / rect.height;
    const cw = Math.max(2, Math.round(rect.width * scale));
    canvas.width = cw;
    canvas.height = 312;

    const probe = document.createElement("div");
    probe.style.cssText = "display:inline-block;width:0;height:0;overflow:hidden";
    lineEl.appendChild(probe);
    const baselineY = probe.getBoundingClientRect().bottom - rect.top;
    lineEl.removeChild(probe);

    ctx.clearRect(0, 0, cw, 312);
    ctx.font = `${style.fontWeight} ${(parseFloat(style.fontSize) || rect.height) * scale}px ${
      style.fontFamily
    }`;
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "white";

    const rawText =
      style.textTransform === "uppercase"
        ? (lineEl.textContent ?? "").trim().toUpperCase()
        : (lineEl.textContent ?? "").trim();
    const measuredW = ctx.measureText(rawText).width || cw;

    ctx.save();
    ctx.translate(0, baselineY * scale + 56);
    ctx.scale(cw / measuredW, 1);
    ctx.fillText(rawText, 0, 0);
    ctx.restore();

    const pixels = ctx.getImageData(0, 0, cw, 312).data;
    for (let y = stepPx / 2; y < 312; y += stepPx) {
      for (let x = stepPx / 2; x < cw; x += stepPx) {
        const alpha = pixels[(Math.round(y) * cw + Math.round(x)) * 4 + 3] ?? 0;
        if (alpha <= 110) continue;
        const nx = x / cw;
        const rndRaw = (43758.5453 * Math.sin(12.9898 * x + 78.233 * y + 37 * lineIdx)) % 1;
        dots.push({
          line: lineIdx,
          nx,
          ny: (y - 56) / 200,
          base: 1 - (lineStartFrac + nx * lineWidthFrac),
          rnd: (rndRaw + 1) % 1,
        });
      }
    }
  });

  return dots;
};

function DesktopQuotePolaroids({
  title,
  description,
  items,
  overlap,
}: {
  title: string;
  description: string;
  items: PolaroidQuoteItem[];
  overlap: number;
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const fieldBgRef = useRef<HTMLDivElement>(null);
  const settleBgRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const centerWrapRef = useRef<HTMLDivElement>(null);
  const quoteBoxRef = useRef<HTMLDivElement>(null);
  const marksRef = useRef<HTMLDivElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const photoRefs = useRef<(HTMLDivElement | null)[]>([]);

  const reducedMotion = Boolean(useReducedMotion());
  const lines = splitQuoteLines(title, 3);
  const leadSvh = overlap || DEFAULT_LEAD_SVH;

  useEffect(() => {
    const outer = outerRef.current;
    const sticky = stickyRef.current;
    const fieldBg = fieldBgRef.current;
    const settleBg = settleBgRef.current;
    const canvas = canvasRef.current;
    const centerWrap = centerWrapRef.current;
    const quoteBox = quoteBoxRef.current;
    const marks = marksRef.current;
    const desc = descRef.current;

    if (
      !outer ||
      !sticky ||
      !fieldBg ||
      !settleBg ||
      !canvas ||
      !centerWrap ||
      !quoteBox ||
      !marks ||
      !desc
    ) {
      return;
    }

    const ctx = canvas.getContext("2d");
    const lineEls = Array.from(quoteBox.querySelectorAll<HTMLElement>("[data-quote-line]"));
    let dots: TextDot[] = [];
    let lineOffsets: { left: number; top: number; width: number; height: number }[] = [];
    let quoteHeight = 0;
    let quoteCenterOffsetX = 0;
    let quoteCenterOffsetY = 0;
    let dotColor = "rgb(176,168,157)";
    let dpr = 1;
    let canvasW = 0;
    let canvasH = 0;
    let dirtyCanvas = false;
    let rafId = 0;
    let slowFrames = 0;
    let lastTime = performance.now();
    let photoHeights: number[] = [];
    const cache = new Map<string, string>();

    const writeCached = (key: string, apply: (v: string) => void, val: string) => {
      if (cache.get(key) !== val) {
        cache.set(key, val);
        apply(val);
      }
    };

    const vu = () => Math.min(window.innerWidth / 100, window.innerHeight * 0.018);
    const svhUnit = () => Math.min(window.innerHeight / 100, 0.625 * vu());

    const syncCanvasSize = () => {
      const nextDpr = Math.min(slowFrames > 20 ? 1 : 2, window.devicePixelRatio || 1);
      const nextW = window.innerWidth;
      const nextH = sticky.offsetHeight || window.innerHeight;
      if (nextDpr !== dpr || nextW !== canvasW || nextH !== canvasH) {
        dpr = nextDpr;
        canvasW = nextW;
        canvasH = nextH;
        canvas.width = Math.round(nextW * dpr);
        canvas.height = Math.round(nextH * dpr);
        canvas.style.width = `${nextW}px`;
        canvas.style.height = `${nextH}px`;
        dirtyCanvas = true;
      }
    };

    const measure = () => {
      cache.clear();
      photoHeights = photoRefs.current.map((el) => el?.offsetHeight ?? 0);
      lineEls.forEach((el) => (el.style.clipPath = "none"));
      quoteBox.style.transform = "none";
      centerWrap.style.transform = "translate(-50%, -50%)";
      marks.style.transform = "none";
      desc.style.transform = "translateX(-50%)";

      const wrapRect = centerWrap.getBoundingClientRect();
      const quoteRect = quoteBox.getBoundingClientRect();
      quoteHeight = quoteRect.height;
      quoteCenterOffsetX = quoteRect.left + quoteRect.width / 2 - (wrapRect.left + wrapRect.width / 2);
      quoteCenterOffsetY = quoteRect.top + quoteRect.height / 2 - (wrapRect.top + wrapRect.height / 2);

      lineOffsets = lineEls.map((el) => {
        const r = el.getBoundingClientRect();
        return {
          left: r.left - quoteRect.left - quoteRect.width / 2,
          top: r.top - quoteRect.top - quoteRect.height / 2,
          width: r.width,
          height: r.height,
        };
      });

      dotColor = getComputedStyle(lineEls[0] ?? quoteBox).color || dotColor;
      dots = reducedMotion ? [] : sampleQuoteDots(lineEls, window.innerWidth < 880 ? 6.4 : 3.8);
    };

    const drawDots = (
      leadProgress: number,
      scaledBoxes: { left: number; top: number; width: number; height: number }[],
      lineReveals: number[]
    ) => {
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (dirtyCanvas) ctx.clearRect(0, 0, canvasW, canvasH);
      dirtyCanvas = false;
      if (leadProgress <= 0 || lineReveals.every((r) => r >= 1)) return;

      const dotPhase = Math.min(1, leadProgress / DOT_IN_END);
      const stepPx = window.innerWidth < 880 ? 6.4 : 3.8;
      const buckets: (Path2D | null)[] = Array(15).fill(null);

      for (const dot of dots) {
        const box = scaledBoxes[dot.line];
        if (!box || box.width < 1) continue;
        const appear = easeOutQuad(
          (dotPhase - (dot.base * (1 - DOT_JITTER) + dot.rnd * DOT_JITTER) * 0.91) / 0.09
        );
        if (appear <= 0) continue;
        const alphaIdx = Math.round(appear * (1 - clamp((lineReveals[dot.line] - dot.nx) / 0.05)) * 14);
        if (alphaIdx <= 0) continue;

        const cx = box.left + dot.nx * box.width;
        const cy = box.top + dot.ny * box.height;
        const radius = (box.height / 200) * stepPx * DOT_RADIUS_SCALE * appear;
        if (cx + radius < 0 || cx - radius > canvasW || cy + radius < 0 || cy - radius > canvasH) {
          continue;
        }
        let path = buckets[alphaIdx];
        if (!path) {
          path = new Path2D();
          buckets[alphaIdx] = path;
        }
        path.moveTo(cx + radius, cy);
        path.arc(cx, cy, radius, 0, Math.PI * 2);
      }

      ctx.fillStyle = dotColor;
      for (let i = 1; i <= 14; i++) {
        const path = buckets[i];
        if (path) {
          ctx.globalAlpha = i / 14;
          ctx.fill(path);
          dirtyCanvas = true;
        }
      }
      ctx.globalAlpha = 1;
    };

    const update = (now: number) => {
      rafId = 0;
      const dt = now - lastTime;
      lastTime = now;
      slowFrames = dt > 30 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      syncCanvasSize();

      const viewH = canvasH || window.innerHeight;
      const svh = viewH / 100;
      const outerRect = outer.getBoundingClientRect();
      const scrolled = -outerRect.top;
      if (outerRect.bottom < -viewH || outerRect.top > 2 * viewH) return;

      const leadP = clamp(scrolled / (leadSvh * svh));
      const holdP = clamp((scrolled - leadSvh * svh) / (HOLD_SVH * svh));
      const overScroll = Math.max(0, scrolled - (leadSvh + HOLD_SVH) * svh);

      writeCached(
        "field",
        (v) => (fieldBg.style.opacity = v),
        !overlap || scrolled >= leadSvh * svh ? clamp(1 - overScroll / viewH).toFixed(3) : "0"
      );
      writeCached(
        "fieldY",
        (v) => (fieldBg.style.transform = v),
        overScroll > 0 ? `translate3d(0,${Math.min(overScroll, viewH).toFixed(1)}px,0)` : "none"
      );
      writeCached(
        "settle",
        (v) => (settleBg.style.opacity = v),
        clamp((holdP - 82 / 212) / (130 / 212)).toFixed(3)
      );

      const zoomEase = reducedMotion ? 1 : easeOutQuad(leadP);
      const scale = START_ZOOM - (START_ZOOM - 1) * zoomEase;
      const shiftY = SETTLE_Y_FACTOR * zoomEase * svhUnit();

      writeCached(
        "wrap",
        (v) => (centerWrap.style.transform = v),
        `translate(-50%, calc(-50% + ${shiftY.toFixed(2)}px))`
      );

      const centerX = window.innerWidth / 2 + quoteCenterOffsetX;
      const centerY = viewH / 2 + shiftY + quoteCenterOffsetY;
      const scaledBoxes = lineOffsets.map((b) => ({
        left: centerX + b.left * scale,
        top: centerY + b.top * scale,
        width: b.width * scale,
        height: b.height * scale,
      }));

      const showQuote = leadP > TEXT_REVEAL_START;
      writeCached("vis", (v) => (quoteBox.style.visibility = v), showQuote ? "" : "hidden");
      writeCached(
        "scale",
        (v) => (quoteBox.style.transform = v),
        showQuote ? `scale(${scale.toFixed(4)})` : "none"
      );

      const spread = (quoteHeight * (scale - 1)) / 2;
      writeCached("marks", (v) => (marks.style.transform = v), `translateY(${(-spread).toFixed(1)}px)`);
      writeCached(
        "desc",
        (v) => (desc.style.transform = v),
        `translate(-50%, ${spread.toFixed(1)}px) scale(${scale.toFixed(4)})`
      );

      const descFadeOut = items.length ? clamp((holdP - 74 / 212) / (36 / 212)) : 0;
      writeCached(
        "descFade",
        (v) => (desc.style.opacity = v),
        (
          0.85 *
          clamp((leadP - TEXT_REVEAL_START) / (1 - TEXT_REVEAL_START)) *
          (1 - descFadeOut)
        ).toFixed(3)
      );

      const lineSpan = Math.max(0.0001, 0.92 - TEXT_REVEAL_START) / Math.max(1, lineEls.length);
      const lineReveals = lineEls.map((_, idx) =>
        reducedMotion
          ? Number(showQuote)
          : clamp((leadP - (TEXT_REVEAL_START + idx * lineSpan)) / lineSpan)
      );

      lineEls.forEach((el, idx) => {
        const r = lineReveals[idx];
        writeCached(
          `line${idx}`,
          (v) => (el.style.clipPath = v),
          r >= 1
            ? "none"
            : `polygon(0 -15%, ${(118 * r).toFixed(2)}% -15%, ${(118 * r - 18).toFixed(
                2
              )}% 115%, 0 115%)`
        );
      });

      if (!reducedMotion) {
        drawDots(leadP, scaledBoxes, lineReveals);
      }

      photoRefs.current.forEach((photoEl, idx) => {
        if (!photoEl) return;
        const startAt = (74 + 44 * idx) / 212;
        const enter = easeOutQuad(clamp((holdP - startAt) / (36 / 212)));
        const ph = photoHeights[idx] || 1;
        const dropPct = ((viewH / 2 + ph / 2) / ph) * 100 + 35;
        const rot = POLAROID_ROTATIONS[idx % POLAROID_ROTATIONS.length];
        writeCached(
          `photo${idx}`,
          (v) => (photoEl.style.transform = v),
          `translate(${POLAROID_SHIFTS_X[idx % POLAROID_SHIFTS_X.length]}%, ${(
            dropPct *
            (1 - enter)
          ).toFixed(2)}%) rotate(${(-2 * rot + 3 * rot * enter).toFixed(2)}deg)`
        );
        writeCached(
          `photoVis${idx}`,
          (v) => (photoEl.style.visibility = v),
          holdP > startAt ? "visible" : "hidden"
        );
      });
    };

    const schedule = () => {
      rafId ||= requestAnimationFrame(update);
    };

    const remeasure = () => {
      syncCanvasSize();
      measure();
      schedule();
    };

    remeasure();
    document.fonts?.ready.then(remeasure);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", remeasure);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", remeasure);
    };
  }, [reducedMotion, leadSvh, overlap, title, description, items.length]);

  return (
    <div
      ref={outerRef}
      className="pointer-events-none relative"
      style={
        {
          height: `${leadSvh + HOLD_SVH + 100}svh`,
          marginTop: overlap ? `-${overlap + 100}svh` : undefined,
          "--vu": "min(1vw, 1.8svh)",
        } as CSSProperties
      }
    >
      <div
        id="about"
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-[235svh]"
      />
      <div ref={stickyRef} className="sticky top-0 h-svh w-full">
        <div
          ref={fieldBgRef}
          aria-hidden="true"
          className="absolute inset-0"
          style={{ opacity: Number(!overlap) }}
        >
          <PebbleOverlay src={TEXTURES.grass} tile="170px" base="var(--fog)" />
          <div ref={settleBgRef} className="absolute inset-0 opacity-0">
            <PebbleOverlay base="var(--background)" />
          </div>
        </div>

        <div className="absolute inset-0 overflow-hidden">
          <canvas ref={canvasRef} aria-hidden="true" className="absolute left-0 top-0 z-10" />
          <h2 className="sr-only">{title}</h2>
          <p className="sr-only">{description}</p>

          <div
            ref={centerWrapRef}
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 z-[11] w-max text-center"
            style={{ transform: "translate(-50%, -50%)" }}
          >
            <div ref={marksRef}>
              <QuoteMarksSvg
                className="mx-auto h-auto"
                style={{ width: "clamp(60px, calc(7 * var(--vu)), 130px)" }}
              />
            </div>

            <div
              ref={quoteBoxRef}
              className="mt-[calc(48/14.4*var(--vu))] block whitespace-nowrap text-[length:calc(9.5*var(--vu))] uppercase leading-[0.92] tracking-[-0.015em] text-muted-foreground [font-family:var(--font-heading)] [font-weight:var(--heading-weight)]"
              style={{ visibility: reducedMotion ? undefined : "hidden" }}
            >
              {lines.map((line, idx) => (
                <div key={idx} data-quote-line className="mx-auto block w-max">
                  {line}
                </div>
              ))}
            </div>

            <p
              ref={descRef}
              className="absolute left-1/2 top-full mt-[calc(48/14.4*var(--vu))] w-max max-w-[min(30em,86vw)] origin-top text-balance text-[length:max(13px,calc(1.05*var(--vu)))] leading-[1.625] text-foreground"
              style={{
                opacity: reducedMotion ? 0.85 : 0,
                transform: "translateX(-50%)",
              }}
            >
              {description}
            </p>
          </div>

          <div className="absolute inset-0 z-20 grid place-items-center">
            {items.map((item, idx) => (
              <div
                key={idx}
                ref={(el) => {
                  photoRefs.current[idx] = el;
                }}
                className="pointer-events-auto relative col-start-1 row-start-1 w-[clamp(260px,calc(26*var(--vu)),620px)] will-change-transform"
                style={{ visibility: reducedMotion ? "visible" : "hidden" }}
              >
                <PolaroidCard item={item} className="p-[12px]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MobileQuotePolaroids({
  title,
  description,
  items,
  pageTexture,
}: {
  title: string;
  description: string;
  items: PolaroidQuoteItem[];
  pageTexture: boolean;
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const litRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dimRefs = useRef<(HTMLDivElement | null)[]>([]);
  const photoRefs = useRef<(HTMLDivElement | null)[]>([]);

  const reducedMotion = Boolean(useReducedMotion());
  const lines = splitQuoteLines(title, 3);

  useEffect(() => {
    const outer = outerRef.current;
    const sticky = stickyRef.current;
    const wrap = wrapRef.current;
    const desc = descRef.current;
    if (!outer || !sticky || !wrap || !desc) return;

    let rafId = 0;
    let activeReveal = false;
    let anims: { stop: () => void }[] = [];

    const applyLine = (idx: number, p: number) => {
      const lit = litRefs.current[idx];
      const dim = dimRefs.current[idx];
      if (lit) {
        lit.style.clipPath =
          p >= 1
            ? "none"
            : `polygon(0 -15%, ${(118 * p).toFixed(2)}% -15%, ${(118 * p - 18).toFixed(
                2
              )}% 115%, 0 115%)`;
      }
      if (dim) {
        dim.style.opacity = p >= 1 ? "0" : "0.3";
      }
    };

    const setRevealed = (next: boolean) => {
      if (next === activeReveal) return;
      activeReveal = next;
      anims.forEach((a) => a.stop());
      anims = [];
      if (!next) {
        lines.forEach((_, idx) => applyLine(idx, 0));
        desc.style.opacity = "0";
        return;
      }
      lines.forEach((_, idx) =>
        anims.push(
          animate(0, 1, {
            delay: 0.22 * idx,
            duration: reducedMotion ? 0 : 0.9,
            ease: [0.45, 0, 0.55, 1],
            onUpdate: (p) => applyLine(idx, p),
          })
        )
      );
      anims.push(
        animate(0, 0.85, {
          delay: reducedMotion ? 0 : 0.9,
          duration: reducedMotion ? 0 : 0.9,
          ease: [0.45, 0, 0.55, 1],
          onUpdate: (p) => (desc.style.opacity = p.toFixed(3)),
        })
      );
    };

    const update = () => {
      rafId = 0;
      const viewH = sticky.offsetHeight || window.innerHeight;
      const rect = outer.getBoundingClientRect();
      if (rect.bottom < -viewH || rect.top > 2 * viewH) return;

      const enter = clamp(1 - rect.top / viewH);
      const eased = reducedMotion ? 1 : 1 - (1 - enter) * (1 - enter);
      wrap.style.transform = `translate3d(0, ${(55 * (1 - eased)).toFixed(3)}%, 0) scale(${(
        1.25 -
        0.25 * eased
      ).toFixed(4)})`;
      setRevealed(enter >= 0.86);

      const fullP = clamp((viewH - rect.top) / Math.max(1, rect.height));
      photoRefs.current.forEach((photoEl, idx) => {
        if (!photoEl) return;
        const startAt = (126 + 44 * idx) / 300;
        const p = reducedMotion
          ? Number(fullP > startAt)
          : easeOutQuad(clamp((fullP - startAt) / (36 / 300)));
        const ph = photoEl.offsetHeight || 1;
        const dropPct = ((viewH / 2 + ph / 2) / ph) * 100 + 35;
        const rot = POLAROID_ROTATIONS[idx % POLAROID_ROTATIONS.length];
        photoEl.style.transform = `translate(${
          POLAROID_SHIFTS_X[idx % POLAROID_SHIFTS_X.length]
        }%, ${(dropPct * (1 - p)).toFixed(2)}%) rotate(${(-2 * rot + 3 * rot * p).toFixed(2)}deg)`;
        photoEl.style.visibility = fullP > startAt ? "visible" : "hidden";
      });
    };

    const schedule = () => {
      rafId ||= requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    return () => {
      cancelAnimationFrame(rafId);
      anims.forEach((a) => a.stop());
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [reducedMotion, lines.length, items.length]);

  return (
    <div ref={outerRef} className={cn("relative h-[300lvh]", !pageTexture && "bg-background")}>
      <div
        id="about"
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-[15lvh]"
      />
      <div
        ref={stickyRef}
        className="sticky top-0 h-lvh w-full overflow-hidden"
        style={{ "--pu": "min(1vw, calc(0.5 * max(1lvh, 6.4px)))" } as CSSProperties}
      >
        {!pageTexture && <PebbleOverlay base="var(--background)" />}
        <h2 className="sr-only">{title}</h2>
        <p className="sr-only">{description}</p>

        <div aria-hidden="true" className="absolute inset-0 z-10 grid place-items-center">
          <div ref={wrapRef} className="w-max text-center will-change-transform">
            <QuoteMarksSvg
              className="mx-auto h-auto"
              style={{ width: "clamp(60px, 7vw, 130px)" }}
            />
            <div className="mt-10 block whitespace-nowrap text-[length:min(calc(19*var(--pu)),16.5vw)] uppercase leading-[0.92] tracking-[-0.015em] text-muted-foreground [font-family:var(--font-heading)] [font-weight:var(--heading-weight)]">
              {lines.map((line, idx) => (
                <div key={idx} className="relative mx-auto block w-max">
                  <div
                    ref={(el) => {
                      dimRefs.current[idx] = el;
                    }}
                    className="pointer-events-none absolute inset-0 select-none opacity-30"
                  >
                    {line}
                  </div>
                  <div
                    ref={(el) => {
                      litRefs.current[idx] = el;
                    }}
                    className="relative block"
                    style={{ clipPath: "polygon(0 -15%, 0% -15%, -18% 115%, 0 115%)" }}
                  >
                    {line}
                  </div>
                </div>
              ))}
            </div>
            <p
              ref={descRef}
              className="mx-auto mt-10 max-w-[min(30em,86vw)] whitespace-normal text-[length:0.9375rem] leading-relaxed text-foreground opacity-0"
            >
              {description}
            </p>
          </div>
        </div>

        <div className="absolute inset-0 z-20 grid place-items-center">
          {items.map((item, idx) => (
            <div
              key={idx}
              ref={(el) => {
                photoRefs.current[idx] = el;
              }}
              className="pointer-events-auto relative col-start-1 row-start-1 w-[min(260px,calc(66.67*var(--pu)))] will-change-transform"
              style={{ visibility: "hidden" }}
            >
              <PolaroidCard item={item} className="p-[7px] pb-[11px]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export interface AboutQuotePolaroidsProps {
  title?: string;
  description?: string;
  items?: PolaroidQuoteItem[];
  overlap?: number;
  pageTexture?: boolean;
  ariaLabel?: string;
  className?: string;
}

export default function AboutQuotePolaroids({
  title = "",
  description = "",
  items = [],
  overlap = 0,
  pageTexture = false,
  ariaLabel,
  className,
}: AboutQuotePolaroidsProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const isDesktop = useIsDesktop();
  usePreloadSectionImages(sectionRef, "150%");

  return (
    <section
      ref={sectionRef}
      data-scene
      aria-label={ariaLabel ?? title}
      className={cn(
        "relative z-[3] overflow-x-clip text-foreground lg:pointer-events-none",
        className
      )}
    >
      {isDesktop ? (
        <DesktopQuotePolaroids
          title={title}
          description={description}
          items={items}
          overlap={overlap}
        />
      ) : (
        <MobileQuotePolaroids
          title={title}
          description={description}
          items={items}
          pageTexture={pageTexture}
        />
      )}
    </section>
  );
}

