import { useEffect, useId, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Media } from "../lib/Media";
import { introSignal } from "../lib/introSignal";

export interface EmblemSegment {
  d: string;
  top: number;
  bottom: number;
  start: number;
}

const DEFAULT_EMBLEM: EmblemSegment[] = [
  {
    d: "M27.9271 35.2244L28.9161 42.818L18.486 35.4071L7.90283 42.9264L8.88835 35.3355L18.4858 28.5164L27.9271 35.2244Z",
    top: 28.5,
    bottom: 43,
    start: 0.06,
  },
  {
    d: "M15.4903 23.3423L0 34.2789L1.75369 20.6774L7.34806 16.7187L6.74483 23.1164L10.9979 20.1124L13.1327 3.79814L18.5 0L15.4903 23.3423Z",
    top: 0,
    bottom: 34.3,
    start: 0.4,
  },
  {
    d: "M23.8673 3.79814L26.0021 20.1124L30.2552 23.1164L29.6519 16.7187L35.2463 20.6774L37 34.2789L21.5097 23.3423L18.5 0L23.8673 3.79814Z",
    top: 0,
    bottom: 34.3,
    start: 0.66,
  },
];

const MONOGRAM_RING: EmblemSegment[] = [
  {
    d: "M1.5 21.5a17 17 0 1 0 34 0a17 17 0 1 0 -34 0Z M3 21.5a15.5 15.5 0 1 0 31 0a15.5 15.5 0 1 0 -31 0Z",
    top: 4.5,
    bottom: 38.5,
    start: 0,
  },
];

const DEFAULT_FILL_DURATION = 2.8;
const EXIT_WIPE_DURATION = 0.9;
const HERO_FINISH_HOLD = 0.35;
const WIPE_EASING = "cubic-bezier(0.65, 0.05, 0.36, 1)";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export interface LoaderEmblemFillProps {
  imageSrc?: string;
  imageAlt?: string;
  videoSrc?: string;
  introDelay?: number;
  fillDuration?: number;
  exit?: "wipe" | "hero";
  maxWait?: number;
  emblem?: EmblemSegment[];
  onComplete?: () => void;
  emblemClassName?: string;
  monogram?: string;
  label?: string;
}

