import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { animate, useReducedMotion } from "motion/react";
import useEmblaCarousel from "embla-carousel-react";
import { cn } from "../lib/cn";
import { resolveMediaSrc } from "../lib/mediaSrc";
import { Media } from "../lib/Media";
import { usePreloadSectionImages } from "../lib/kitMotion";
import { GoldCardFace } from "./GoldCardFace";
import { cssUrl, PebbleOverlay, TEXTURES } from "./PebbleTexture";
import { useFitWidth } from "../lib/useFitWidth";

export interface GalleryCardItem {
  title: string;
  stat?: string;
  marker?: string;
  playLabel?: string;
  href?: string;
  imageSrc: string;
  imageAlt?: string;
  videoSrc?: string;
  youtubeId?: string;
  externalUrl?: string;
  externalLabel?: string;
}

const CARD_Y_OFFSETS = [-10, 12, -15, 8, -5];
const DEFAULT_YARD_LABELS: (string | number)[] = [10, 20, 30, 40, 50, 40, 30, 20, 10];
const HASH_PATTERN = [
  "hash",
  "hash",
  "hash",
  "hash",
  "line",
  "hash",
  "hash",
  "hash",
  "hash",
] as const;
const YEAR_SYNC_RATIO = 0.6;

const extractYearLabels = (items: GalleryCardItem[]): string[] => [
  "",
  "",
  ...items.map(
    (item) =>
      item.marker ??
      item.stat?.split("·")[0]?.trim() ??
      item.stat?.match(/\b(?:19|20)\d{2}\b/)?.[0] ??
      ""
  ),
  "",
  "",
];

const hasPlayableMedia = (item?: GalleryCardItem | null): boolean =>
  Boolean(item && (item.videoSrc || item.youtubeId || item.externalUrl));

type TickItem = "hash" | "line" | { yard: string | number };

const buildTicks = (labels: (string | number)[]): TickItem[] => [
  ...HASH_PATTERN,
  ...labels.flatMap<TickItem>((yard) => [{ yard }, ...HASH_PATTERN]),
];

const DESKTOP_MQ = "(min-width: 880px)";
const MAX_STAGE_WIDTH = 1728;
const WIPE_END = 0.215 / 0.615;
const HANDOFF_START = 0.02 / 0.615;
const HANDOFF_SPAN = 0.13 / 0.615;
const LIGHT_FADE_RANGE: [number, number] = [0.4 / 0.615, 0.492 / 0.615];
const HEAD_FADE_RANGE: [number, number] = [0.431 / 0.615, 0.493 / 0.615];
const FOG_IN_RANGE: [number, number] = [0.492 / 0.615, 1];

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const normRange = (v: number, [start, end]: [number, number]) => clamp((v - start) / (end - start));
const easeInOutQuad = (v: number) => (v < 0.5 ? 2 * v * v : 1 - (-2 * v + 2) ** 2 / 2);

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

const HEADING_GRADIENT_STYLE: CSSProperties = {
  backgroundImage: "linear-gradient(to bottom, var(--rich) 49%, transparent 100%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
};

const PLAIN_SHEEN_STYLE: CSSProperties = {
  background:
    "linear-gradient(102deg, transparent 36%, rgb(255 255 255 / 0.28) 46%, rgb(255 255 255 / 0.62) 50%, rgb(255 255 255 / 0.28) 54%, transparent 64%)",
  backgroundSize: "260% 100%",
  backgroundPositionX: "calc(var(--mxf, 0.5) * 100%)",
  mixBlendMode: "screen",
  opacity: "calc(0.85 * var(--hover, 0))",
  transition: "opacity 0.25s ease",
};

const PLAIN_DODGE_STYLE: CSSProperties = {
  background:
    "linear-gradient(115deg, color-mix(in srgb, var(--accent) 16%, transparent) 0%, transparent 38%, transparent 62%, color-mix(in srgb, var(--tint-3) 16%, transparent) 100%)",
  mixBlendMode: "color-dodge",
  opacity: "calc(0.7 * var(--hover, 0))",
  transition: "opacity 0.3s ease",
};

const renderPlainCard = (item: GalleryCardItem, eager = false) => (
  <>
    <div className="relative size-full overflow-hidden rounded-[4%]">
      <Media
        src={item.imageSrc}
        alt=""
        aria-hidden="true"
        loading={eager ? "eager" : "lazy"}
        sizes="(min-width: 880px) 20vw, 75vw"
        draggable={false}
        className="size-full object-cover"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={PLAIN_SHEEN_STYLE} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={PLAIN_DODGE_STYLE} />
    </div>
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[4%]"
      style={{
        boxShadow:
          "inset 0 0 0 1px rgb(255 255 255 / calc(0.5 * var(--hover, 0))), inset 0 0 calc(18px * var(--hover, 0)) rgb(255 255 255 / calc(0.18 * var(--hover, 0)))",
        transition: "box-shadow 0.25s ease",
      }}
    />
  </>
);

const renderGoldCard = (item: GalleryCardItem, eager = false) => (
  <GoldCardFace src={item.imageSrc} eager={eager} />
);

const CARD_DROP_SHADOW =
  "drop-shadow(0 calc(8px + 26px * var(--hover, 0)) calc(16px + 34px * var(--hover, 0)) rgb(0 0 0 / calc(0.28 + 0.32 * var(--hover, 0))))";

function DesktopCardCaption({ item }: { item: GalleryCardItem }) {
  return (
    <div
      className="mt-[calc(20/14.4*var(--vu))] w-[max(100%,226px)] text-center"
      style={{
        transform: "translateY(calc(var(--hover, 0) * 24px))",
        transition: "transform 0.25s ease",
      }}
    >
      <p className="font-mono text-[length:max(13px,calc(0.95*var(--vu)))] uppercase leading-[1.55] tracking-[0.12em] text-foreground">
        {item.title}
      </p>
      {item.stat && (
        <p className="mt-2 font-mono text-[length:max(11px,calc(0.78*var(--vu)))] uppercase leading-[1.55] tracking-[0.16em] text-muted-foreground opacity-80">
          {item.stat}
        </p>
      )}
    </div>
  );
}

function MobileCardCaption({ item }: { item: GalleryCardItem }) {
  return (
    <>
      <p className="mt-[clamp(1rem,1.5vw,1.35rem)] w-full text-balance text-center font-mono text-[length:clamp(0.75rem,0.95vw,0.855rem)] uppercase leading-[1.55] tracking-[0.12em] text-foreground">
        {item.title}
      </p>
      {item.stat && (
        <p className="mt-2 w-full text-balance text-center font-mono text-[length:clamp(0.625rem,0.78vw,0.702rem)] uppercase leading-[1.55] tracking-[0.16em] text-muted-foreground opacity-80">
          {item.stat}
        </p>
      )}
    </>
  );
}

function FramedCard({ item }: { item: GalleryCardItem }) {
  return (
    <div className="rounded-[4px] bg-[linear-gradient(135deg,var(--tint-1)_0%,var(--secondary)_38%,color-mix(in_srgb,var(--tint-1)_70%,var(--background))_62%,var(--secondary)_100%)] p-[3.2%] shadow-[0_1.5rem_3rem_-0.5rem_rgba(0,0,0,0.65)]">
      <Media
        src={item.imageSrc}
        alt={item.imageAlt ?? item.title}
        loading="lazy"
        className="aspect-[3/4] w-full rounded-[2px] object-cover"
      />
    </div>
  );
}

