import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { resolveMediaSrc } from "../lib/mediaSrc";
import { PebbleOverlay } from "./PebbleTexture";
import { useMenuDialog } from "../lib/useMenuDialog";

const STAGGER_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export type SocialIconKind = "instagram" | "x" | "youtube" | "tiktok" | "twitch";

export function SocialIcon({ icon }: { icon: SocialIconKind }) {
  if (icon === "tiktok") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className="size-full">
        <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 1 1-2.59-2.59c.27 0 .53.04.78.12V9.77a5.68 5.68 0 1 0 4.9 5.63V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.28 4.28 0 0 1-3.24-1.48Z" />
      </svg>
    );
  }
  if (icon === "x") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className="size-full">
        <path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77L17.75 3Zm-1.08 16.17h1.7L7.4 4.74H5.58l11.1 14.43Z" />
      </svg>
    );
  }
  if (icon === "twitch") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className="size-full">
        <path d="M4.3 2 3 5.4v13.7h4.7V22h2.6l2.9-2.9h3.9l5-5V2H4.3Zm15.4 11.2-2.9 2.9h-4.7l-2.5 2.5v-2.5H5.6V3.9h14.1v9.3ZM16.8 7v5.1H15V7h1.8Zm-4.9 0v5.1h-1.8V7h1.8Z" />
      </svg>
    );
  }
  if (icon === "youtube") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        className="size-full"
      >
        <rect x="3" y="6" width="18" height="12" rx="3" />
        <path d="M10 9.5v5l4.5-2.5z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-full">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

const DEFAULT_EMBLEM_PATHS = [
  "M4 29L11.5 23L18.5 31L25.5 23L33 29V42H27V32.5L18.5 41.5L10 32.5V42H4V29Z",
  "M15.5 7H21.5V24L18.5 27.5L15.5 24V7Z",
  "M2 2H35L32 8H5L2 2Z",
];

function EmblemSvg({ className, paths }: { className?: string; paths: string[] }) {
  return (
    <svg viewBox="0 0 37 43" fill="currentColor" aria-hidden="true" className={className}>
      {paths.map((d, idx) => (
        <path key={idx} d={d} fillRule="evenodd" />
      ))}
    </svg>
  );
}

export interface NavItem {
  name: string;
  href: string;
}

export interface SocialLink {
  label: string;
  href: string;
  icon: SocialIconKind;
}

export interface LegalLink {
  text: string;
  href: string;
}

export interface NavbarSlantMenuProps {
  brand?: string;
  homeAriaLabel?: string;
  navItems?: NavItem[];
  socials?: SocialLink[];
  copyright?: string;
  note?: string;
  legalLinks?: LegalLink[];
  credit?: ReactNode;
  creditHref?: string;
  menuText?: string;
  closeText?: string;
  sound?: boolean;
  soundSrc?: {
    hover?: string;
    click?: string;
    toggleOn?: string;
    toggleOff?: string;
  };
  soundOffText?: string;
  soundOnText?: string;
  emblem?: string[];
  menuButtonClassName?: string;
}

