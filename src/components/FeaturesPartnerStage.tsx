import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import useEmblaCarousel from "embla-carousel-react";
import { cn } from "../lib/cn";
import { resolveMediaSrc } from "../lib/mediaSrc";
import { clampRange, usePreloadSectionImages } from "../lib/kitMotion";
import { pebbleBgStyle, PebbleOverlay } from "./PebbleTexture";
import { useFitWidth } from "../lib/useFitWidth";

export interface PartnerImage {
  src: string;
  alt?: string;
}

export interface PartnerItem {
  id?: string;
  title: string;
  description: ReactNode;
  images: PartnerImage[];
  kind?: "cutout" | "pair";
  bleed?: boolean;
  float?: boolean;
  width?: number;
  shift?: [number, number];
}

export interface PartnerLogo {
  src: string;
  alt?: string;
}

const STAGE_TRANSITION_PAD = 0.15;
const COPY_TRANSITION_PAD = 0.08;
const INTRO_UNITS = 0.6;
const STEP_UNITS = 0.8;
const OUTRO_UNITS = 0.3;

const buildStageCurve = (idx: number, count: number) => {
  if (count === 1) {
    return { input: [0, 1], opacity: [1, 1], x: ["0vw", "0vw"] };
  }
  if (idx === 0) {
    return {
      input: [-1, 0, 1 - STAGE_TRANSITION_PAD, 1 + STAGE_TRANSITION_PAD],
      opacity: [1, 1, 1, 0],
      x: ["0vw", "0vw", "0vw", "-9vw"],
    };
  }
  if (idx === count - 1) {
    return {
      input: [idx - STAGE_TRANSITION_PAD, idx + STAGE_TRANSITION_PAD, count, count + 1],
      opacity: [0, 1, 1, 1],
      x: ["9vw", "0vw", "0vw", "0vw"],
    };
  }
  return {
    input: [
      idx - STAGE_TRANSITION_PAD,
      idx + STAGE_TRANSITION_PAD,
      idx + 1 - STAGE_TRANSITION_PAD,
      idx + 1 + STAGE_TRANSITION_PAD,
    ],
    opacity: [0, 1, 1, 0],
    x: ["9vw", "0vw", "0vw", "-9vw"],
  };
};

const buildActiveIndexCurve = (count: number) => {
  const input = [0];
  const output = [0];
  for (let i = 1; i < count; i++) {
    input.push(i - STAGE_TRANSITION_PAD, i + STAGE_TRANSITION_PAD);
    output.push(i - 1, i);
  }
  input.push(count);
  output.push(count - 1);
  return { input, output };
};

function FramedPhoto({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "absolute aspect-[4/5] h-full rounded-[2px] bg-primary p-[3%] shadow-[0_1.5rem_3rem_-0.75rem_color-mix(in_srgb,var(--deep)_80%,transparent)]",
        className
      )}
    >
      <img
        src={resolveMediaSrc(src)}
        alt={alt}
        loading="eager"
        decoding="async"
        className="h-full w-full rounded-[1px] object-cover"
      />
    </div>
  );
}

const buildCopyCurve = (idx: number, count: number) => {
  const input = [-1];
  const opacity = [Number(idx === 0)];
  const y = [idx === 0 ? "0px" : "12px"];

  for (let step = 1; step < count; step++) {
    input.push(step - COPY_TRANSITION_PAD, step, step + COPY_TRANSITION_PAD);
    if (idx === step - 1) {
      opacity.push(1, 0, 0);
      y.push("0px", "-12px", "-12px");
    } else if (idx === step) {
      opacity.push(0, 0, 1);
      y.push("12px", "12px", "0px");
    } else {
      const rest = idx > step ? "12px" : "-12px";
      opacity.push(0, 0, 0);
      y.push(rest, rest, rest);
    }
  }

  input.push(count + 1);
  opacity.push(Number(idx === count - 1));
  y.push(idx === count - 1 ? "0px" : "-12px");
  return { input, opacity, y };
};

