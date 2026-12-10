import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Media } from "../lib/Media";
import { useKitMotion } from "../lib/kitMotion";
import { useWordLines } from "../lib/useWordLines";
import { PebbleOverlay, TEXTURES } from "./PebbleTexture";
import { SocialIcon, type LegalLink, type NavItem, type SocialLink } from "./NavbarSlantMenu";

const DEFAULT_EMBLEM_PATHS = [
  "M4 29L11.5 23L18.5 31L25.5 23L33 29V42H27V32.5L18.5 41.5L10 32.5V42H4V29Z",
  "M15.5 7H21.5V24L18.5 27.5L15.5 24V7Z",
  "M2 2H35L32 8H5L2 2Z",
];

export interface FooterLogoItem {
  imageSrc: string;
  imageAlt?: string;
}

export interface FooterRecordPanelProps {
  title?: string;
  primaryButton?: { text: string; href: string };
  imageSrc?: string;
  imageAlt?: string;
  panelImageSrc?: string;
  panelImageAlt?: string;
  navItems?: NavItem[];
  socials?: SocialLink[];
  logos?: FooterLogoItem[];
  note?: string;
  copyright?: string;
  legalLinks?: LegalLink[];
  credit?: ReactNode;
  creditHref?: string;
  emblem?: string[];
  lightUntilInView?: boolean;
  glassPanel?: boolean;
  className?: string;
}