export default function NavbarSlantMenu({
  brand = "Tapfuma",
  homeAriaLabel,
  navItems = [],
  socials = [],
  copyright = "© Tapfuma Mawoyo",
  note = "Music & Live Worship",
  legalLinks = [],
  credit = "Built by Cornerstone Digital",
  creditHref = "https://cornerstonedg.com",
  menuText = "Menu",
  closeText = "Close",
  sound = false,
  soundSrc = {},
  soundOffText = "Turn sound off",
  soundOnText = "Turn sound on",
  emblem = DEFAULT_EMBLEM_PATHS,
  menuButtonClassName = "",
}: NavbarSlantMenuProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const [open, setOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const dialogRef = useRef<HTMLDivElement>(null);
  const soundEnabledRef = useRef(true);
  const interactedRef = useRef(false);
  const audioCacheRef = useRef<Record<string, HTMLAudioElement>>({});

  useMenuDialog(open, dialogRef, () => setOpen(false));

  const playSfx = (kind: keyof NonNullable<NavbarSlantMenuProps["soundSrc"]>, force = false) => {
    if (!sound || !interactedRef.current || (!soundEnabledRef.current && !force)) return;
    const src = soundSrc[kind];
    if (!src) return;
    const audio =
      audioCacheRef.current[kind] ?? (audioCacheRef.current[kind] = new Audio(resolveMediaSrc(src)));
    audio.volume = 0.5;
    audio.currentTime = 0;
    audio.play().catch(() => undefined);
  };

  const playSfxRef = useRef(playSfx);
  useEffect(() => {
    playSfxRef.current = playSfx;
  });

  useEffect(() => {
    if (!sound) return;
    let hoveredEl: Element | null = null;
    const markInteracted = () => {
      interactedRef.current = true;
    };
    const onPointerOver = (e: PointerEvent) => {
      const target = e.target instanceof Element ? e.target.closest("a,button") : null;
      if (target !== hoveredEl) {
        hoveredEl = target;
        if (target && !target.hasAttribute("data-sound-toggle")) {
          playSfxRef.current("hover");
        }
      }
    };
    const onClick = (e: MouseEvent) => {
      interactedRef.current = true;
      const target = e.target instanceof Element ? e.target.closest("a,button") : null;
      if (target && !target.hasAttribute("data-sound-toggle")) {
        playSfxRef.current("click");
      }
    };
    document.addEventListener("pointerdown", markInteracted, true);
    document.addEventListener("keydown", markInteracted, true);
    document.addEventListener("pointerover", onPointerOver);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("pointerdown", markInteracted, true);
      document.removeEventListener("keydown", markInteracted, true);
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("click", onClick, true);
    };
  }, [sound]);

  return (
    <>
      <nav
        aria-label="Main"
        className="pointer-events-none fixed inset-x-0 top-0 z-[80] flex items-center justify-between px-[clamp(1.5rem,3.3vw,3rem)] pt-[clamp(1.25rem,2vw,1.75rem)] text-primary mix-blend-difference"
      >
        <a
          href="#hero"
          aria-label={homeAriaLabel ?? `${brand}, home`}
          className="pointer-events-auto"
        >
          <EmblemSvg paths={emblem} className="h-[clamp(2.25rem,3.3vw,3rem)] w-auto" />
        </a>
        <button
          type="button"
          aria-expanded={open}
          aria-label={open ? closeText : menuText}
          onClick={() => setOpen((prev) => !prev)}
          className={`pointer-events-auto relative flex size-[2.75rem] items-center justify-center lg:size-[3rem] ${menuButtonClassName}`.trim()}
        >
          <div
            aria-hidden="true"
            className={`absolute h-[0.25rem] w-[1.75rem] rounded-[1px] bg-current transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${
              open
                ? "w-[1.25rem] rotate-45"
                : "-translate-y-[0.3rem] translate-x-[0.15rem] -skew-x-[35deg]"
            }`}
          />
          <div
            aria-hidden="true"
            className={`absolute h-[0.25rem] w-[1.75rem] rounded-[1px] bg-current transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${
              open
                ? "w-[1.25rem] -rotate-45"
                : "translate-y-[0.3rem] -translate-x-[0.15rem] -skew-x-[35deg]"
            }`}
          />
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            key="menu"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={menuText}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-background text-foreground"
          >
            <PebbleOverlay blend="overlay" opacity={0.35} />
            <div className="relative flex flex-1 flex-col items-center justify-center px-[var(--gutter)] pb-[2rem] pt-[6rem]">
              <ul className="flex max-w-[78rem] flex-col items-center gap-y-[0.25rem] lg:flex-row lg:flex-wrap lg:justify-center lg:gap-x-[clamp(2rem,4.2vw,4rem)] lg:gap-y-[0.5rem]">
                {navItems.map((item, idx) => (
                  <motion.li
                    key={`${idx}-${item.href}`}
                    initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, ease: STAGGER_EASE, delay: 0.04 + idx * 0.03 }}
                  >
                    <a
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={`block pb-[0.08em] font-[family-name:var(--font-heading)] text-[length:clamp(2.75rem,6.5vw,7rem)] font-[800] uppercase leading-[1.05] transition-colors duration-300 hover:text-foreground focus-visible:text-foreground ${
                        idx === 0 ? "text-foreground" : "text-foreground/50"
                      }`}
                    >
                      {item.name}
                    </a>
                  </motion.li>
                ))}
              </ul>

              {socials.length > 0 && (
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.7,
                    ease: STAGGER_EASE,
                    delay: 0.1 + navItems.length * 0.03,
                  }}
                  className="mt-[clamp(2.5rem,5vw,4.5rem)] flex items-center gap-[clamp(1.75rem,2.6vw,2.5rem)]"
                >
                  {socials.map((soc, idx) => {
                    const isExternal = /^https?:\/\//i.test(soc.href);
                    return (
                      <a
                        key={`${idx}-${soc.label}`}
                        href={soc.href}
                        aria-label={soc.label}
                        target={isExternal ? "_blank" : undefined}
                        rel={isExternal ? "noopener noreferrer" : undefined}
                        className="size-[clamp(2rem,3.2vw,2.875rem)] text-foreground/60 transition-colors duration-300 hover:text-foreground"
                      >
                        <SocialIcon icon={soc.icon} />
                      </a>
                    );
                  })}
                </motion.div>
              )}
            </div>

            <div className="relative grid grid-cols-1 justify-items-center gap-[0.75rem] px-[clamp(1.5rem,3.3vw,3rem)] pb-[clamp(1.5rem,2.6vw,2.5rem)] text-[length:var(--text-small)] text-foreground/60 lg:grid-cols-3 lg:items-end">
              <div className="flex gap-[1.25rem] lg:justify-self-start">
                <p>{copyright}</p>
                <p>{note}</p>
              </div>
              <div className="flex gap-[1.25rem]">
                {legalLinks.map((lnk, idx) => (
                  <a
                    key={`${idx}-${lnk.text}`}
                    href={lnk.href}
                    className="transition-colors duration-300 hover:text-foreground"
                  >
                    {lnk.text}
                  </a>
                ))}
              </div>
              {creditHref ? (
                <a
                  href={creditHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors duration-300 hover:text-foreground lg:justify-self-end"
                >
                  {credit}
                </a>
              ) : (
                <p className="lg:justify-self-end">{credit}</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {sound && (
        <button
          type="button"
          data-sound-toggle=""
          aria-pressed={soundOn}
          aria-label={soundOn ? soundOffText : soundOnText}
          onClick={() => {
            const next = !soundEnabledRef.current;
            soundEnabledRef.current = next;
            setSoundOn(next);
            playSfx(next ? "toggleOn" : "toggleOff", true);
          }}
          className="fixed bottom-[1.5rem] right-[1.5rem] z-[75] flex size-[2.5rem] items-center justify-center rounded-full bg-foreground/25 text-foreground backdrop-blur-md"
        >
          <div aria-hidden="true" className="flex h-[0.75rem] items-end gap-[2px]">
            {[0, 1, 2, 3].map((bar) => (
              <motion.div
                key={bar}
                className="w-[2px] rounded-[1px] bg-current"
                initial={false}
                animate={
                  soundOn && !reducedMotion
                    ? { height: ["18%", "95%"] }
                    : { height: soundOn ? "60%" : "25%" }
                }
                transition={
                  soundOn && !reducedMotion
                    ? {
                        duration: 0.85,
                        ease: "easeInOut",
                        repeat: Infinity,
                        repeatType: "reverse",
                        delay: bar * 0.18,
                      }
                    : { duration: 0.2 }
                }
              />
            ))}
          </div>
        </button>
      )}
    </>
  );
}