function FitSectionHeading({
  title,
  className,
  style,
}: {
  title: string;
  className?: string;
  style?: CSSProperties;
}) {
  const outerRef = useRef<HTMLHeadingElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  useFitWidth(outerRef, innerRef, title);

  return (
    <h2
      ref={outerRef}
      style={{ ...HEADING_GRADIENT_STYLE, ...style }}
      className={cn(
        "relative w-full px-[1.5vw] text-center text-[length:clamp(3rem,15vw,20rem)] uppercase leading-[0.83] tracking-[-0.03em] [font-family:var(--font-heading)] [font-weight:var(--heading-weight)]",
        className
      )}
    >
      <div ref={innerRef} className="inline-block whitespace-nowrap">
        {title}
      </div>
    </h2>
  );
}

function FieldYardLines({
  count,
  lineRef,
  labels,
}: {
  count: number;
  lineRef: RefObject<HTMLDivElement | null>;
  labels: (string | number)[];
}) {
  return (
    <div
      ref={lineRef}
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0 z-[15] flex h-full items-center justify-between px-[2vw] will-change-transform"
      style={{
        width: `calc(76vw * ${count})`,
        maskImage: "linear-gradient(to bottom, transparent 0%, rgb(0 0 0 / 0.4) 50%, black 100%)",
        WebkitMaskImage:
          "linear-gradient(to bottom, transparent 0%, rgb(0 0 0 / 0.4) 50%, black 100%)",
      }}
    >
      {buildTicks(labels).map((tick, idx) =>
        tick === "hash" ? (
          <div
            key={idx}
            className="flex h-full w-0 shrink-0 flex-col items-center justify-between"
          >
            <div className="h-[2.5svh] w-px bg-foreground opacity-[0.18]" />
            <div className="h-[2.5svh] w-px bg-foreground opacity-[0.18]" />
            <div className="h-[2.5svh] w-px bg-foreground opacity-[0.18]" />
          </div>
        ) : tick === "line" ? (
          <div key={idx} className="h-full w-px shrink-0 bg-foreground opacity-10" />
        ) : (
          <div
            key={idx}
            data-yard={tick.yard === "" ? undefined : ""}
            className="relative h-full w-0 shrink-0"
          >
            <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-foreground opacity-[0.14]" />
            <p className="absolute bottom-[max(13%,calc(50%-23.125*var(--vu)-var(--sig-drop)))] left-1/2 -translate-x-1/2 whitespace-nowrap text-[length:clamp(48px,calc(9*var(--vu)),131px)] font-light leading-none tracking-[0.07em] text-foreground opacity-[0.12] [font-family:var(--font-heading)]">
              {tick.yard}
            </p>
          </div>
        )
      )}
    </div>
  );
}

function MobileVideoLightbox({
  item,
  onClose,
}: {
  item: GalleryCardItem;
  onClose: () => void;
}) {
  const { videoSrc: src, title, youtubeId, externalUrl, externalLabel } = item;
  const videoRef = useRef<HTMLVideoElement>(null);
  const [buffering, setBuffering] = useState(!youtubeId && Boolean(src));
  const [needsTap, setNeedsTap] = useState(false);

  const tryPlay = useCallback(() => {
    if (youtubeId || !src) return;
    const vid = videoRef.current;
    if (!vid) return;
    setNeedsTap(false);
    vid.muted = false;
    vid.play().catch(() => {
      setBuffering(false);
      setNeedsTap(true);
    });
  }, [youtubeId, src]);

  useEffect(() => {
    tryPlay();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [tryPlay, onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 z-[95] flex flex-col items-center justify-center gap-5 overscroll-contain bg-[color-mix(in_srgb,var(--deep)_94%,transparent)] px-4"
    >
      {youtubeId ? (
        <div
          onClick={(e) => e.stopPropagation()}
          className="aspect-video w-full max-w-4xl overflow-hidden rounded-lg bg-black shadow-2xl"
        >
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="size-full border-0"
          />
        </div>
      ) : src ? (
        <video
          ref={videoRef}
          src={resolveMediaSrc(src)}
          controls
          playsInline
          preload="auto"
          className="max-h-[68svh] w-full max-w-4xl rounded-lg"
          onClick={(e) => e.stopPropagation()}
          onPlaying={() => setBuffering(false)}
          onWaiting={() => setBuffering(true)}
          onError={() => setBuffering(false)}
        />
      ) : null}

      {externalUrl && (
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="btn-primary bg-secondary text-secondary-foreground [&::before]:bg-primary"
        >
          <span className="btn-label">
            {externalLabel ?? (youtubeId ? "Watch on YouTube" : "Watch on Instagram")}
          </span>
        </a>
      )}

      {!youtubeId && buffering && !needsTap && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute size-7 animate-spin rounded-full border-2 border-[color-mix(in_srgb,var(--paper)_25%,transparent)] border-t-[var(--paper)]"
        />
      )}
      {!youtubeId && needsTap && (
        <button
          type="button"
          aria-label="Play video"
          onClick={(e) => {
            e.stopPropagation();
            tryPlay();
          }}
          className="absolute flex size-14 items-center justify-center rounded-full bg-[var(--paper)] text-[var(--deep)]"
        >
          <svg
            viewBox="0 0 16 16"
            fill="currentColor"
            aria-hidden="true"
            className="ml-[3px] size-[18px]"
          >
            <path d="M4 2.2v11.6L13.6 8 4 2.2Z" />
          </svg>
        </button>
      )}
      <button
        type="button"
        aria-label="Close video"
        onClick={onClose}
        className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center text-[var(--paper)]"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M2 2l10 10M12 2 2 12" />
        </svg>
      </button>
    </div>,
    document.body
  );
}

function MobileGallery({
  title,
  items,
  framed,
  gold = false,
  edge = false,
}: {
  title: string;
  items: GalleryCardItem[];
  framed: boolean;
  gold?: boolean;
  edge?: boolean;
}) {
  const renderFace = gold ? renderGoldCard : renderPlainCard;
  const [emblaRef, emblaApi] = useEmblaCarousel({ align: "center", containScroll: false });
  const [activeSnap, setActiveSnap] = useState(0);
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);

  const onSelect = useCallback((api: NonNullable<typeof emblaApi>) => {
    setActiveSnap(api.selectedScrollSnap());
  }, []);

  const activeVideoItem = playingIdx === null ? null : items[playingIdx];
  const closeVideo = useCallback(() => setPlayingIdx(null), []);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect(emblaApi);
    emblaApi.on("select", onSelect).on("reInit", onSelect);
    return () => {
      emblaApi.off("select", onSelect).off("reInit", onSelect);
    };
  }, [emblaApi, onSelect]);

  return (
    <div
      className={cn(
        "relative bg-background pb-[var(--section-space)] pt-[max(var(--section-space),calc(10vw+2.5rem))]",
        edge && "pt-[var(--section-space)]"
      )}
      style={{ "--vu": "min(1vw, 6.3px)" } as CSSProperties}
    >
      <PebbleOverlay src={TEXTURES.grass} tile="170px" base="var(--background)" />
      <FitSectionHeading
        title={title}
        className={
          edge
            ? "overflow-hidden px-[var(--gutter)] text-[length:min(clamp(3rem,15vw,20rem),var(--fit))]"
            : undefined
        }
        style={
          {
            backgroundImage: `${cssUrl(TEXTURES.grass)}, linear-gradient(color-mix(in srgb, var(--rich) 60%, var(--foreground)), color-mix(in srgb, var(--rich) 60%, var(--foreground)))`,
            backgroundBlendMode: "soft-light, normal",
            backgroundSize: "170px, 100% 100%",
            ...(edge
              ? { "--fit": `${(88 / Math.max(1, title.length * 0.48)).toFixed(2)}vw` }
              : {}),
          } as CSSProperties
        }
      />
      <div
        ref={emblaRef}
        className={cn(
          "relative mx-auto mt-[clamp(2rem,9vw,3rem)] w-[var(--container)] cursor-grab overflow-hidden active:cursor-grabbing",
          edge && "w-full"
        )}
      >
        <div className="flex">
          {items.map((item, idx) => (
            <div
              key={idx}
              className={cn(
                "min-w-0 shrink-0 basis-[74%] pr-[4%] transition-opacity duration-300",
                edge && "basis-[68%] px-[2%]",
                idx !== activeSnap && "opacity-50"
              )}
            >
              {framed ? (
                <FramedCard item={item} />
              ) : hasPlayableMedia(item) ? (
                <button
                  type="button"
                  aria-label={item.playLabel ?? `Play video: ${item.title}`}
                  onClick={() => setPlayingIdx(idx)}
                  className="relative block aspect-[1036/1519] w-full cursor-pointer text-left"
                >
                  {renderFace(item)}
                  <div
                    aria-hidden="true"
                    className="absolute bottom-3.5 right-3.5 flex size-[min(56px,14.36vw)] items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--paper)_30%,transparent)] bg-[color-mix(in_srgb,var(--paper)_18%,transparent)] text-[var(--paper)] shadow-[0_4px_14px_rgba(0,0,0,0.28)] backdrop-blur-[14px] backdrop-saturate-[1.3]"
                  >
                    <svg
                      viewBox="0 0 16 16"
                      fill="currentColor"
                      aria-hidden="true"
                      className="ml-[3px] size-[min(18px,4.6vw)]"
                    >
                      <path d="M4 2.2v11.6L13.6 8 4 2.2Z" />
                    </svg>
                  </div>
                </button>
              ) : item.href ? (
                <a
                  href={item.href}
                  aria-label={item.playLabel ?? item.title}
                  className="relative block aspect-[1036/1519] w-full cursor-pointer"
                >
                  {renderFace(item)}
                </a>
              ) : (
                <div className="relative aspect-[1036/1519] w-full">{renderFace(item)}</div>
              )}
              <MobileCardCaption item={item} />
            </div>
          ))}
        </div>
      </div>

      <div className="relative mt-[clamp(1.75rem,8vw,2.5rem)] flex items-center justify-center gap-[0.9rem]">
        {items.map((item, idx) => (
          <button
            key={idx}
            type="button"
            aria-label={item.title}
            aria-current={idx === activeSnap}
            onClick={() => emblaApi?.scrollTo(idx)}
            className={cn(
              "h-[0.3rem] rounded-full transition-[width,background-color] duration-300",
              idx === activeSnap ? "w-[1.1rem] bg-foreground" : "w-[0.3rem] bg-foreground/35"
            )}
          />
        ))}
      </div>

      {hasPlayableMedia(activeVideoItem) && activeVideoItem && (
        <MobileVideoLightbox item={activeVideoItem} onClose={closeVideo} />
      )}
    </div>
  );
}