const useAriaHiddenFromOpacity = <T extends HTMLElement>(opacityVal: MotionValue<number>) => {
  const ref = useRef<T>(null);
  const sync = (v: number) => {
    if (ref.current) {
      ref.current.setAttribute("aria-hidden", v < 0.1 ? "true" : "false");
    }
  };
  useMotionValueEvent(opacityVal, "change", sync);
  useLayoutEffect(() => sync(opacityVal.get()));
  return ref;
};

function DesktopStageMedia({
  item,
  index,
  count,
  step,
}: {
  item: PartnerItem;
  index: number;
  count: number;
  step: MotionValue<number>;
}) {
  const curve = buildStageCurve(index, count);
  const opacity = useTransform(step, curve.input, curve.opacity);
  const x = useTransform(step, curve.input, curve.x);
  const ref = useAriaHiddenFromOpacity<HTMLDivElement>(opacity);

  return (
    <motion.div
      ref={ref}
      style={{ opacity, x }}
      className="absolute inset-0 flex items-center justify-center"
    >
      {item.kind === "pair" ? (
        <div className="relative aspect-[4/5] h-[min(62svh,38vw)] -translate-x-[22%]">
          {item.images[1] && (
            <FramedPhoto
              src={item.images[1].src}
              alt={item.images[1].alt ?? ""}
              className="left-[62%] top-[11%] rotate-[3deg]"
            />
          )}
          {item.images[0] && (
            <FramedPhoto
              src={item.images[0].src}
              alt={item.images[0].alt ?? item.title}
              className="left-0 top-0 -rotate-[4deg]"
            />
          )}
        </div>
      ) : item.bleed ? (
        <img
          src={resolveMediaSrc(item.images[0]?.src ?? "")}
          alt={item.images[0]?.alt ?? item.title}
          loading="lazy"
          decoding="async"
          className="absolute bottom-[-16svh] left-1/2 h-[92svh] w-auto max-w-none -translate-x-1/2 object-contain"
        />
      ) : (
        <motion.img
          src={resolveMediaSrc(item.images[0]?.src ?? "")}
          alt={item.images[0]?.alt ?? item.title}
          loading="lazy"
          decoding="async"
          animate={item.float ? { y: [0, -6, 0], rotate: [0, 1, 0] } : undefined}
          transition={{ duration: 6, ease: "easeInOut", repeat: Infinity }}
          style={
            {
              "--w": `${item.width ?? 42}vw`,
              "--sx": `${item.shift?.[0] ?? 0}vw`,
              "--sy": `${item.shift?.[1] ?? 0}svh`,
            } as CSSProperties
          }
          className="h-auto w-[var(--w)] max-w-none shrink-0 object-contain [translate:var(--sx)_var(--sy)]"
        />
      )}
    </motion.div>
  );
}

function DesktopStageCopy({
  item,
  index,
  count,
  step,
}: {
  item: PartnerItem;
  index: number;
  count: number;
  step: MotionValue<number>;
}) {
  const curve = buildCopyCurve(index, count);
  const opacity = useTransform(step, curve.input, curve.opacity);
  const y = useTransform(step, curve.input, curve.y);
  const ref = useAriaHiddenFromOpacity<HTMLDivElement>(opacity);

  return (
    <motion.div
      ref={ref}
      style={{ opacity, y }}
      className="flex flex-col gap-[0.875rem] [grid-area:1/1]"
    >
      <h3 className="font-sans text-[1.25rem] font-[800] leading-[1.05] tracking-[-0.015em] text-foreground [overflow-wrap:anywhere]">
        {item.title}
      </h3>
      <div className="flex flex-col gap-[0.625rem] text-[length:var(--text-body)] leading-[1.45] text-foreground/75">
        {item.description}
      </div>
    </motion.div>
  );
}

