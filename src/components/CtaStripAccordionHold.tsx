import { useState, type CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "../lib/cn";
import { Media } from "../lib/Media";
import { PebbleOverlay } from "./PebbleTexture";

const REVEAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export interface CtaStripItem {
  imageSrc: string;
  imageAlt?: string;
}

export interface CtaStripAccordionHoldProps {
  title: string;
  name: string;
  description: string;
  items: CtaStripItem[];
  primaryButton: { text: string; href: string };
  underlay?: number;
  ariaLabel?: string;
  className?: string;
}

export default function CtaStripAccordionHold({
  title,
  name,
  description,
  items,
  primaryButton,
  underlay = 60,
  ariaLabel,
  className,
}: CtaStripAccordionHoldProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const [activeIdx, setActiveIdx] = useState(0);

  const revealProps = (delay: number) => ({
    initial: reducedMotion ? false : { opacity: 0, y: 26 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0 },
    transition: { duration: 0.7, ease: REVEAL_EASE, delay },
  });

  return (
    <section
      aria-label={ariaLabel ?? title}
      style={
        {
          "--underlay": `${underlay + 100}svh`,
          "--underlay-hold": `${underlay}svh`,
        } as CSSProperties
      }
      className={cn(
        "relative isolate z-0 text-[var(--tint-2)] lg:mt-[calc(var(--underlay)*-1)] lg:bg-[var(--tint-3)]",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[var(--tint-3)] [clip-path:polygon(0_10vw,100%_0,100%_100%,0_100%)] lg:[clip-path:none]"
      >
        <div className="relative h-full bg-[var(--tint-3)] lg:sticky lg:top-0 lg:h-svh">
          <PebbleOverlay blend="screen" className="[background-position:0_100%]" />
        </div>
      </div>

      <div className="mx-auto w-[var(--container)] pb-[var(--section-space)] pt-[calc(10vw+var(--section-space)*0.6)] lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:pb-[clamp(1.5rem,4svh,2.5rem)] lg:pt-[clamp(4.5rem,11svh,6.5rem)]">
        <motion.h2
          {...revealProps(0)}
          className="text-balance text-[length:clamp(2.75rem,9.2vw,5.8rem)] uppercase leading-[0.9] [font-family:var(--font-heading)] [font-weight:var(--heading-weight)] [overflow-wrap:anywhere] lg:text-[length:clamp(2.75rem,min(7vw,10svh),5.8rem)]"
        >
          {title}
        </motion.h2>

        <ul className="mt-[clamp(1.25rem,2.4vw,2rem)] flex gap-3 overflow-x-auto [scrollbar-width:none] lg:mt-[clamp(1rem,2.4svh,1.75rem)] lg:min-h-0 lg:flex-1 lg:gap-2 lg:overflow-visible">
          {items.map((item, idx) => (
            <motion.li
              key={idx}
              {...revealProps(0.08 + idx * 0.08)}
              onPointerEnter={() => setActiveIdx(idx)}
              onClick={() => setActiveIdx(idx)}
              style={{ flexGrow: activeIdx === idx ? 4.2 : 1 }}
              className="h-[min(100vw,24rem)] w-[min(64vw,15.625rem)] shrink-0 overflow-hidden transition-[flex-grow] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] lg:h-full lg:w-auto lg:min-w-0 lg:shrink lg:basis-0"
            >
              <Media
                src={item.imageSrc}
                alt={item.imageAlt ?? ""}
                loading="eager"
                decoding="async"
                sizes="(min-width: 880px) 35vw, 65vw"
                className={cn(
                  "h-full w-full object-cover transition-[filter] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
                  activeIdx === idx ? "grayscale-0" : "grayscale"
                )}
              />
            </motion.li>
          ))}
        </ul>

        <motion.div
          {...revealProps(0.05)}
          className="mt-[clamp(1.25rem,2.4vw,1.75rem)] flex flex-col items-start gap-[1.25rem] lg:mt-[clamp(1rem,2.4svh,1.75rem)] lg:grid lg:shrink-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] lg:items-center lg:gap-[var(--gap)]"
        >
          <h3 className="max-w-[9em] font-sans text-[length:clamp(1.125rem,1.7vw,1.375rem)] font-[800] leading-[1.05] tracking-[-0.015em] text-[var(--band-ink,var(--background))] [overflow-wrap:anywhere]">
            {name}
          </h3>
          <p className="max-w-[24em] text-[length:var(--text-body-lg)] leading-[1.6] text-[var(--band-ink,var(--background))]">
            {description}
          </p>
          <a href={primaryButton.href} className="btn-secondary">
            <p className="btn-label">{primaryButton.text}</p>
          </a>
        </motion.div>
      </div>

      <div aria-hidden="true" className="hidden h-[var(--underlay-hold)] lg:block" />
    </section>
  );
}