interface CardOpenTransform {
  s: number;
  ry: number;
  rz: number;
  ty: number;
  fw: number;
  fh: number;
}

const CLOSED_CARD_STATE: CardOpenTransform = {
  s: 1,
  ry: 0,
  rz: 0,
  ty: 0,
  fw: 1,
  fh: 1,
};

const applyOpenVars = (el: HTMLElement, state: CardOpenTransform) => {
  el.style.setProperty("--open-scale", String(state.s));
  el.style.setProperty("--open-ry", String(state.ry));
  el.style.setProperty("--open-rz", String(state.rz));
  el.style.setProperty("--open-ty", String(state.ty));
  el.style.setProperty("--open-fw", String(state.fw));
  el.style.setProperty("--open-fh", String(state.fh));
};

const formatTimecode = (sec: number) =>
  !Number.isFinite(sec) || sec < 0
    ? "0:00"
    : `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

const STOP_PROPAGATION = {
  onClick: (e: React.SyntheticEvent) => e.stopPropagation(),
  onPointerDown: (e: React.SyntheticEvent) => e.stopPropagation(),
  onKeyDown: (e: React.SyntheticEvent) => e.stopPropagation(),
};

function CloseIconSmall() {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M2 2l10 10M12 2 2 12" />
    </svg>
  );
}

function CardBackVideoPlayer({
  item,
  ratio,
  onClose,
}: {
  item: GalleryCardItem;
  ratio: number;
  onClose: () => void;
}) {
  const { videoSrc: src = "", title, youtubeId, externalUrl, externalLabel } = item;
  const videoRef = useRef<HTMLVideoElement>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(Boolean(youtubeId) || !src);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (youtubeId || !src) return;
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = false;
    vid.play().catch(() => {
      vid.muted = true;
      vid.play().catch(() => {});
    });
    return () => {
      vid.muted = true;
      vid.pause();
    };
  }, [youtubeId, src]);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  };

  const toggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    if (!vid.muted && vid.paused) {
      vid.play().catch(() => {});
    }
  };

  const seekToClientX = (clientX: number) => {
    const vid = videoRef.current;
    const bar = sliderRef.current;
    if (!vid || !bar || !vid.duration) return;
    const rect = bar.getBoundingClientRect();
    if (rect.width) {
      vid.currentTime = clamp((clientX - rect.left) / rect.width) * vid.duration;
    }
  };

  const btnCls =
    "flex h-8 w-8 items-center justify-center text-[var(--paper)] transition-opacity hover:opacity-75 [@media(hover:none)]:h-11 [@media(hover:none)]:w-11";

  return (
    <div
      data-moment-player
      className="absolute inset-0 isolate overflow-hidden bg-deep"
      style={{
        transform: "rotateY(180deg)",
        opacity: "clamp(0, calc(var(--open-ry, 0) - 90), 1)",
        borderRadius: "calc(16px / var(--open-scale, 1))",
        clipPath: "inset(0 round calc(16px / var(--open-scale, 1)))",
      }}
    >
      {!ready && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-10 flex items-center justify-center bg-deep"
        >
          <div
            className="animate-spin rounded-full border-solid border-[color-mix(in_srgb,var(--paper)_25%,transparent)] border-t-[var(--paper)]"
            style={{
              width: "calc(28px / var(--open-scale, 1))",
              height: "calc(28px / var(--open-scale, 1))",
              borderWidth: "calc(2px / var(--open-scale, 1))",
            }}
          />
        </div>
      )}

      <div
        className="absolute left-1/2 top-1/2 overflow-hidden"
        style={{
          width: `calc(100% / ${ratio} * var(--open-fh, 1) / var(--open-fw, 1))`,
          height: `calc(100% * ${ratio} * var(--open-fw, 1) / var(--open-fh, 1))`,
          transform: "translate(-50%, -50%) rotateZ(90deg)",
        }}
      >
        {youtubeId ? (
          <div {...STOP_PROPAGATION} className="relative size-full bg-black">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="size-full border-0"
            />
            <div
              className="absolute left-0 top-0 z-10 flex items-center justify-between bg-[linear-gradient(to_bottom,rgb(0_0_0/0.72)_0%,rgb(0_0_0/0.3)_60%,transparent_100%)] px-3 pb-5 pt-1.5 opacity-0 transition-opacity duration-200 focus-within:opacity-100 group-hover/card:opacity-100 [@media(hover:none)]:opacity-100"
              style={{
                width: "calc(100% * var(--open-scale, 1))",
                transform: "scale(calc(1 / var(--open-scale, 1)))",
                transformOrigin: "top left",
              }}
            >
              {externalUrl ? (
                <a
                  href={externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-[length:0.6875rem] uppercase tracking-[0.14em] text-[var(--paper)] underline underline-offset-4 transition-opacity hover:opacity-80"
                >
                  {externalLabel ?? "Watch on YouTube"}
                </a>
              ) : (
                <span />
              )}
              <button type="button" aria-label="Close video" onClick={onClose} className={btnCls}>
                <CloseIconSmall />
              </button>
            </div>
          </div>
        ) : (
          <>
            {src && (
              <video
                ref={videoRef}
                src={resolveMediaSrc(src)}
                aria-label={title}
                className="size-full object-cover"
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                onPlaying={() => setReady(true)}
                onWaiting={() => setReady(false)}
                onError={() => setReady(true)}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
                onClick={(e) => {
                  e.stopPropagation();
                  togglePlay();
                }}
              />
            )}

            {externalUrl && (
              <div
                {...STOP_PROPAGATION}
                className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
                style={{
                  transform: "scale(calc(1 / var(--open-scale, 1)))",
                }}
              >
                <a
                  href={externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--paper)_35%,transparent)] bg-[color-mix(in_srgb,var(--deep)_72%,transparent)] px-5 py-2.5 font-mono text-[length:0.75rem] font-bold uppercase tracking-[0.14em] text-[var(--paper)] shadow-[0_8px_24px_rgb(0_0_0/0.45)] backdrop-blur-md transition-colors hover:bg-[var(--secondary)] hover:text-[var(--secondary-foreground)]"
                >
                  <span>{externalLabel ?? "Watch on Instagram"}</span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-3.5"
                  >
                    <path d="M7 17 17 7M8 7h9v9" />
                  </svg>
                </a>
              </div>
            )}

            <div
              {...STOP_PROPAGATION}
              className="absolute left-0 top-0 z-10 flex justify-end bg-[linear-gradient(to_bottom,rgb(0_0_0/0.6)_0%,rgb(0_0_0/0.25)_55%,transparent_100%)] px-2 pb-6 pt-1.5 opacity-0 transition-opacity duration-200 focus-within:opacity-100 group-hover/card:opacity-100 [@media(hover:none)]:opacity-100"
              style={{
                width: "calc(100% * var(--open-scale, 1))",
                transform: "scale(calc(1 / var(--open-scale, 1)))",
                transformOrigin: "top left",
              }}
            >
              <button type="button" aria-label="Close video" onClick={onClose} className={btnCls}>
                <CloseIconSmall />
              </button>
            </div>

        <div
          {...STOP_PROPAGATION}
          className="absolute bottom-0 left-0 z-10 flex flex-col bg-[linear-gradient(to_top,rgb(0_0_0/0.7)_0%,rgb(0_0_0/0.35)_55%,transparent_100%)] px-3 pb-1.5 pt-8 opacity-0 transition-opacity duration-200 focus-within:opacity-100 group-hover/card:opacity-100 [@media(hover:none)]:opacity-100"
          style={{
            width: "calc(100% * var(--open-scale, 1))",
            transform: "scale(calc(1 / var(--open-scale, 1)))",
            transformOrigin: "bottom left",
          }}
        >
          <div
            ref={sliderRef}
            role="slider"
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(currentTime)}
            aria-valuetext={`${formatTimecode(currentTime)} of ${formatTimecode(duration)}`}
            tabIndex={0}
            className="group flex h-4 w-full cursor-pointer items-center [@media(hover:none)]:h-7"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              seekToClientX(e.clientX);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                seekToClientX(e.clientX);
              }
            }}
            onKeyDown={(e) => {
              const vid = videoRef.current;
              if (!vid || !vid.duration) return;
              if (e.key === "ArrowRight") {
                vid.currentTime = Math.min(vid.duration, vid.currentTime + 5);
              } else if (e.key === "ArrowLeft") {
                vid.currentTime = Math.max(0, vid.currentTime - 5);
              }
            }}
          >
            <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--paper)_25%,transparent)] transition-[height] duration-150 group-hover:h-[3px]">
              <div
                className="absolute inset-y-0 left-0 bg-[var(--tint-1)]"
                style={{ width: `${duration ? (100 * currentTime) / duration : 0}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                aria-label={playing ? "Pause" : "Play"}
                onClick={togglePlay}
                className={btnCls}
              >
                {playing ? (
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 16 16"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <rect x="2.5" y="1.5" width="4" height="13" />
                    <rect x="9.5" y="1.5" width="4" height="13" />
                  </svg>
                ) : (
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 16 16"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M3 1.5v13l11-6.5L3 1.5Z" />
                  </svg>
                )}
              </button>

              <button
                type="button"
                aria-label={muted ? "Unmute" : "Mute"}
                onClick={toggleMute}
                className={btnCls}
              >
                <svg
                  width="14"
                  height="12"
                  viewBox="0 0 18 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <path d="M9 3 5.5 6H2.5v4h3L9 13V3Z" fill="currentColor" stroke="none" />
                  {muted ? (
                    <path d="m12 6 4 4m0-4-4 4" strokeLinecap="round" />
                  ) : (
                    <path
                      d="M11.5 5.5a3.5 3.5 0 0 1 0 5M13.5 3.5a6.2 6.2 0 0 1 0 9"
                      strokeLinecap="round"
                    />
                  )}
                </svg>
              </button>

              <p className="select-none pl-1 font-mono text-[length:0.6875rem] tabular-nums tracking-[0.12em] text-[color-mix(in_srgb,var(--paper)_75%,transparent)]">
                {formatTimecode(currentTime)} / {formatTimecode(duration)}
              </p>
            </div>

            <button type="button" aria-label="Close video" onClick={onClose} className={btnCls}>
              <CloseIconSmall />
            </button>
          </div>
        </div>
          </>
        )}
      </div>
    </div>
  );
}