function VerticalDot({ index, active }: { index: number; active: MotionValue<number> }) {
  const y = useTransform(active, (a) => `${Math.min(1, Math.max(0, index - a)) * 21}px`);
  return (
    <motion.div
      style={{ y }}
      className="size-[7px] shrink-0 rounded-full bg-foreground/35"
    />
  );
}

function VerticalProgressDots({
  count,
  active,
  step,
  progress = false,
  className,
}: {
  count: number;
  active: MotionValue<number>;
  step: MotionValue<number>;
  progress?: boolean;
  className?: string;
}) {
  const pillY = useTransform(active, (a) => `${a * 13}px`);
  const fillScaleY = useTransform([step, active], ([s, a]) =>
    Math.min(1, Math.max(0, Number(s) - Math.round(Number(a))))
  );

  return (
    <div
      aria-hidden="true"
      className={cn("relative flex flex-col gap-[6px] pb-[21px]", className)}
    >
      {Array.from({ length: count }, (_, idx) => (
        <VerticalDot key={idx} index={idx} active={active} />
      ))}
      {progress ? (
        <motion.div
          style={{ y: pillY }}
          className="absolute left-0 top-0 h-[28px] w-[7px] overflow-hidden rounded-full bg-foreground/30 ring-1 ring-foreground/40"
        >
          <motion.div
            style={{ scaleY: fillScaleY }}
            className="size-full origin-top rounded-full bg-foreground"
          />
        </motion.div>
      ) : (
        <motion.div
          style={{ y: pillY }}
          className="absolute left-0 top-0 h-[28px] w-[7px] rounded-full bg-foreground"
        />
      )}
    </div>
  );
}

function MobilePartnerMedia({ item }: { item: PartnerItem }) {
  if (item.kind === "pair") {
    return (
      <div className="relative aspect-[4/5] h-[88%] -translate-x-[24%]">
        {item.images[1] && (
          <FramedPhoto
            src={item.images[1].src}
            alt={item.images[1].alt ?? ""}
            className="left-[56%] top-[10%] rotate-[3deg]"
          />
        )}
        {item.images[0] && (
          <FramedPhoto
            src={item.images[0].src}
            alt={item.images[0].alt ?? item.title}
            className="left-0 top-0 -rotate-[4deg]"
          />
        )}
      </div>
    );
  }
  return (
    <img
      src={resolveMediaSrc(item.images[0]?.src ?? "")}
      alt={item.images[0]?.alt ?? item.title}
      loading="eager"
      decoding="async"
      style={{ "--w": `${item.width ?? 42}vw` } as CSSProperties}
      className={cn(
        "pointer-events-none max-w-none shrink-0 object-contain",
        item.bleed ? "h-full w-auto self-end object-bottom" : "h-auto w-[calc(var(--w)*1.85)]"
      )}
    />
  );
}