export default function LoaderEmblemFill({
  imageSrc,
  imageAlt = "Tapfuma Mawoyo leading worship",
  videoSrc = "/media/tapfuma/hero-video.mp4",
  introDelay = 4.4,
  fillDuration = DEFAULT_FILL_DURATION,
  exit = "wipe",
  maxWait = 8,
  emblem = DEFAULT_EMBLEM,
  onComplete,
  emblemClassName = "w-[clamp(5rem,8.7vw,7.8rem)]",
  monogram,
  label,
}: LoaderEmblemFillProps) {
  const segments = monogram ? MONOGRAM_RING : emblem;
  const span = monogram ? 1 : 0.22;

  const progressBarRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const isHeroExit = exit === "hero";

  const [claimed] = useState(() =>
    !isHeroExit || typeof window === "undefined" || introSignal.isRevealed()
      ? false
      : (introSignal.claim(), true)
  );
  const [done, setDone] = useState(false);
  const onCompleteRef = useRef(onComplete);

  const outerPanelRef = useRef<HTMLDivElement>(null);
  const innerPanelRef = useRef<HTMLDivElement>(null);
  const videoOuterRef = useRef<HTMLDivElement>(null);
  const videoInnerRef = useRef<HTMLDivElement>(null);
  const videoScaleRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLParagraphElement>(null);
  const clipRectsRef = useRef<(SVGRectElement | null)[]>([]);
  const clipId = useId().replace(/:/g, "");

  const skip = Boolean(reducedMotion) || (isHeroExit && !claimed);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  });

  useEffect(() => {
    if (skip) {
      if (isHeroExit) introSignal.reveal();
      setDone(true);
      onCompleteRef.current?.();
      return;
    }

    const slideDist = window.innerWidth * 1.18;
    const animateWipe = (
      outer: HTMLDivElement | null,
      inner: HTMLDivElement | null,
      delaySec: number
    ) => [
      outer?.animate(
        [{ transform: "translate3d(0,0,0)" }, { transform: `translate3d(${slideDist}px,0,0)` }],
        {
          duration: EXIT_WIPE_DURATION * 1000,
          delay: delaySec * 1000,
          easing: WIPE_EASING,
          fill: "both",
        }
      ),
      inner?.animate(
        [{ transform: "translate3d(0,0,0)" }, { transform: `translate3d(${-slideDist}px,0,0)` }],
        {
          duration: EXIT_WIPE_DURATION * 1000,
          delay: delaySec * 1000,
          easing: WIPE_EASING,
          fill: "both",
        }
      ),
    ];

    const anims: (Animation | undefined)[] = isHeroExit
      ? []
      : [
          ...animateWipe(outerPanelRef.current, innerPanelRef.current, fillDuration),
          ...animateWipe(videoOuterRef.current, videoInnerRef.current, introDelay),
          videoScaleRef.current?.animate(
            [{ transform: "scale(1.12)" }, { transform: "scale(1)" }],
            {
              duration: (introDelay + EXIT_WIPE_DURATION - fillDuration) * 1000,
              delay: fillDuration * 1000,
              easing: "linear",
              fill: "both",
            }
          ),
        ];

    let heroReady = false;
    let exitStart = isHeroExit ? Infinity : fillDuration;
    const totalEnd = () => (isHeroExit ? exitStart + EXIT_WIPE_DURATION : introDelay + EXIT_WIPE_DURATION);
    const unsubscribeReady = isHeroExit
      ? introSignal.onReady(() => {
          heroReady = true;
        })
      : () => {};

    let rafId = 0;
    let prevPct = -1;
    const t0 = performance.now();

    const step = (now: number) => {
      const elapsed = (now - t0) / 1000;

      if (
        isHeroExit &&
        exitStart === Infinity &&
        elapsed >= fillDuration &&
        (heroReady || elapsed >= maxWait)
      ) {
        exitStart = elapsed + HERO_FINISH_HOLD;
        anims.push(...animateWipe(outerPanelRef.current, innerPanelRef.current, HERO_FINISH_HOLD));
      }

      if (isHeroExit && elapsed >= exitStart + EXIT_WIPE_DURATION * 0.3) {
        introSignal.reveal();
      }

      const cubic = clamp01(elapsed / fillDuration) ** 3;
      const progress = isHeroExit
        ? exitStart === Infinity
          ? cubic * 0.99
          : 0.99 + 0.01 * clamp01((elapsed - exitStart + HERO_FINISH_HOLD) / HERO_FINISH_HOLD)
        : cubic;

      const pct = Math.round(progress * 100);
      if (pct !== prevPct && pctRef.current) {
        pctRef.current.textContent = `${pct}%`;
        prevPct = pct;
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${progress})`;
        }
      }

      segments.forEach((seg, idx) => {
        const rect = clipRectsRef.current[idx];
        if (!rect) return;
        const local = clamp01((progress - seg.start) / span);
        const h = (seg.bottom - seg.top) * local;
        rect.setAttribute("y", String(seg.bottom - h));
        rect.setAttribute("height", String(h));
      });

      if (elapsed < totalEnd()) {
        rafId = requestAnimationFrame(step);
        return;
      }

      if (isHeroExit) introSignal.reveal();
      setDone(true);
      onCompleteRef.current?.();
    };

    rafId = requestAnimationFrame(step);
    return () => {
      unsubscribeReady();
      cancelAnimationFrame(rafId);
      anims.forEach((a) => a?.cancel());
    };
  }, [skip, isHeroExit, introDelay, fillDuration, maxWait, segments, span]);

  if (skip || done) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100000] overflow-hidden"
    >
      {!isHeroExit && (
        <div
          ref={videoOuterRef}
          className="absolute inset-y-0 left-[-18vw] w-[118vw] overflow-hidden bg-deep will-change-transform [clip-path:polygon(18vw_0,100%_0,100%_100%,0_100%)]"
        >
          <div
            ref={videoInnerRef}
            className="absolute inset-y-0 left-[18vw] w-screen overflow-hidden will-change-transform"
          >
            <div ref={videoScaleRef} className="absolute inset-0 will-change-transform">
              <Media
                src={videoSrc || imageSrc || ""}
                alt={imageAlt}
                loading="eager"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      )}
      <div
        ref={outerPanelRef}
        className="absolute inset-y-0 left-[-18vw] w-[118vw] bg-background will-change-transform [clip-path:polygon(18vw_0,100%_0,100%_100%,0_100%)]"
      >
        <div
          ref={innerPanelRef}
          className="absolute inset-y-0 left-[18vw] flex w-screen flex-col items-center justify-center will-change-transform"
        >
          <svg viewBox="0 0 37 43" className={`${emblemClassName} text-foreground`}>
            <defs>
              {segments.map((seg, idx) => (
                <clipPath key={idx} id={`${clipId}-p${idx}`}>
                  <rect
                    ref={(el) => {
                      clipRectsRef.current[idx] = el;
                    }}
                    x="0"
                    y={seg.bottom}
                    width="37"
                    height="0"
                  />
                </clipPath>
              ))}
            </defs>
            {segments.map((seg, idx) => (
              <path
                key={`dim-${idx}`}
                d={seg.d}
                fill="currentColor"
                fillRule="evenodd"
                opacity="0.22"
              />
            ))}
            {segments.map((seg, idx) => (
              <path
                key={`lit-${idx}`}
                d={seg.d}
                fill="currentColor"
                fillRule="evenodd"
                clipPath={`url(#${clipId}-p${idx})`}
              />
            ))}
            {monogram && (
              <>
                <text
                  x="18.5"
                  y="22.5"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="17"
                  fill="currentColor"
                  opacity="0.22"
                  style={{ fontFamily: "var(--font-heading)" }}
                >
                  {monogram.slice(0, 1).toUpperCase()}
                </text>
                <text
                  x="18.5"
                  y="22.5"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="17"
                  fill="currentColor"
                  clipPath={`url(#${clipId}-p0)`}
                  style={{ fontFamily: "var(--font-heading)" }}
                >
                  {monogram.slice(0, 1).toUpperCase()}
                </text>
              </>
            )}
          </svg>
          {label ? (
            <div className="mt-[1.75rem] flex w-[min(16rem,64vw)] flex-col gap-3">
              <div className="h-px w-full overflow-hidden bg-foreground/15">
                <div
                  ref={progressBarRef}
                  className="h-full w-full origin-left scale-x-0 bg-foreground"
                />
              </div>
              <div className="flex items-baseline justify-between gap-4 font-mono text-[length:var(--text-label)] uppercase leading-none tracking-[0.15em] text-muted-foreground">
                <p className="min-w-0 truncate">{label}</p>
                <p ref={pctRef} className="tabular-nums">
                  0%
                </p>
              </div>
            </div>
          ) : (
            <p
              ref={pctRef}
              className="mt-[1.25rem] pl-[0.15em] font-mono text-[length:var(--text-label)] leading-none tracking-[0.15em] text-muted-foreground"
            >
              0%
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