interface CardBoxMetrics {
  left: number;
  top: number;
  width: number;
  height: number;
}

function DesktopCardField({
  title,
  items,
  framed,
  gold = false,
  scopeWipe = false,
  syncYears = false,
  fieldLabels,
  heroCardAriaLabel,
  heroCardTargetIndex = 0,
}: {
  title: string;
  items: GalleryCardItem[];
  framed: boolean;
  gold?: boolean;
  scopeWipe?: boolean;
  syncYears?: boolean;
  fieldLabels: (string | number)[];
  heroCardAriaLabel?: string;
  heroCardTargetIndex?: number;
}) {
  const renderFace = gold ? renderGoldCard : renderPlainCard;
  const outerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const wipeBoxRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const yardRef = useRef<HTMLDivElement>(null);
  const headWrapRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const fogRef = useRef<HTMLDivElement>(null);
  const proxyOuterRef = useRef<HTMLDivElement>(null);
  const proxyInnerRef = useRef<HTMLDivElement>(null);

  const reducedMotion = Boolean(useReducedMotion());
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const openIdxRef = useRef<number | null>(null);
  const openStateRef = useRef<CardOpenTransform>(CLOSED_CARD_STATE);
  const openAnimRef = useRef<{ stop: () => void } | null>(null);
  const scrollMetricsRef = useRef<{
    top: number;
    travel: number;
    from: number;
    to: number;
    boxes: CardBoxMetrics[];
  }>({
    top: 0,
    travel: 1,
    from: 0,
    to: 0,
    boxes: [],
  });

  const getCardRoot = (idx: number) =>
    (trackRef.current?.children[idx] as HTMLElement | undefined) ?? null;

  const animateCardOpen = (
    cardEl: HTMLElement,
    target: CardOpenTransform,
    duration: number,
    ease: [number, number, number, number],
    onComplete?: () => void
  ) => {
    openAnimRef.current?.stop();
    const startState = { ...openStateRef.current };
    openAnimRef.current = animate(0, 1, {
      duration: reducedMotion ? 0 : duration,
      ease,
      onUpdate: (p) => {
        const next = {
          s: startState.s + (target.s - startState.s) * p,
          ry: startState.ry + (target.ry - startState.ry) * p,
          rz: startState.rz + (target.rz - startState.rz) * p,
          ty: startState.ty + (target.ty - startState.ty) * p,
          fw: startState.fw + (target.fw - startState.fw) * p,
          fh: startState.fh + (target.fh - startState.fh) * p,
        };
        openStateRef.current = next;
        applyOpenVars(cardEl, next);
      },
      onComplete,
    });
  };

  const setCardFocusedLayout = (cardEl: HTMLElement | null, focused: boolean) => {
    const track = trackRef.current;
    if (track) {
      track.style.zIndex = focused ? "60" : "";
      Array.from(track.children).forEach((child, idx) => {
        const el = child as HTMLElement;
        el.style.transform =
          !focused || el === cardEl
            ? ""
            : `translateX(calc(${idx < Number(openIdxRef.current) ? -15 : 15} * min(100vw, 1728px) / 100))`;
      });
    }
    if (!cardEl) return;
    cardEl.style.zIndex = focused ? "50" : "";
    cardEl.style.position = focused ? "relative" : "";
    const box = cardEl.querySelector<HTMLElement>("[data-card-box]");
    if (box) box.style.animationPlayState = focused ? "paused" : "";
    const caption = cardEl.querySelector<HTMLElement>("[data-card-title]");
    if (caption) caption.style.opacity = focused ? "0" : "";
  };

  const closeOpenCard = () => {
    const current = openIdxRef.current;
    if (current === null) return;
    const cardEl = getCardRoot(current);
    const finish = () => {
      setCardFocusedLayout(cardEl, false);
      openIdxRef.current = null;
      setOpenIdx(null);
    };
    if (cardEl) {
      animateCardOpen(cardEl, CLOSED_CARD_STATE, 0.5, [0.55, 0, 1, 0.45], finish);
    } else {
      finish();
    }
  };

  const openCard = (idx: number) => {
    const cardEl = getCardRoot(idx);
    const boxEl = cardEl?.querySelector<HTMLElement>("[data-card-box]");
    if (!cardEl || !boxEl) return;

    if (openIdxRef.current !== null && openIdxRef.current !== idx) {
      const prevEl = getCardRoot(openIdxRef.current);
      if (prevEl) {
        applyOpenVars(prevEl, CLOSED_CARD_STATE);
        setCardFocusedLayout(prevEl, false);
      }
      openStateRef.current = CLOSED_CARD_STATE;
    }

    openIdxRef.current = idx;
    setOpenIdx(idx);
    ["--tz", "--rx", "--ry-pos", "--ry-cursor", "--rz"].forEach((prop) =>
      cardEl.style.setProperty(prop, prop === "--tz" ? "0px" : "0deg")
    );
    cardEl.style.setProperty("--scale", "1");
    cardEl.style.setProperty("--hover", "0");
    setCardFocusedLayout(cardEl, true);

    const rect = boxEl.getBoundingClientRect();
    const bw = boxEl.offsetWidth || 1;
    const bh = boxEl.offsetHeight || 1;
    const aspectRatio = (16 / 9) * (bw / bh);
    const fw = aspectRatio >= 1 ? 1 / aspectRatio : 1;
    const fh = aspectRatio >= 1 ? 1 : aspectRatio;
    const stageW = Math.min(window.innerWidth, MAX_STAGE_WIDTH);

    animateCardOpen(
      cardEl,
      {
        s: Math.min((0.7 * stageW) / (bh * fh), (0.74 * window.innerHeight) / (bw * fw)),
        ry: 180,
        rz: 90,
        ty: window.innerHeight / 2 - (rect.top + rect.height / 2),
        fw,
        fh,
      },
      0.75,
      [0.45, 0, 0.55, 1]
    );

    const metrics = scrollMetricsRef.current;
    const boxMetrics = metrics.boxes[idx];
    if (boxMetrics && metrics.to !== metrics.from) {
      const targetProgress = clamp(
        (window.innerWidth / 2 - boxMetrics.left - boxMetrics.width / 2 - metrics.from) /
          (metrics.to - metrics.from)
      );
      window.scrollTo({
        top: metrics.top + targetProgress * metrics.travel,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }
  };

  const openCardRef = useRef(openCard);
  useEffect(() => {
    openCardRef.current = openCard;
  });

  useEffect(() => {
    const heroCard = document.querySelector<HTMLElement>("[data-hero-card]");
    const targetIdx = Math.min(Math.max(0, heroCardTargetIndex), Math.max(0, items.length - 1));
    const targetItem = items[targetIdx];
    if (!heroCard || framed || !hasPlayableMedia(targetItem)) return;

    let scrollAnim: { stop: () => void } | null = null;
    let timer = 0;

    const triggerFromHero = () => {
      const m = scrollMetricsRef.current;
      const box = m.boxes[targetIdx];
      let targetProgress = HANDOFF_START + HANDOFF_SPAN + 0.01;
      if (box && m.to !== m.from) {
        targetProgress = Math.max(
          targetProgress,
          clamp((window.innerWidth / 2 - box.left - box.width / 2 - m.from) / (m.to - m.from))
        );
      }
      const targetY = m.top + m.travel * targetProgress;
      const startY = window.scrollY;
      scrollAnim?.stop();
      scrollAnim = animate(startY, targetY, {
        duration: reducedMotion ? 0 : Math.min(2.4, 0.6 + Math.abs(targetY - startY) / 1100),
        ease: [0.65, 0, 0.35, 1],
        onUpdate: (y) => window.scrollTo(0, y),
        onComplete: () => {
          timer = window.setTimeout(() => openCardRef.current(targetIdx), 120);
        },
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerFromHero();
      }
    };

    heroCard.setAttribute("role", "button");
    heroCard.setAttribute("tabindex", "0");
    heroCard.setAttribute(
      "aria-label",
      heroCardAriaLabel ?? targetItem.playLabel ?? targetItem.title
    );
    heroCard.style.cursor = "pointer";
    heroCard.addEventListener("click", triggerFromHero);
    heroCard.addEventListener("keydown", onKeyDown);

    return () => {
      scrollAnim?.stop();
      window.clearTimeout(timer);
      heroCard.removeEventListener("click", triggerFromHero);
      heroCard.removeEventListener("keydown", onKeyDown);
      ["role", "tabindex", "aria-label"].forEach((attr) => heroCard.removeAttribute(attr));
      heroCard.style.cursor = "";
    };
  }, [framed, items, reducedMotion, heroCardAriaLabel, heroCardTargetIndex]);

  useEffect(() => {
    if (openIdx === null) return;
    let scrollAccum = 0;
    let lastTouchY: number | null = null;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeOpenCard();
    };
    const onPointerDown = (e: PointerEvent) => {
      const cardEl = getCardRoot(openIdx);
      if (!cardEl || !(e.target instanceof Node) || !cardEl.contains(e.target)) {
        closeOpenCard();
      }
    };
    const onWheel = (e: WheelEvent) => {
      scrollAccum += Math.abs(e.deltaY);
      if (scrollAccum > 170) closeOpenCard();
    };
    const onTouchStart = (e: TouchEvent) => {
      lastTouchY = e.touches[0]?.clientY ?? null;
    };
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY;
      if (y == null || lastTouchY == null) return;
      scrollAccum += Math.abs(y - lastTouchY);
      lastTouchY = y;
      if (scrollAccum > 170) closeOpenCard();
    };

    const timer = window.setTimeout(() => {
      window.addEventListener("pointerdown", onPointerDown);
      window.addEventListener("wheel", onWheel, { passive: true });
      window.addEventListener("touchstart", onTouchStart, { passive: true });
      window.addEventListener("touchmove", onTouchMove, { passive: true });
    }, 900);

    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [openIdx]);

  useEffect(() => {
    const outer = outerRef.current;
    const sticky = stickyRef.current;
    const wipeBox = wipeBoxRef.current;
    const track = trackRef.current;
    const yard = yardRef.current;
    const headWrap = headWrapRef.current;
    const light = lightRef.current;
    const fog = fogRef.current;
    const proxyOuter = proxyOuterRef.current;
    const proxyInner = proxyInnerRef.current;

    if (
      !outer ||
      !sticky ||
      !wipeBox ||
      !track ||
      !yard ||
      !headWrap ||
      !light ||
      !fog ||
      !proxyOuter ||
      !proxyInner
    ) {
      return;
    }

    const html = document.documentElement;
    const cardEls = Array.from(track.children) as HTMLElement[];
    const firstCardBox = cardEls[0]?.querySelector<HTMLElement>("[data-card-box]") ?? null;
    let heroCard = document.querySelector<HTMLElement>("[data-hero-card]");

    let ptrX = -1;
    let ptrY = -1;
    let rafId = 0;
    let boxes: CardBoxMetrics[] = [];
    let trackW = 0;
    let viewH = 0;
    let outerH = 0;
    let firstBoxW = 0;
    let firstBoxH = 0;
    let yearSync: { c0: number; k: number; l0: number } | null = null;
    const cache = new Map<string, string>();

    const writeCached = (key: string, apply: (v: string) => void, val: string) => {
      if (cache.get(key) !== val) {
        cache.set(key, val);
        apply(val);
      }
    };

    const writeProp = (el: HTMLElement, key: string, prop: string, val: string) =>
      writeCached(key, (v) => el.style.setProperty(prop, v), val);

    const measure = () => {
      track.style.transform = "none";
      cache.delete("track");
      const trackRect = track.getBoundingClientRect();
      const stickyTop = sticky.getBoundingClientRect().top;
      boxes = cardEls.map((el) => {
        const box = el.querySelector<HTMLElement>("[data-card-box]");
        const r = box ? box.getBoundingClientRect() : trackRect;
        return {
          left: r.left - trackRect.left,
          top: r.top - stickyTop,
          width: r.width,
          height: r.height,
        };
      });
      trackW = track.scrollWidth;
      viewH = sticky.offsetHeight || window.innerHeight;
      outerH = outer.offsetHeight;
      firstBoxW = firstCardBox?.offsetWidth ?? 0;
      firstBoxH = firstCardBox?.offsetHeight ?? 0;

      if (syncYears && boxes.length > 1) {
        const firstCenter = boxes[0].left + boxes[0].width / 2;
        const lastCenter = boxes[boxes.length - 1].left + boxes[boxes.length - 1].width / 2;
        const tickCount = yard.children.length;
        const stepSpan = (YEAR_SYNC_RATIO * (lastCenter - firstCenter)) / (boxes.length - 1);
        yard.style.width = `${
          (stepSpan * (tickCount - 1)) / (HASH_PATTERN.length + 1) + 0.04 * window.innerWidth
        }px`;
        const yardNodes = Array.from(yard.querySelectorAll<HTMLElement>("[data-yard]"));
        const firstYardLeft = yardNodes[0]?.offsetLeft ?? 0;
        yearSync = {
          c0: firstCenter,
          k:
            ((yardNodes[yardNodes.length - 1]?.offsetLeft ?? firstYardLeft) - firstYardLeft) /
            (lastCenter - firstCenter),
          l0: firstYardLeft,
        };
      }
    };

    const update = () => {
      rafId = 0;
      const vw = window.innerWidth;
      const outerTop = outer.getBoundingClientRect().top;
      if (!heroCard || !heroCard.isConnected) {
        heroCard = document.querySelector<HTMLElement>("[data-hero-card]");
      }
      const heroRect = heroCard && !reducedMotion ? heroCard.getBoundingClientRect() : null;
      const travel = Math.max(1, outerH - viewH);
      const progress = clamp(-outerTop / travel);
      const stickyOffset = outerTop > 0 ? outerTop : outerTop < -travel ? outerTop + travel : 0;
      const wipe = clamp(progress / WIPE_END);
      const stageW = Math.min(vw, MAX_STAGE_WIDTH);
      const stageLeft = (vw - stageW) / 2;
      const trackFrom = stageLeft + stageW;
      const trackTo = stageLeft - trackW - 0.5 * stageW;
      const trackX = trackFrom + (trackTo - trackFrom) * progress;

      scrollMetricsRef.current = {
        top: window.scrollY + outerTop,
        travel,
        from: trackFrom,
        to: trackTo,
        boxes,
      };

      const heroSection = heroCard?.closest("section") as HTMLElement | null;
      writeCached(
        "wipe",
        (v) => ((scopeWipe && heroSection) || html).style.setProperty("--jj-wipe", v),
        wipe.toFixed(3)
      );
      if (heroSection) {
        writeCached("heroHide", (v) => (heroSection.style.position = v), wipe >= 1 ? "relative" : "");
      }
      writeCached(
        "clip",
        (v) => (wipeBox.style.clipPath = v),
        wipe >= 1
          ? "none"
          : `polygon(0 ${(viewH * (1 - 1.2 * wipe)).toFixed(1)}px, 100% ${(
              viewH *
              (1 - 1.8 * wipe)
            ).toFixed(1)}px, 100% 100%, 0 100%)`
      );
      writeCached(
        "track",
        (v) => (track.style.transform = v),
        `translate3d(${trackX.toFixed(1)}px,0,0)`
      );
      writeCached(
        "yard",
        (v) => (yard.style.transform = v),
        `translate3d(${(yearSync
          ? vw / 2 - yearSync.l0 - yearSync.k * (vw / 2 - yearSync.c0 - trackX)
          : -0.45 * (trackW + 1.5 * stageW) * progress
        ).toFixed(1)}px,0,0)`
      );
      writeCached(
        "light",
        (v) => (light.style.opacity = v),
        (0.55 * wipe * (1 - normRange(progress, LIGHT_FADE_RANGE))).toFixed(3)
      );

      const headOpacity = (1 - normRange(progress, HEAD_FADE_RANGE)).toFixed(3);
      writeCached("head", (v) => (headWrap.style.opacity = v), headOpacity);
      writeCached("yardFade", (v) => (yard.style.opacity = v), headOpacity);
      writeCached(
        "fog",
        (v) => (fog.style.opacity = v),
        normRange(progress, FOG_IN_RANGE).toFixed(3)
      );

      interface CardPose {
        ryPos: number;
        rz: number;
        ryCursor: number;
        rx: number;
        scale: number;
        tz: number;
      }

      const poses: CardPose[] = [];
      if (!reducedMotion) {
        cardEls.forEach((cardEl, idx) => {
          const box = boxes[idx];
          if (!box) return;
          if (idx === openIdxRef.current) {
            ["mxf", "ry", "rz", "hover", "ryc", "rx", "scale", "tz"].forEach((k) =>
              cache.delete(`${idx}${k}`)
            );
            return;
          }
          const screenX = trackX + box.left;
          if (screenX + box.width < -80 || screenX > vw + 80) return;

          const screenY = stickyOffset + box.top;
          const cx = screenX + box.width / 2;
          const cy = screenY + box.height / 2;
          const normX = clamp(((cx - stageLeft) / stageW - 0.5) * 2, -1, 1);
          const centerProximity = 1 - Math.abs(normX);

          let hover = 0;
          let relPtrY = 0;
          let relPtrX = 0;

          if (ptrX >= 0) {
            const localX = (ptrX - screenX) / box.width;
            const localY = (ptrY - screenY) / box.height;
            hover = clamp(
              1 -
                Math.hypot(
                  localX < 0 ? -localX : localX > 1 ? localX - 1 : 0,
                  localY < 0 ? -localY : localY > 1 ? localY - 1 : 0
                ) /
                  0.6
            );
            writeProp(cardEl, `${idx}mxf`, "--mxf", clamp(localX).toFixed(3));
            if (gold) {
              writeProp(cardEl, `${idx}myf`, "--myf", clamp(localY).toFixed(3));
            }
            relPtrY = clamp((ptrY - cy) / (viewH / 2), -1, 1);
            relPtrX = clamp((ptrX - cx) / (vw / 2), -1, 1);
          }

          const tiltGain = 0.35 + 0.65 * hover;
          const pose: CardPose = {
            ryPos: normX * (20 + ((7 * idx) % 3) * 6),
            rz: 3.5 * normX + 2.4 * (idx % 2 === 0 ? 1 : -1) * centerProximity,
            ryCursor: 13 * relPtrX * tiltGain,
            rx: -9 * relPtrY * tiltGain,
            scale: (0.94 + 0.1 * centerProximity) * (1 + 0.05 * hover),
            tz: 34 * centerProximity + 46 * hover,
          };

          poses[idx] = pose;
          writeProp(cardEl, `${idx}ry`, "--ry-pos", `${pose.ryPos.toFixed(2)}deg`);
          writeProp(cardEl, `${idx}rz`, "--rz", `${pose.rz.toFixed(2)}deg`);
          writeProp(cardEl, `${idx}hover`, "--hover", hover.toFixed(3));
          writeProp(cardEl, `${idx}ryc`, "--ry-cursor", `${pose.ryCursor.toFixed(2)}deg`);
          writeProp(cardEl, `${idx}rx`, "--rx", `${pose.rx.toFixed(2)}deg`);
          writeProp(cardEl, `${idx}scale`, "--scale", pose.scale.toFixed(4));
          writeProp(cardEl, `${idx}tz`, "--tz", `${pose.tz.toFixed(1)}px`);
        });
      }

      const handoff = clamp((progress - HANDOFF_START) / HANDOFF_SPAN);
      const firstBox = boxes[0];

      if (
        !heroCard ||
        !firstCardBox ||
        !heroRect ||
        !heroRect.width ||
        !firstBox ||
        !firstBoxW ||
        !firstBoxH
      ) {
        writeCached("proxyVis", (v) => (proxyOuter.style.visibility = v), "hidden");
        if (firstCardBox) writeCached("boxVis", (v) => (firstCardBox.style.visibility = v), "");
        if (heroCard) writeCached("heroVis", (v) => (heroCard!.style.visibility = v), "");
        return;
      }

      if (handoff <= 0 || handoff >= 1) {
        writeCached("proxyVis", (v) => (proxyOuter.style.visibility = v), "hidden");
        writeCached(
          "heroVis",
          (v) => (heroCard!.style.visibility = v),
          handoff >= 1 ? "hidden" : ""
        );
        writeCached(
          "boxVis",
          (v) => (firstCardBox.style.visibility = v),
          handoff >= 1 ? "" : "hidden"
        );
        return;
      }

      const eased = easeInOutQuad(handoff);
      const destLeft = trackX + firstBox.left;
      const interpLeft = heroRect.left + (destLeft - heroRect.left) * eased;
      const interpTop = heroRect.top + (stickyOffset + firstBox.top - heroRect.top) * eased;
      const interpW = heroRect.width + (firstBox.width - heroRect.width) * eased;
      const interpH = heroRect.height + (firstBox.height - heroRect.height) * eased;

      writeCached("heroVis", (v) => (heroCard!.style.visibility = v), "hidden");
      writeCached("boxVis", (v) => (firstCardBox.style.visibility = v), "hidden");
      writeCached("proxyVis", (v) => (proxyOuter.style.visibility = v), "visible");
      writeCached("proxyW", (v) => (proxyOuter.style.width = v), `${firstBoxW}px`);
      writeCached("proxyH", (v) => (proxyOuter.style.height = v), `${firstBoxH}px`);

      proxyOuter.style.transform = `translate(${(interpLeft + (interpW - firstBoxW) / 2).toFixed(
        1
      )}px, ${(interpTop - stickyOffset + (interpH - firstBoxH) / 2).toFixed(1)}px)`;

      const sx = interpW / firstBoxW;
      const sy = interpH / firstBoxH;
      const p0 = poses[0] ?? { ryPos: 0, rz: 0, ryCursor: 0, rx: 0, scale: 1, tz: 0 };

      proxyInner.style.transform = `translateZ(${(p0.tz * eased).toFixed(
        1
      )}px) scale3d(${sx}, ${sy}, ${(sx + sy) / 2}) rotateX(${(p0.rx * eased).toFixed(
        2
      )}deg) rotateY(${(360 * eased + (p0.ryPos + p0.ryCursor) * eased).toFixed(
        2
      )}deg) rotateZ(${(p0.rz * eased).toFixed(2)}deg) scale(${1 + (p0.scale - 1) * eased})`;
    };

    const schedule = () => {
      rafId ||= requestAnimationFrame(update);
    };

    const remeasure = () => {
      measure();
      schedule();
    };

    const onPointerMove = (e: PointerEvent) => {
      ptrX = e.clientX;
      ptrY = e.clientY;
      const rect = outer.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        schedule();
      }
    };

    measure();
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", remeasure);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const ro = new ResizeObserver(remeasure);
    ro.observe(track);
    document.fonts?.ready.then(remeasure);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", remeasure);
      window.removeEventListener("pointermove", onPointerMove);
      ro.disconnect();
      html.style.removeProperty("--jj-wipe");
      if (scopeWipe) {
        heroCard?.closest("section")?.style.removeProperty("--jj-wipe");
      }
      const heroSection = heroCard?.closest("section") as HTMLElement | null;
      if (heroSection) heroSection.style.position = "";
      if (heroCard) heroCard.style.visibility = "";
      if (firstCardBox) firstCardBox.style.visibility = "";
    };
  }, [reducedMotion, items.length, gold, scopeWipe, syncYears]);

  const firstItem = items[0];

  return (
    <div
      ref={outerRef}
      className="relative -mt-[100svh]"
      style={
        {
          height: `calc(150svh * ${Math.max(5, items.length)})`,
          "--vu": "min(1vw, calc(1.8 * max(1svh, 7px)))",
          "--sig-drop": "max(0px, calc((100svh - 62.5 * var(--vu)) / 4))",
        } as CSSProperties
      }
    >
      <div ref={stickyRef} className="pointer-events-none sticky top-0 h-svh w-full overflow-clip">
        <div
          ref={wipeBoxRef}
          className="pointer-events-auto absolute inset-0 overflow-hidden bg-background"
          style={{ isolation: "isolate" }}
        >
          <div ref={fogRef} aria-hidden="true" className="absolute inset-0 bg-[var(--fog)] opacity-0" />
          <div
            ref={headWrapRef}
            className="pointer-events-none absolute inset-x-0 top-0 z-[5] overflow-hidden pt-[1.5svh]"
          >
            <FitSectionHeading title={title} />
          </div>
          <PebbleOverlay src={TEXTURES.grass} tile="170px" className="z-[8]" />
          <FieldYardLines
            count={Math.max(5, items.length)}
            lineRef={yardRef}
            labels={fieldLabels}
          />
          <div
            ref={lightRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[25] opacity-0 mix-blend-soft-light"
            style={{
              backgroundImage: cssUrl(TEXTURES.light03),
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
            }}
          />

          <div
            ref={trackRef}
            className="absolute inset-y-0 left-0 z-30 flex select-none items-center gap-[calc(16*min(100vw,1728px)/100)] pl-[calc(14*min(100vw,1728px)/100)] pr-[calc(8*min(100vw,1728px)/100)] pt-[calc(2*var(--sig-drop))] will-change-transform"
            style={{ perspective: "1200px" }}
          >
            {items.map((item, idx) => {
              const interactive = !framed && hasPlayableMedia(item);
              const linkHref = !framed && !interactive ? item.href : undefined;
              const CardBoxTag = linkHref ? "a" : "div";
              return (
                <div
                  key={idx}
                  className="flex w-[min(calc(24*min(1vw,1.6svh)),28svh)] shrink-0 flex-col items-center xl:w-[calc(16*var(--vu))]"
                  style={{ transition: "transform 0.55s cubic-bezier(0.22,1,0.36,1)" }}
                >
                  <div
                    className="flex w-full flex-col items-center"
                    style={{
                      transform: `translateY(calc(${
                        CARD_Y_OFFSETS[idx % CARD_Y_OFFSETS.length]
                      } * min(1svh, var(--vu) * 0.625)))`,
                    }}
                  >
                    <CardBoxTag
                      {...(linkHref ? { href: linkHref } : {})}
                      data-card-box
                      role={interactive ? "button" : linkHref ? undefined : "img"}
                      tabIndex={interactive ? 0 : undefined}
                      aria-label={
                        interactive
                          ? openIdx === idx
                            ? item.title
                            : (item.playLabel ?? `${item.title}, play video`)
                          : linkHref
                            ? (item.playLabel ?? item.title)
                            : (item.imageAlt ?? item.title)
                      }
                      onClick={
                        interactive ? () => (openIdx === idx ? undefined : openCard(idx)) : undefined
                      }
                      onKeyDown={
                        interactive
                          ? (e) => {
                              if ((e.key === "Enter" || e.key === " ") && openIdx !== idx) {
                                e.preventDefault();
                                openCard(idx);
                              }
                            }
                          : undefined
                      }
                      className={cn(
                        "group/card relative block w-full outline-none",
                        framed ? "" : "aspect-[1036/1519]",
                        (interactive || Boolean(linkHref)) && "cursor-pointer",
                        !reducedMotion && "[animation:jj-card-float_7s_ease-in-out_infinite]"
                      )}
                      style={{
                        perspective: "1500px",
                        animationDelay: `${-1.27 * idx}s`,
                        animationDuration: `${6.4 + (idx % 3) * 1.1}s`,
                      }}
                    >
                      <div
                        className={cn(
                          framed
                            ? "relative"
                            : "absolute left-1/2 top-1/2 h-[calc(100%*var(--open-fh,1))] w-[calc(100%*var(--open-fw,1))]",
                          "rounded-[4%]"
                        )}
                        style={{
                          transform: framed
                            ? "translateZ(var(--tz, 0px)) rotateX(var(--rx, 0deg)) rotateY(calc(var(--ry-pos, 0deg) + var(--ry-cursor, 0deg))) rotateZ(var(--rz, 0deg)) scale(var(--scale, 1))"
                            : "translate(-50%, -50%) translateY(calc(var(--open-ty, 0) * 1px)) scale(var(--open-scale, 1)) rotateY(calc(var(--open-ry, 0) * 1deg)) rotateZ(calc(var(--open-rz, 0) * 1deg)) translateZ(var(--tz, 0px)) rotateX(var(--rx, 0deg)) rotateY(calc(var(--ry-pos, 0deg) + var(--ry-cursor, 0deg))) rotateZ(var(--rz, 0deg)) scale(var(--scale, 1))",
                          transformStyle: "preserve-3d",
                          transition: "transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)",
                          willChange: "transform",
                          filter: CARD_DROP_SHADOW,
                        }}
                      >
                        {framed ? (
                          <FramedCard item={item} />
                        ) : (
                          <>
                            <div
                              className="absolute inset-0 rounded-[4%]"
                              style={{
                                backfaceVisibility: "hidden",
                                opacity: "clamp(0, calc(90 - var(--open-ry, 0)), 1)",
                              }}
                            >
                              {renderFace(item)}
                            </div>
                            {openIdx === idx && hasPlayableMedia(item) && (
                              <CardBackVideoPlayer
                                item={item}
                                ratio={1036 / 1519}
                                onClose={closeOpenCard}
                              />
                            )}
                          </>
                        )}
                      </div>
                    </CardBoxTag>

                    <div
                      data-card-title
                      className="flex w-full justify-center transition-opacity duration-200"
                    >
                      <DesktopCardCaption item={item} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {firstItem && !framed && (
          <div
            ref={proxyOuterRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-[45]"
            style={{
              visibility: "hidden",
              perspective: "1500px",
              filter: CARD_DROP_SHADOW,
            }}
          >
            <div
              ref={proxyInnerRef}
              className="relative size-full"
              style={{ transformStyle: "preserve-3d", willChange: "transform" }}
            >
              <div
                className="absolute inset-0 overflow-hidden rounded-[4%]"
                style={{ backfaceVisibility: "hidden" }}
              >
                {renderFace(firstItem, true)}
              </div>
              <div
                className="absolute inset-0 overflow-hidden rounded-[4%]"
                style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
              >
                {renderFace(firstItem, true)}
              </div>
            </div>
          </div>
        )}

        {(!firstItem || framed) && (
          <div ref={proxyOuterRef} className="hidden">
            <div ref={proxyInnerRef} />
          </div>
        )}
      </div>
    </div>
  );
}

export interface GalleryCardFieldProps {
  title?: string;
  items?: GalleryCardItem[];
  framed?: boolean;
  gold?: boolean;
  mobileFlow?: boolean;
  scopeWipe?: boolean;
  syncYears?: boolean;
  fieldLabels?: (string | number)[];
  heroCardAriaLabel?: string;
  heroCardTargetIndex?: number;
  ariaLabel?: string;
  className?: string;
}

export default function GalleryCardField({
  title = "Defining Eras",
  items = [],
  framed = false,
  gold = false,
  mobileFlow = false,
  scopeWipe = false,
  syncYears = false,
  fieldLabels = DEFAULT_YARD_LABELS,
  heroCardAriaLabel,
  heroCardTargetIndex = 0,
  ariaLabel,
  className,
}: GalleryCardFieldProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const isDesktop = useIsDesktop();
  usePreloadSectionImages(sectionRef, "200%");

  return (
    <section
      ref={sectionRef}
      data-scene
      aria-label={ariaLabel ?? title}
      className={cn(
        "relative z-[2] -mt-[10vw] text-foreground lg:pointer-events-none [clip-path:polygon(0_10vw,100%_0,100%_100%,0_100%)] lg:mt-0 lg:[clip-path:none]",
        mobileFlow && "mt-0 [clip-path:none]",
        className
      )}
    >
      <div
        id="gallery"
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 lg:top-[128svh]"
      />
      {isDesktop ? (
        <DesktopCardField
          title={title}
          items={items}
          framed={framed}
          gold={gold}
          scopeWipe={scopeWipe}
          syncYears={syncYears}
          fieldLabels={syncYears ? extractYearLabels(items) : fieldLabels}
          heroCardAriaLabel={heroCardAriaLabel}
          heroCardTargetIndex={heroCardTargetIndex}
        />
      ) : (
        <MobileGallery
          title={title}
          items={items}
          framed={framed}
          gold={gold}
          edge={mobileFlow}
        />
      )}
    </section>
  );
}

