import type { CSSProperties } from "react";
import { resolveMediaSrc } from "../lib/mediaSrc";

const TEX_BASE = "/media/textures/";

export const TEXTURES = {
  pebble: `${TEX_BASE}tex-pebble-1600.webp`,
  grass: `${TEX_BASE}tex-grass-1600.webp`,
  leather: `${TEX_BASE}tex-leather-1600.webp`,
  paper: `${TEX_BASE}tex-paper-grain-1600.webp`,
  light01: `${TEX_BASE}tex-light-01-1600.webp`,
  light03: `${TEX_BASE}tex-light-03-1600.webp`,
} as const;

export const cssUrl = (src: string) => `url("${resolveMediaSrc(src)}")`;

export const PEBBLE_TILE = "var(--pebble-tile, 480px)";

export const pebbleBgStyle = (src: string = TEXTURES.pebble): CSSProperties => ({
  backgroundImage: cssUrl(src),
  backgroundSize: `${PEBBLE_TILE} ${PEBBLE_TILE}`,
  backgroundRepeat: "repeat",
});

export interface PebbleOverlayProps {
  className?: string;
  blend?: CSSProperties["mixBlendMode"] | string;
  opacity?: CSSProperties["opacity"];
  src?: string;
  tile?: string;
  fixed?: boolean;
  base?: string;
}

export function PebbleOverlay({
  className = "",
  blend = "var(--pebble-blend, multiply)",
  opacity = 1,
  src = TEXTURES.pebble,
  tile = PEBBLE_TILE,
  fixed = false,
  base,
}: PebbleOverlayProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 ${className}`}
      style={
        {
          backgroundColor: base,
          backgroundImage: cssUrl(src),
          backgroundSize: `${tile} ${tile}`,
          backgroundRepeat: "repeat",
          backgroundAttachment: fixed ? "fixed" : undefined,
          backgroundBlendMode: base ? blend : undefined,
          mixBlendMode: base ? undefined : (blend as CSSProperties["mixBlendMode"]),
          opacity,
        } as CSSProperties
      }
    />
  );
}

export interface LightOverlayProps {
  className?: string;
  src?: string;
  opacity?: CSSProperties["opacity"];
  style?: CSSProperties;
}

export function LightOverlay({
  className = "",
  src = TEXTURES.light03,
  opacity = 1,
  style,
}: LightOverlayProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 ${className}`}
      style={{
        backgroundImage: cssUrl(src),
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        mixBlendMode: "soft-light",
        opacity,
        ...style,
      }}
    />
  );
}