function MobilePartnerCarousel({
  title,
  items,
  button,
  pageTexture,
}: {
  title: string;
  items: PartnerItem[];
  button: { text: string; href: string };
  pageTexture: boolean;
}) {
  const outerHeadRef = useRef<HTMLHeadingElement>(null);
  const innerHeadRef = useRef<HTMLDivElement>(null);
  useFitWidth(outerHeadRef, innerHeadRef, title);

  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "center",
    containScroll: false,
    duration: 30,
  });
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setActiveIdx(emblaApi.selectedScrollSnap());
    onSelect();
    emblaApi.on("select", onSelect).on("reInit", onSelect);
    return () => {
      emblaApi.off("select", onSelect).off("reInit", onSelect);
    };
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    const resolveHashIndex = (hash: string): number | null => {
      if (!hash.startsWith("#")) return null;
      const clean = hash.slice(1);
      if (clean === "ventures") return 0;
      const idx = items.findIndex((it) => it.id === clean);
      return idx >= 0 ? idx : null;
    };
    const syncFromHash = (hash: string) => {
      const targetIdx = resolveHashIndex(hash);
      if (targetIdx !== null) {
        emblaApi.scrollTo(targetIdx);
      }
    };
    const onHashChange = () => syncFromHash(window.location.hash);
    const onDocClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      const href = link?.getAttribute("href");
      if (href && href.startsWith("#")) {
        syncFromHash(href);
      }
    };
    syncFromHash(window.location.hash);
    window.addEventListener("hashchange", onHashChange);
    document.addEventListener("click", onDocClick);
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      document.removeEventListener("click", onDocClick);
    };
  }, [emblaApi, items]);

  return (
    <div className="relative pb-[var(--section-space)] pt-[clamp(4.5rem,18vw,6rem)] lg:hidden">
      {!pageTexture && <PebbleOverlay base="var(--background)" />}
      <h2
        ref={outerHeadRef}
        style={{
          backgroundColor: "color-mix(in srgb, var(--fog) 70%, var(--accent))",
          maskImage: "linear-gradient(to bottom, black 10%, rgb(0 0 0 / 0.3) 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 10%, rgb(0 0 0 / 0.3) 100%)",
        }}
        className="relative mx-auto w-[var(--container)] bg-clip-text text-center text-[length:20vw] uppercase leading-[0.86] text-transparent [font-family:var(--font-heading)] [font-weight:var(--heading-weight)]"
      >
        <div ref={innerHeadRef} className="relative inline-block whitespace-nowrap">
          {title}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-clip-text text-transparent mix-blend-multiply"
            style={pebbleBgStyle()}
          >
            {title}
          </div>
        </div>
      </h2>

      <div ref={emblaRef} className="relative mt-[clamp(1.5rem,8vw,3rem)] overflow-hidden">
        <div className="flex">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="mr-3 flex w-[var(--container)] shrink-0 flex-col gap-[clamp(1rem,4vw,1.5rem)]"
            >
              <div className="flex h-[min(72vw,26rem)] items-center justify-center">
                <MobilePartnerMedia item={item} />
              </div>
              <div className="flex flex-1 flex-col gap-[0.875rem] rounded-[var(--radius-card)] bg-card/60 p-[1.25rem] backdrop-blur-md">
                <h3 className="font-sans text-[1.25rem] font-[800] leading-[1.05] tracking-[-0.015em] text-foreground [overflow-wrap:anywhere]">
                  {item.title}
                </h3>
                <div className="flex flex-col gap-[0.75rem] text-[length:var(--text-body)] leading-[1.6] text-foreground/75">
                  {item.description}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="relative mx-auto mt-[1.25rem] flex w-[var(--container)] items-center justify-between gap-4">
        <div className="flex items-center gap-[10px]">
          {items.map((item, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Show ${item.title}`}
              aria-current={activeIdx === idx ? "true" : undefined}
              onClick={() => emblaApi?.scrollTo(idx)}
              className={cn(
                "h-[7px] cursor-pointer rounded-full transition-[width,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
                activeIdx === idx ? "w-[34px] bg-foreground" : "w-[7px] bg-foreground/35"
              )}
            />
          ))}
        </div>
        <a href={button.href} className="btn-primary">
          <p className="btn-label">{button.text}</p>
        </a>
      </div>
    </div>
  );
}

export interface FeaturesPartnerStageProps {
  title?: string;
  items?: PartnerItem[];
  logos?: PartnerLogo[];
  button?: { text: string; href: string };
  handoff?: number;
  dotProgress?: boolean;
  pageTexture?: boolean;
  ariaLabel?: string;
  className?: string;
}

export default function FeaturesPartnerStage({
  title = "Ventures",
  items = [],
  logos = [],
  button = { text: "View all", href: "#ventures" },
  handoff = 0,
  dotProgress = false,
  pageTexture = false,
  ariaLabel,
  className,
}: FeaturesPartnerStageProps) {
  const sectionRef = useRef<HTMLElement>(null);
  usePreloadSectionImages(sectionRef, "200%");
  const headOuterRef = useRef<HTMLHeadingElement>(null);
  const headInnerRef = useRef<HTMLDivElement>(null);
  useFitWidth(headOuterRef, headInnerRef, title);

  const count = Math.max(1, items.length);
  const stageUnits = INTRO_UNITS + STEP_UNITS * count + OUTRO_UNITS;
  const introFrac = INTRO_UNITS / stageUnits;
  const stageSvh = stageUnits * 100;
  const totalTravelSvh = stageSvh + handoff;

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  const stageProgress = useTransform(scrollYProgress, (p) =>
    Math.min(1, (p * totalTravelSvh) / stageSvh)
  );
  const handoffProgress = useTransform(scrollYProgress, (p) =>
    handoff
      ? Math.min(1, Math.max(0, (p * totalTravelSvh - stageSvh) / Math.min(100, handoff)))
      : 0
  );

  const clipPath = useTransform(handoffProgress, (h) =>
    h <= 0
      ? "none"
      : `polygon(0% 0%, 100% 0%, 100% calc(100% - ${(h * 180).toFixed(
          2
        )}%), 0% calc(100% - ${(h * 120).toFixed(2)}%))`
  );
  const stageScale = useTransform(handoffProgress, (h) => 1 - 0.1 * h);

  const stepValue = useTransform(
    stageProgress,
    clampRange(introFrac, 1 - OUTRO_UNITS / stageUnits),
    [0, count]
  );
  const activeCurve = buildActiveIndexCurve(count);
  const activeDot = useTransform(stepValue, activeCurve.input, activeCurve.output);

  const { scrollYProgress: entryProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "start start"],
  });

  const headDropNum = useTransform(scrollYProgress, (p) => {
    const t = Math.min(1, (p * totalTravelSvh) / 30);
    return 15 * (1 - t) * (1 - t);
  });
  const headY = useTransform(headDropNum, (v) => `${v.toFixed(3)}svh`);
  const mediaY = useTransform([entryProgress, headDropNum], ([entry, drop]) => {
    const e = Number(entry);
    const d = Number(drop);
    return `${(
      d + (e < 1 ? 100 * (1 - (1.26 * e * e - 0.44 * e * e * e)) : (18 * d) / 15)
    ).toFixed(3)}svh`;
  });

  const [hudInStart, hudInEnd] = clampRange(introFrac * 0.45, introFrac);
  const hudOpacity = useTransform([stageProgress, handoffProgress], ([sp, hp]) => {
    const s = Number(sp);
    const h = Number(hp);
    return (
      Math.min(1, Math.max(0, (s - hudInStart) / (hudInEnd - hudInStart))) *
      (1 - Math.min(1, h * 4))
    );
  });

  const hudRef = useAriaHiddenFromOpacity<HTMLDivElement>(hudOpacity);
  const logosRef = useAriaHiddenFromOpacity<HTMLDivElement>(hudOpacity);

  return (
    <section
      ref={sectionRef}
      data-scene
      aria-label={ariaLabel ?? title}
      style={{ "--stage-h": `${totalTravelSvh + 100}svh` } as CSSProperties}
      className={cn(
        "relative z-[1] overflow-x-clip text-foreground lg:h-[var(--stage-h)]",
        pageTexture ? "lg:bg-background" : "bg-background",
        handoff > 0 && "lg:pointer-events-none lg:bg-transparent",
        className
      )}
    >
      <div
        id="ventures"
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 lg:top-[60svh]"
      />
      {items.map((item, idx) => {
        if (!item.id) return null;
        const anchorSvh =
          idx === 0 ? 60 : Math.round((INTRO_UNITS + STEP_UNITS * (idx + 0.4)) * 100);
        return (
          <div
            key={item.id}
            id={item.id}
            aria-hidden="true"
            style={{ "--anchor-top": `${anchorSvh}svh` } as CSSProperties}
            className="pointer-events-none absolute left-0 top-0 lg:top-[var(--anchor-top)]"
          />
        );
      })}
      <MobilePartnerCarousel
        title={title}
        items={items}
        button={button}
        pageTexture={pageTexture}
      />

      <motion.div
        style={{ clipPath }}
        className="pointer-events-auto sticky top-0 hidden h-svh overflow-clip lg:block"
      >
        <PebbleOverlay base="var(--background)" />
        <motion.div style={{ scale: stageScale }} className="absolute inset-0 origin-bottom">
          <motion.div
            style={{ y: headY }}
            className="absolute inset-x-0 top-[clamp(5rem,11.5svh,7rem)] mx-auto w-[var(--container)] will-change-transform"
          >
            <h2
              ref={headOuterRef}
              style={{
                backgroundColor: "color-mix(in srgb, var(--fog) 70%, var(--accent))",
                maskImage: "linear-gradient(to bottom, black 10%, rgb(0 0 0 / 0.3) 100%)",
                WebkitMaskImage: "linear-gradient(to bottom, black 10%, rgb(0 0 0 / 0.3) 100%)",
              }}
              className="bg-clip-text text-center text-[length:20vw] uppercase leading-[0.86] text-transparent [font-family:var(--font-heading)] [font-weight:var(--heading-weight)]"
            >
              <div ref={headInnerRef} className="relative inline-block whitespace-nowrap">
                {title}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-clip-text text-transparent mix-blend-multiply"
                  style={pebbleBgStyle()}
                >
                  {title}
                </div>
              </div>
            </h2>
          </motion.div>

          <motion.div
            style={{ y: mediaY }}
            className="absolute inset-x-0 bottom-[16svh] top-[12svh]"
          >
            {items.map((item, idx) => (
              <DesktopStageMedia
                key={idx}
                item={item}
                index={idx}
                count={count}
                step={stepValue}
              />
            ))}
          </motion.div>

          <motion.div
            ref={hudRef}
            style={{ opacity: hudOpacity }}
            className="absolute inset-x-0 bottom-[clamp(7rem,17.5svh,10rem)] mx-auto flex w-[var(--container)] flex-row items-end justify-between gap-[1.25rem]"
          >
            <div className="flex items-start gap-[clamp(1.5rem,3.4vw,3.25rem)]">
              <VerticalProgressDots
                count={count}
                active={activeDot}
                step={stepValue}
                progress={dotProgress}
                className="mt-[0.375rem]"
              />
              <div className="grid w-[clamp(14.5rem,17.5vw,18.5rem)]">
                {items.map((item, idx) => (
                  <DesktopStageCopy
                    key={idx}
                    item={item}
                    index={idx}
                    count={count}
                    step={stepValue}
                  />
                ))}
              </div>
            </div>

            <a href={button.href} className="btn-primary">
              <p className="btn-label">{button.text}</p>
            </a>
          </motion.div>

          {logos.length > 0 && (
            <motion.div
              ref={logosRef}
              style={{ opacity: hudOpacity }}
              className="absolute inset-x-0 bottom-0 hidden h-[clamp(4.5rem,10svh,6.5rem)] items-center overflow-hidden lg:flex"
            >
              <div className="flex w-max animate-[marquee-horizontal_40s_linear_infinite] motion-reduce:animate-none">
                {[0, 1].map((dup) => (
                  <div
                    key={dup}
                    aria-hidden={dup === 1 ? "true" : undefined}
                    className="flex shrink-0 items-center"
                  >
                    {logos.map((logo, idx) => (
                      <img
                        key={idx}
                        src={resolveMediaSrc(logo.src)}
                        alt={dup === 1 ? "" : (logo.alt ?? "")}
                        loading="lazy"
                        decoding="async"
                        className="mx-[clamp(1.75rem,3.2vw,3rem)] h-[clamp(2rem,3.4vw,3.25rem)] w-auto max-w-[9rem] object-contain opacity-70 grayscale"
                      />
                    ))}
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </section>
  );
}