export default function FooterRecordPanel({
  title = "Records were made to be broken",
  primaryButton = { text: "Discography", href: "#gallery" },
  imageSrc = "/media/tapfuma/tm-15-3x4-1600.webp",
  imageAlt = "Tapfuma Mawoyo leading worship at the Ark",
  panelImageSrc = "/media/tapfuma/tm-cutout-800.webp",
  panelImageAlt = "Portrait of Tapfuma Mawoyo",
  navItems = [],
  socials = [],
  logos = [],
  note = "Music & Live Worship",
  copyright = "© 2026 Tapfuma Mawoyo",
  legalLinks = [],
  credit = "Built by Cornerstone Digital",
  creditHref = "https://cornerstonedg.com",
  emblem = DEFAULT_EMBLEM_PATHS,
  lightUntilInView = false,
  glassPanel = false,
  className = "",
}: FooterRecordPanelProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const kitMotion = useKitMotion();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const words = title.split(" ");
  const wordLines = useWordLines(headingRef, title);
  const doubledLogos = [...logos, ...logos];

  return (
    <section
      aria-label="Footer"
      className={
        lightUntilInView
          ? `relative isolate h-svh min-h-[40rem] overflow-hidden bg-[color-mix(in_srgb,var(--background)_calc(var(--join-dark,1)*100%),var(--tint-3))] text-foreground lg:min-h-[44rem] ${className}`
          : `relative isolate h-svh min-h-[40rem] overflow-hidden bg-[color-mix(in_srgb,var(--tint-2)_30%,var(--background))] text-foreground lg:min-h-[44rem] ${className}`
      }
    >
      {lightUntilInView && (
        <PebbleOverlay
          blend="screen"
          opacity="calc(1 - var(--join-dark, 1))"
          className="[background-position:0_var(--join-y,0px)]"
        />
      )}
      <PebbleOverlay
        src={TEXTURES.leather}
        tile="var(--pebble-tile, 480px)"
        blend="overlay"
        opacity={lightUntilInView ? "var(--join-dark, 1)" : 1}
        className={lightUntilInView ? "[background-position:0_var(--join-y,0px)]" : ""}
      />

      <div className="absolute bottom-0 right-[-14%] top-[32%] w-[60%] lg:right-0 lg:top-0 lg:w-[25%]">
        <Media
          src={imageSrc}
          alt={imageAlt}
          loading="lazy"
          decoding="async"
          sizes="(min-width: 880px) 25vw, 60vw"
          className="h-full w-full object-cover object-[50%_28%]"
        />
      </div>

      <div className="relative z-10 flex h-full flex-col items-start justify-center px-[1.5rem] pb-[6rem] pt-[8rem] lg:items-center lg:px-[clamp(12rem,18vw,17rem)] lg:pb-[4rem] lg:pt-0">
        <svg
          viewBox="0 0 160 140"
          fill="none"
          aria-hidden="true"
          className="w-[clamp(5.5rem,11vw,10rem)] text-accent"
        >
          <motion.path
            d="M38 52c10-18 34-30 46-22 9 6-2 30-14 52-9 17-18 34-12 36 8 3 22-38 34-64 6-13 14-22 18-18 5 6-12 54-20 76 14-24 34-44 62-46"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reducedMotion ? false : { pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.6, ease: [0.65, 0.05, 0.36, 1] }}
          />
        </svg>

        <h2
          ref={headingRef}
          className="mt-[1.5rem] max-w-[3.6em] text-left text-[length:clamp(3.875rem,9.86vw,9rem)] uppercase leading-[0.83] text-primary lg:mt-[1.25rem] lg:max-w-[7.5em] lg:text-center"
        >
          <div className="sr-only">{title}</div>
          <div aria-hidden="true">
            {words.map((word, idx) => (
              <div
                key={`${idx}-${word}`}
                data-word
                className="mr-[0.22em] inline-block pb-[0.08em] -mb-[0.08em] last:mr-0"
              >
                <motion.div
                  initial={
                    reducedMotion
                      ? false
                      : { clipPath: "polygon(0 0, 0 0, -20% 100%, -20% 100%)" }
                  }
                  whileInView={{
                    clipPath: "polygon(0 0, 120% 0, 100% 100%, -20% 100%)",
                  }}
                  viewport={{ once: true }}
                  transition={{
                    duration: kitMotion.slow,
                    ease: [0.65, 0.05, 0.36, 1],
                    delay: 0.15 + (wordLines[idx] ?? 0) * 0.18,
                  }}
                >
                  {word}
                </motion.div>
              </div>
            ))}
          </div>
        </h2>

        {primaryButton && (
          <motion.a
            href={primaryButton.href}
            initial={reducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{
              duration: kitMotion.base,
              ease: [0.16, 1, 0.3, 1],
              delay: 0.5,
            }}
            className="btn-primary mt-[2rem] min-h-[4rem] w-[12.8rem] bg-secondary text-[length:1.125rem] text-secondary-foreground [&::before]:bg-primary lg:mt-[3.25rem] lg:min-h-[5.5rem] lg:w-[17rem] lg:text-[length:1.375rem]"
          >
            <p className="btn-label text-secondary-foreground">{primaryButton.text}</p>
          </motion.a>
        )}
      </div>

      {logos.length > 0 && (
        <div className="absolute inset-x-0 bottom-[1.75rem] z-10 overflow-hidden lg:bottom-[2rem]">
          <div
            className={`flex w-max items-center ${
              reducedMotion ? "" : "animate-marquee-horizontal [animation-duration:45s]"
            }`}
          >
            {doubledLogos.map((logo, idx) => (
              <div
                key={`${idx}-${logo.imageSrc}`}
                aria-hidden={idx >= logos.length}
                className="shrink-0 px-[clamp(1.75rem,3.6vw,3.5rem)]"
              >
                <Media
                  src={logo.imageSrc}
                  alt={idx >= logos.length ? "" : (logo.imageAlt ?? "")}
                  loading="lazy"
                  decoding="async"
                  sizes="10rem"
                  className="h-[2.5rem] w-auto max-w-[9rem] object-contain opacity-70"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <motion.div
        animate={
          reducedMotion || glassPanel
            ? undefined
            : { y: [0, -9, 0], rotate: [-1.6, 1.8, -1.6] }
        }
        transition={{ duration: 4.4, ease: "easeInOut", repeat: Infinity }}
        className="absolute inset-y-[1rem] left-[1rem] z-20 hidden w-[21.75rem] text-card-foreground lg:block"
      >
        {glassPanel ? (
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-[1rem] border border-[color-mix(in_srgb,var(--foreground)_16%,transparent)] bg-[color-mix(in_srgb,var(--card)_38%,transparent)] shadow-[inset_0_1px_0_color-mix(in_srgb,var(--foreground)_18%,transparent),0_1.5rem_3rem_-1rem_rgb(0_0_0/0.45)] backdrop-blur-[18px] backdrop-saturate-[1.4]"
          />
        ) : (
          <>
            <div
              aria-hidden="true"
              className="absolute left-0 top-0 h-[52%] w-[16rem] rounded-[1rem] bg-card"
            />
            <div
              aria-hidden="true"
              className="absolute bottom-0 left-0 h-[50%] w-full rounded-[1rem] bg-card"
            />
            <PebbleOverlay opacity={0.5} className="rounded-[1rem]" />
          </>
        )}

        <div className="relative flex h-full flex-col p-[1.625rem]">
          <svg
            viewBox="0 0 37 43"
            fill="currentColor"
            aria-hidden="true"
            className="h-[2.5rem] w-auto self-start opacity-80"
          >
            {emblem.map((d, idx) => (
              <path key={idx} d={d} fillRule="evenodd" />
            ))}
          </svg>

          <ul className="mt-auto flex flex-col">
            {navItems.map((item, idx) => (
              <li key={`${idx}-${item.href}`}>
                <a
                  href={item.href}
                  className="group block text-[length:clamp(1.5rem,2vw,1.8rem)] font-[800] leading-[1.82] tracking-[-0.01em]"
                >
                  <div className="relative inline-block transition-transform duration-[380ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-[2px] group-focus-visible:-translate-y-[2px]">
                    <p>{item.name}</p>
                    <p
                      aria-hidden="true"
                      className="absolute inset-0 text-secondary transition-[clip-path] duration-[380ms] ease-[cubic-bezier(0.16,1,0.3,1)] [clip-path:polygon(0_-15%,0_-15%,-18%_115%,0_115%)] group-hover:[clip-path:polygon(0_-15%,118%_-15%,100%_115%,0_115%)] group-focus-visible:[clip-path:polygon(0_-15%,118%_-15%,100%_115%,0_115%)]"
                    >
                      {item.name}
                    </p>
                  </div>
                </a>
              </li>
            ))}
          </ul>

          <div className="mt-auto">
            <div className="flex items-center justify-between gap-[1rem]">
              {panelImageSrc ? (
                <Media
                  src={panelImageSrc}
                  alt={panelImageAlt}
                  loading="lazy"
                  decoding="async"
                  sizes="6rem"
                  className="h-[4rem] w-[5rem] object-contain"
                />
              ) : (
                <div />
              )}

              <div className="flex items-center gap-[1rem]">
                {socials.map((soc, idx) => {
                  const isExternal = /^https?:\/\//i.test(soc.href);
                  return (
                    <a
                      key={`${idx}-${soc.label}`}
                      href={soc.href}
                      aria-label={soc.label}
                      target={isExternal ? "_blank" : undefined}
                      rel={isExternal ? "noopener noreferrer" : undefined}
                      className="size-[1.375rem] text-card-foreground/80 transition-colors duration-300 hover:text-secondary"
                    >
                      <SocialIcon icon={soc.icon} />
                    </a>
                  );
                })}
              </div>
            </div>

            <div className="mt-[1.5rem] grid grid-cols-[1fr_auto] gap-x-[1rem] gap-y-[0.5rem] border-t border-card-foreground/20 pt-[1.25rem] text-[length:var(--text-small)] leading-[1.4] text-card-foreground/70">
              <p>{note}</p>
              <div className="flex gap-[1rem]">
                {legalLinks.map((lnk, idx) => (
                  <a
                    key={`${idx}-${lnk.text}`}
                    href={lnk.href}
                    className="transition-colors duration-300 hover:text-card-foreground"
                  >
                    {lnk.text}
                  </a>
                ))}
              </div>
              <p className="whitespace-nowrap">{copyright}</p>
              {creditHref ? (
                <a
                  href={creditHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="whitespace-nowrap transition-colors duration-300 hover:text-card-foreground"
                >
                  {credit}
                </a>
              ) : (
                <p className="whitespace-nowrap">{credit}</p>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      <div className="absolute inset-x-[1.5rem] bottom-[1.25rem] z-20 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[length:var(--text-small)] leading-[1.4] text-foreground/70 lg:hidden">
        <p>{copyright}</p>
        {creditHref ? (
          <a
            href={creditHref}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors duration-300 hover:text-foreground"
          >
            {credit}
          </a>
        ) : (
          <p>{credit}</p>
        )}
      </div>
    </section>
  );
}

