import { useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import * as THREE from "three";
import { cn } from "../lib/cn";
import { resolveMediaSrc } from "../lib/mediaSrc";
import { Media } from "../lib/Media";
import { useKitMotion } from "../lib/kitMotion";
import { introSignal } from "../lib/introSignal";
import { GoldCardFace } from "./GoldCardFace";
import { LightOverlay, PebbleOverlay, TEXTURES } from "./PebbleTexture";
import { useNextSectionStack } from "../lib/sectionNeighbour";

const SIGNATURE_EASE: [number, number, number, number] = [0.65, 0.05, 0.36, 1];
const PIVOT: [number, number] = [0.504, 0.667];
const BASE_DELAY = 0.55;

const DEFAULT_SIG_MASKS = [
  {
    t: "1,0.07,-0.07,1,320.68,179.31",
    cap: "round" as const,
    d: "M-140.22,214.66 C-140.22,214.66 -108.48,100.62 -82.41,-0.12 C-63.42,-73.51 -47.16,-139.01 -49.71,-152.29 C-55.72,-183.57 -121.57,-120.8 -147.39,-61.77 C-180.68,14.34 -183.89,74.04 -51.37,-9.03 C-61.33,13.78 -81.38,107.73 -81.38,107.73 C-81.38,107.73 -32.97,0.32 44.79,-3.81 C87.59,-6.09 130.11,8.12 130.11,8.12",
  },
  {
    t: "1,0.05,-0.05,1,313.4,197.73",
    cap: "butt" as const,
    d: "M-105.21,16.13 C-105.21,16.13 -137.04,190.74 -137.04,190.74",
  },
  {
    t: "1,0,0,1,233.5,196.5",
    cap: "butt" as const,
    d: "M-133.36,189.56 C-133.36,189.56 -42.5,-125.99 -57.23,-154.23 C-71.96,-182.47 -144.41,-125.99 -177.56,-70.74 C-219.51,-0.82 -237.72,31.17 -105.12,-3.21",
  },
  {
    t: "1,0,0,1,233.5,196.5",
    cap: "round" as const,
    d: "M-105.21,16.13 C-105.21,16.13 -137.04,190.74 -137.04,190.74",
  },
];

const DEFAULT_SIG_GLYPHS = [
  {
    mask: 0,
    t: "2.27,0,0,2.27,214.31,156.93",
    t2: "1,0,0,1,52.15,27.3",
    d: "M-51.9,-6.12 C-51.4,-7.54 -49.19,-8.44 -46.97,-9.13 C-42.54,-8.84 -38.96,-12.39 -37.46,-14.02 C-38.2,-4.11 -40.67,7.43 -45.47,17.53 C-47.81,22.58 -48.77,24.23 -45.98,25.61 C-41.85,27.05 -39.01,22.65 -37.56,20.78 C-22.8,2.52 -8.97,-9.34 12.36,-13.1 C20.4,-14.55 28.25,-13.43 39.81,-10.8 C47.4,-9.17 48.69,-7.81 49.54,-7.77 C51.2,-7.68 51.9,-9.35 51.38,-11.07 C50.54,-14.15 47.31,-15.73 40.64,-18.17 C32.54,-20.93 21.91,-23.07 12.35,-21.46 C-6.34,-18.16 -21.19,-9.66 -36.22,8.16 C-33.07,-0.51 -32.23,-9.28 -28.91,-21.41 C-28.07,-24.45 -32.6,-27.05 -35.3,-24.67 C-40.18,-20.42 -44.14,-17.25 -48.41,-15.24",
  },
  {
    mask: 0,
    t: "2.27,0,0,2.27,131.53,8.78",
    t2: "1,0,0,1,36.11,82.78",
    d: "M30.04,-79.72 C19.56,-82.53 -0.54,-68.28 -16.8,-44.2 C-16.8,-44.2 -35.86,-14.73 -29.65,2.27 C-24.94,7.98 -14.52,8.78 1.01,3.09 C0.52,4.38 0.03,5.64 -0.44,6.9 C-1.42,10.61 -2.79,14.1 -3.57,16.18 C-6.48,23.94 -7.55,27.91 -10.17,35.59 C-12.7,43.01 -17.04,53.46 -20.96,69.57 C-22.47,75.92 -23.47,79.29 -22.21,81.13 C-21.48,82.15 -19.33,82.53 -18.14,80.82 C-16.78,78.93 -16.28,77.06 -14.91,71.86 C-11.74,59.74 -2.24,30.6 7.82,0.33 C8.32,-1.09 11.01,-7.8 11.8,-9.98 C11.8,-9.98 11.76,-10.04 11.76,-10.04 C17.46,-26.06 24.31,-41.89 30.44,-58.45 C33.07,-65.62 35.86,-78.16 30.04,-79.72z M26.73,-62.41 C23.21,-51.98 15.05,-35.32 7.54,-15.09 C7.54,-15.09 7.53,-15.09 7.53,-15.09 C7.53,-15.09 7.14,-14.04 7.14,-14.04 C7.14,-14.04 7.14,-14.03 7.14,-14.03 C6.01,-10.96 4.9,-7.82 3.83,-4.6 C-5.02,0.8 -13.97,3.36 -19.8,1.3 C-23.84,-0.11 -25.84,-4.61 -24.59,-8.75 C-24.59,-8.75 -19.33,-28.41 -19.33,-28.41 C-19.33,-28.41 -19.3,-28.4 -19.3,-28.4 C-17.39,-31.97 -15.24,-35.58 -12.86,-39.2 C-12.86,-39.2 -12.86,-39.21 -12.86,-39.21 C-12.86,-39.21 -12.75,-39.37 -12.75,-39.37 C-12.75,-39.37 -12.75,-39.37 -12.75,-39.37 C-5.05,-51.04 5.11,-62.73 17.91,-72.54 C21.17,-74.54 25.97,-76.57 28.17,-75.97 C30.84,-75.26 29.66,-71.29 26.73,-62.41z",
  },
  {
    mask: 1,
    t: "2.27,0,0,2.27,159.5,210.06",
    t2: "1,0,0,1,12.86,38.37",
    d: "M10.42,-37.51 C8.99,-38.12 7.58,-37.16 6.59,-35.18 C2.92,-28.21 -0.69,-18.47 -2.63,-10.65 C-4.53,-3.04 -6.18,9.05 -10.1,25.16 C-11.6,31.51 -12.61,34.88 -11.35,36.72 C-10.62,37.74 -8.46,38.12 -7.28,36.41 C-5.92,34.52 -5.42,32.65 -4.05,27.45 C-4.05,27.45 12.61,-36.57 10.42,-37.51z",
  },
  {
    mask: 2,
    t: "2.27,0,0,2.27,16.17,23.77",
    t2: "1,0,0,1,39.61,78.4",
    d: "M33.76,-47.43 C37.03,-58.5 39.36,-71.21 33.29,-75.7 C29.56,-78.15 22.23,-77.87 14.93,-73.59 C-3.45,-63.57 -24.19,-41.84 -33.58,-18.3 C-36.32,-11.75 -39.36,-2.81 -35.74,2.56 C-32.09,8 -22.78,7.61 -16.3,7.32 C-10.13,6.92 -3.56,4.78 1.46,3.19 C4.55,2.36 5.65,-1.14 5.13,-2.05 C4.13,-2.7 2.53,-1.09 -2.68,0.13 C-10.61,2.11 -17.85,2.62 -25.09,0.89 C-29.88,-0.23 -32.74,-1.76 -30.64,-10.23 C-26.5,-26.58 -9.18,-50.01 7.33,-64.03 C14.59,-69.96 21.99,-73.42 28.65,-72.13 C33.19,-71.24 32.3,-64.12 31.05,-59.01 C29.53,-52.5 28.31,-48.35 26.76,-42.06 C24.99,-35.85 24.05,-32.47 22.73,-27.51 C21.14,-21.59 19.94,-18.47 17.31,-9.53 C7.86,16.81 3.16,44.39 1.2,52.19 C0.78,53.83 0.42,55.16 0.03,56.54 C-0.37,57.97 -0.71,58.64 -1.24,60.34 C-4.76,72.66 -3.24,67.44 -4.53,71.43 C-6.27,76.81 -4.12,78.15 -2.33,77.8 C0.09,77.63 1,75.29 2.97,67.78 C6.1,55.74 10.11,36.25 19.43,1.47",
  },
  {
    mask: 3,
    t: "2.27,0,0,2.27,91.6,216.61",
    t2: "1,0,0,1,8.87,35.99",
    d: "M-1.12,10.06 C0.81,-2.43 2.89,-12.42 7.7,-31.09 C8.62,-34.6 3.57,-35.74 2.45,-31.57 C-1.07,-19.24 -6.95,12.65 -8.2,28.48 C-8.62,34.13 -6.68,35.74 -4.88,35.4 C-2.73,35.24 -2.83,30.38 -2.77,26.69",
  },
];

const SIG_TIMINGS = [
  { index: 2, at: 0, duration: 0.75 },
  { index: 3, at: 0.7, duration: 0.25 },
  { index: 0, at: 1, duration: 1.1 },
  { index: 1, at: 2, duration: 0.25 },
];

const VERTEX_SHADER = `
uniform vec4 uRect;
uniform vec2 uPivot;
uniform vec2 uAnchor;
uniform float uZoom;
uniform vec2 uLockAnchor;
uniform float uLockZoom;
uniform vec2 uView;
uniform vec2 uTiltCenter;
uniform vec2 uTilt;
varying vec2 vUv;
varying vec2 vLock;
vec2 place(vec2 anchor, float zoom) {
  vec2 rest = mix(uRect.xy, uRect.zw, uv);
  vec2 pivot = mix(uRect.xy, uRect.zw, uPivot);
  return anchor + (rest - pivot) * zoom;
}
void main() {
  vUv = uv;
  vLock = place(uLockAnchor, uLockZoom) * 0.5 + 0.5;
  vec2 half_ = uView * 0.5;
  vec2 p = place(uAnchor, uZoom) * half_ - uTiltCenter;
  float down = -p.y;
  float y1 = down * cos(uTilt.y);
  float z1 = down * sin(uTilt.y);
  float x2 = p.x * cos(uTilt.x) + z1 * sin(uTilt.x);
  float z2 = -p.x * sin(uTilt.x) + z1 * cos(uTilt.x);
  float w = (1400.0 - z2) / 1400.0;
  gl_Position = vec4((uTiltCenter * w + vec2(x2, -y1)) / half_, 0.0, w);
}
`;

const FRAGMENT_SHADER = `
uniform sampler2D uDiffuse;
uniform sampler2D uDepth;
uniform sampler2D uAlpha;
uniform sampler2D uMask;
uniform sampler2D uTint;
uniform sampler2D uLogo;
uniform sampler2D uRefl;
uniform vec2 uPointer;
uniform float uScroll;
uniform float uLens;
uniform float uMaskEdge;
uniform vec2 uCell;
uniform vec2 uRes;
uniform float uVideoAspect;
uniform float uReveal;
uniform float uLensIn;
varying vec2 vUv;
varying vec2 vLock;

vec2 lensVideoUv(vec2 pUv) {
  float side = smoothstep(0.485, 0.519, pUv.x);
  float lensCx = mix(0.43923, 0.56503, side);
  float vidCx = mix(0.44, 0.51, side);
  float vx = vidCx + ((pUv.x - lensCx) / 0.092287) * 0.505;
  float lensT = (pUv.y - 0.6135) / (0.6975 - 0.6135);
  float vy = mix(0.40, 0.975, lensT);
  return vec2(vx, vy);
}

vec3 rgb2hsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1.0e-10)), d / (q.x + 1.0e-10), q.x);
}
vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}
vec3 grade(vec3 rgb, float sat, float bright) {
  vec3 hsv = rgb2hsv(rgb);
  hsv.y = clamp(hsv.y * sat, 0.0, 1.0);
  hsv.z = clamp(hsv.z * bright, 0.0, 1.0);
  return hsv2rgb(hsv);
}
vec3 overlayBlend(vec3 base, vec3 top) {
  return mix(2.0 * base * top, 1.0 - 2.0 * (1.0 - base) * (1.0 - top), step(0.5, base));
}

void main() {
  float depth = texture2D(uDepth, vUv).r;
  vec2 shift = vec2(0.0, -uScroll * 0.018);
  vec2 uv = vUv + shift * (depth - 0.5);
  vec3 base = texture2D(uDiffuse, uv).rgb;
  float alpha = texture2D(uAlpha, uv).r;
  float maskValue = texture2D(uMask, uv).r;
  float feather = max(fwidth(maskValue), 0.002);
  float edge = smoothstep(uMaskEdge - feather, uMaskEdge + feather, maskValue) * 0.75 * uLens;
  vec2 videoUv = lensVideoUv(uv) + vec2(-0.025 * uPointer.x, 0.018 * uPointer.y);
  float reveal = 1.0 - smoothstep(uReveal * 1.25 - 0.25, uReveal * 1.25, vUv.y);
  float lens = edge * uLensIn * reveal;
  vec3 color = base;
  if (lens > 0.001) {
    vec3 refl = texture2D(uRefl, clamp(videoUv, 0.0, 1.0)).rgb;
    vec3 lensColor = grade(refl, 0.75, 0.6) * 1.3;
    vec2 crt = vLock;
    float gx = crt.x / uCell.x * 6.2831853;
    vec3 grille = 0.5 + 0.5 * vec3(sin(gx), sin(gx + 2.0944), sin(gx + 4.1888));
    lensColor *= mix(vec3(1.0), 0.62 + 0.76 * grille, 0.25);
    lensColor *= 1.0 - 0.19 * (0.5 + 0.5 * sin(crt.y / uCell.y * 6.2831853));
    lensColor *= 1.11;
    vec4 shade = texture2D(uTint, uv);
    lensColor = mix(lensColor, overlayBlend(lensColor, grade(shade.rgb, 2.8, 1.0)), shade.a);
    vec4 logo = texture2D(uLogo, uv);
    lensColor = mix(lensColor, lensColor * logo.rgb, logo.a * 0.2);
    color = mix(base, lensColor, lens);
  }
  gl_FragColor = vec4(color, alpha * reveal);
}
`;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep01 = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (v: number) => 1 - (1 - clamp01(v)) ** 3;

export interface LensOutline {
  size: [number, number];
  lenses: [number, number][][];
}

const buildSplinePath = (pts: [number, number][]): string => {
  const len = pts.length;
  const at = (idx: number) => pts[(idx + len) % len];
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  pts.forEach((pt, idx) => {
    const [prev, next, next2] = [at(idx - 1), at(idx + 1), at(idx + 2)];
    const c1 = [pt[0] + (next[0] - prev[0]) / 6, pt[1] + (next[1] - prev[1]) / 6];
    const c2 = [next[0] - (next2[0] - pt[0]) / 6, next[1] - (next2[1] - pt[1]) / 6];
    d += ` C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${next[0]} ${next[1]}`;
  });
  return `${d}Z`;
};

const buildLensMaskTexture = ({ size, lenses }: LensOutline): THREE.CanvasTexture | null => {
  const canvas = document.createElement("canvas");
  canvas.width = size[0];
  canvas.height = size[1];
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, size[0], size[1]);
  ctx.fillStyle = "#fff";
  lenses.forEach((poly) => ctx.fill(new Path2D(buildSplinePath(poly))));
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
};

export interface HeroPortraitSignatureDepthProps {
  title?: string;
  heading?: string;
  backgroundText?: string;
  description?: string;
  cardText?: string;
  imageSrc?: string;
  imageAlt?: string;
  diffuseSrc?: string;
  depthSrc?: string;
  alphaSrc?: string;
  lensMaskSrc?: string;
  lensTintSrc?: string;
  lensLogoSrc?: string;
  lensOutline?: LensOutline;
  reflectionSrc?: string;
  reflectionVideoSrc?: string;
  wordmarkSrcs?: string[];
  cardImageSrc?: string;
  cardImageAlt?: string;
  signatureText?: string;
  ariaLabel?: string;
  className?: string;
}

export default function HeroPortraitSignatureDepth({
  title = "Tapfuma",
  heading,
  backgroundText,
  description = "",
  cardText = "",
  imageSrc = "/media/tapfuma/hero-portrait-mobile-1600.webp",
  imageAlt = "Portrait of Tapfuma Mawoyo.",
  diffuseSrc = "/media/tapfuma/hero-diffuse-1600.webp",
  depthSrc = "/media/tapfuma/hero-depth-1600.webp",
  alphaSrc = "/media/tapfuma/hero-alpha-1600.webp",
  lensMaskSrc = "/media/tapfuma/hero-lens-1600.webp",
  lensTintSrc = "/media/tapfuma/hero-tint-1600.webp",
  lensLogoSrc = "",
  lensOutline,
  reflectionSrc = "/media/tapfuma/tm-15-3x4-1600.webp",
  reflectionVideoSrc = "/media/tapfuma/hero-video.mp4",
  wordmarkSrcs = [],
  cardImageSrc = "/media/tapfuma/tm-08-3x4-1600.webp",
  cardImageAlt = "Portrait of Tapfuma Mawoyo.",
  signatureText,
  ariaLabel = "Hero section",
  className,
}: HeroPortraitSignatureDepthProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const portraitBoxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackImgRef = useRef<HTMLImageElement>(null);
  const maskUid = useId().replace(/:/g, "");

  useNextSectionStack(sectionRef);

  const reducedMotion = Boolean(useReducedMotion());
  const { ease: kitEase, slow: kitSlow } = useKitMotion();
  const [revealed, setRevealed] = useState(false);
  const hasDepthMaps = Boolean(diffuseSrc && depthSrc && alphaSrc);

  useEffect(() => {
    if (!introSignal.isClaimed()) {
      setRevealed(true);
      return;
    }
    const nav = document.querySelector<HTMLElement>('nav[aria-label="Main"]');
    if (nav && !introSignal.isRevealed()) {
      nav.style.opacity = "0";
    }
    let timer = 0;
    const unsub = introSignal.onReveal(() => {
      setRevealed(true);
      timer = window.setTimeout(
        () => {
          if (nav) {
            nav.style.transition = "opacity 1.4s cubic-bezier(0.33, 1, 0.68, 1)";
            nav.style.opacity = "";
          }
        },
        reducedMotion ? 0 : 1300
      );
    });
    return () => {
      unsub();
      window.clearTimeout(timer);
      if (nav) {
        nav.style.opacity = "";
      }
    };
  }, [reducedMotion]);

  useEffect(() => {
    const portraitBox = portraitBoxRef.current;
    const canvas = canvasRef.current;
    const finishReady = () => {
      introSignal.markReady();
      if (!introSignal.isClaimed()) {
        introSignal.reveal();
      }
    };

    if (!portraitBox || !canvas || reducedMotion || !hasDepthMaps) {
      finishReady();
      return;
    }

    const stageEl = canvas.parentElement;
    if (!stageEl) return;

    let disposed = false;
    let rafId = 0;
    let inViewport = true;
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        powerPreference: "high-performance",
      });
    } catch {
      finishReady();
      return;
    }

    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const whiteTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    whiteTex.needsUpdate = true;

    const clearTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
    clearTex.needsUpdate = true;

    const uniforms = {
      uDiffuse: { value: whiteTex as THREE.Texture },
      uDepth: { value: whiteTex as THREE.Texture },
      uAlpha: { value: whiteTex as THREE.Texture },
      uMask: { value: whiteTex as THREE.Texture },
      uTint: { value: whiteTex as THREE.Texture },
      uLogo: { value: whiteTex as THREE.Texture },
      uRefl: { value: whiteTex as THREE.Texture },
      uPointer: { value: new THREE.Vector2() },
      uScroll: { value: 0 },
      uLens: { value: 0 },
      uMaskEdge: { value: lensOutline ? 0.5 : 0.36 },
      uCell: { value: new THREE.Vector2(6 / window.innerWidth, 5 / window.innerHeight) },
      uRes: { value: new THREE.Vector2(1, 1) },
      uVideoAspect: { value: 16 / 9 },
      uRect: { value: new THREE.Vector4(-1, -1, 1, 1) },
      uPivot: { value: new THREE.Vector2(...PIVOT) },
      uAnchor: { value: new THREE.Vector2() },
      uZoom: { value: 4 },
      uLockAnchor: { value: new THREE.Vector2() },
      uLockZoom: { value: 4 },
      uView: { value: new THREE.Vector2(1, 1) },
      uTiltCenter: { value: new THREE.Vector2() },
      uTilt: { value: new THREE.Vector2() },
      uReveal: { value: 0 },
      uLensIn: { value: 0 },
    };

    const geom = new THREE.PlaneGeometry(2, 2);
    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
    });
    scene.add(new THREE.Mesh(geom, mat));

    const trackedTextures: THREE.Texture[] = [];
    const ua = navigator.userAgent;
    const safariVer = /^((?!chrome|android).)*safari/i.test(ua)
      ? Number(ua.match(/Version\/(\d+)/)?.[1] ?? 0)
      : Infinity;
    const ffVer = ua.includes("Firefox")
      ? Number(ua.match(/Firefox\/(\d+)\./)?.[1] ?? 0)
      : Infinity;
    const canBitmap =
      typeof createImageBitmap === "function" && safariVer >= 17 && ffVer >= 98;

    const texLoader = new THREE.TextureLoader();
    texLoader.setCrossOrigin("anonymous");

    const bitmapLoader = new THREE.ImageBitmapLoader();
    bitmapLoader.setCrossOrigin("anonymous");
    bitmapLoader.setOptions({
      imageOrientation: "flipY",
      premultiplyAlpha: "none",
      colorSpaceConversion: "none",
    });

    const registerTex = (tex: THREE.Texture) => {
      tex.minFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      trackedTextures.push(tex);
      return tex;
    };

    const loadTex = (url?: string): Promise<THREE.Texture | null> =>
      new Promise((resolve) => {
        if (!url) {
          resolve(null);
          return;
        }
        if (!canBitmap) {
          texLoader.load(
            resolveMediaSrc(url),
            (tex) => resolve(registerTex(tex)),
            undefined,
            () => resolve(null)
          );
          return;
        }
        bitmapLoader.load(
          resolveMediaSrc(url),
          (bmp) => {
            const tex = new THREE.Texture(bmp);
            tex.flipY = false;
            tex.needsUpdate = true;
            resolve(registerTex(tex));
          },
          undefined,
          () => resolve(null)
        );
      });

    let lockZoom = 4;
    const isMobile = () => window.innerWidth < 880;

    const measure = () => {
      const sw = Math.max(1, stageEl.offsetWidth);
      const sh = Math.max(1, stageEl.offsetHeight);
      renderer.setSize(sw, sh, false);
      uniforms.uView.value.set(sw, sh);

      const sRect = stageEl.getBoundingClientRect();
      const pRect = portraitBox.getBoundingClientRect();
      if (sRect.width && sRect.height && pRect.width) {
        const left = (pRect.left - sRect.left) / sRect.width;
        const right = (pRect.right - sRect.left) / sRect.width;
        const top = (pRect.top - sRect.top) / sRect.height;
        const bottom = (pRect.bottom - sRect.top) / sRect.height;

        uniforms.uRect.value.set(left * 2 - 1, 1 - bottom * 2, right * 2 - 1, 1 - top * 2);
        uniforms.uTiltCenter.value.set(
          (left + right - 1) * 0.5 * sRect.width,
          (1 - top - bottom) * 0.5 * sRect.height
        );
        lockZoom = Math.max((3.97 * (isMobile() ? 2.4 : 1) * sRect.width) / pRect.width, 1.47);
      }

      renderer.getDrawingBufferSize(uniforms.uRes.value);
      uniforms.uCell.value.set(6 / window.innerWidth, 5 / window.innerHeight);
    };

    let videoEl: HTMLVideoElement | null = null;
    let videoTex: THREE.VideoTexture | null = null;
    let fallbackReflTex: THREE.Texture | null = null;
    let useStaticRefl = !reflectionVideoSrc;

    const kickLoop = () => {
      syncVideoPlayback();
      if (!rafId && texturesLoaded && inViewport && !document.hidden && !disposed) {
        lastFrameTime = performance.now();
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    if (reflectionVideoSrc) {
      const vid = document.createElement("video");
      videoEl = vid;
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.crossOrigin = "anonymous";
      vid.preload = "auto";
      vid.src = resolveMediaSrc(reflectionVideoSrc);

      const vTex = new THREE.VideoTexture(vid);
      vTex.minFilter = THREE.LinearFilter;
      vTex.generateMipmaps = false;
      videoTex = vTex;

      vid.addEventListener("loadedmetadata", () => {
        if (vid.videoWidth && vid.videoHeight) {
          uniforms.uVideoAspect.value = vid.videoWidth / vid.videoHeight;
        }
      });
      vid.addEventListener("loadeddata", () => kickLoop());
      vid.addEventListener(
        "error",
        () => {
          useStaticRefl = true;
          if (fallbackReflTex) {
            uniforms.uRefl.value = fallbackReflTex;
          }
          kickLoop();
        },
        { once: true }
      );
    }

    const syncVideoPlayback = () => {
      if (!videoEl) return;
      if (inViewport && !document.hidden) {
        videoEl.play().catch(() => {});
      } else {
        videoEl.pause();
      }
    };

    const ro = new ResizeObserver(measure);
    ro.observe(stageEl);
    measure();

    const targetPtr = new THREE.Vector2();
    const smoothPtr = new THREE.Vector2();
    const smoothTilt = new THREE.Vector2();

    const onPointerMove = (e: PointerEvent) => {
      targetPtr.set(
        (e.clientX / window.innerWidth) * 2 - 1,
        1 - (e.clientY / window.innerHeight) * 2
      );
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let texturesLoaded = false;
    let firstFrameRendered = false;
    let revealStartTime = Infinity;
    let prevTiltX = 0;
    let prevTiltY = 0;
    let slowFrames = 0;
    let lastFrameTime = performance.now();

    const renderFrame = (now: number) => {
      rafId = 0;
      if (disposed || !inViewport || document.hidden || !texturesLoaded) return;

      if (!firstFrameRendered) {
        if (!useStaticRefl && (!videoEl || videoEl.readyState < 2)) return;
        if (videoTex && !useStaticRefl) {
          videoTex.needsUpdate = true;
          uniforms.uRefl.value = videoTex;
        }
      }

      const dt = now - lastFrameTime;
      lastFrameTime = now;
      slowFrames = dt > 24 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames > 30 && dpr > 1) {
        dpr = 1;
        slowFrames = 0;
        renderer.setPixelRatio(dpr);
        measure();
      }

      const elapsed = Number.isFinite(revealStartTime) ? (now - revealStartTime) / 1000 : 0;
      const zoomSettle = easeOutCubic(elapsed / 1.4);
      const pointerIn = smoothstep01((elapsed - 1.2) / 0.6);

      const rect = uniforms.uRect.value;
      const anchorX = rect.x + (rect.z - rect.x) * PIVOT[0];
      const anchorY = rect.y + (rect.w - rect.y) * PIVOT[1];
      const lockFactor = 1 - 0.4 * (lockZoom - 1);

      uniforms.uZoom.value = 1.2 - 0.2 * zoomSettle;
      uniforms.uAnchor.value.set(anchorX, anchorY - 0.14 * (1 - zoomSettle));
      uniforms.uReveal.value = easeOutCubic(elapsed / 1.1);
      uniforms.uLensIn.value = smoothstep01((elapsed - 0.6) / 0.8);
      uniforms.uLockZoom.value = lockZoom;
      uniforms.uLockAnchor.value.set(anchorX * lockFactor, anchorY * lockFactor);

      smoothPtr.lerp(targetPtr, 0.07);
      uniforms.uPointer.value.copy(smoothPtr).multiplyScalar(pointerIn);
      uniforms.uScroll.value = Math.min(window.scrollY / window.innerHeight, 1.5);

      smoothTilt.lerp(targetPtr, 0.07);
      const tx = smoothTilt.x * pointerIn;
      const ty = smoothTilt.y * pointerIn;
      if (Math.abs(tx - prevTiltX) > 0.0005 || Math.abs(ty - prevTiltY) > 0.0005) {
        prevTiltX = tx;
        prevTiltY = ty;
        uniforms.uTilt.value.set((tx * 2.5 * Math.PI) / 180, (-ty * 2.1 * Math.PI) / 180);
      }

      renderer.render(scene, camera);

      if (!firstFrameRendered) {
        firstFrameRendered = true;
        canvas.style.opacity = "1";
        if (fallbackImgRef.current) {
          fallbackImgRef.current.style.opacity = "0";
        }
        finishReady();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    const io = new IntersectionObserver(([entry]) => {
      inViewport = entry.isIntersecting;
      kickLoop();
    });
    io.observe(stageEl);
    document.addEventListener("visibilitychange", kickLoop);

    const unsubReveal = introSignal.onReveal(() => {
      revealStartTime = performance.now();
      kickLoop();
    });

    Promise.all(
      [
        diffuseSrc,
        depthSrc,
        alphaSrc,
        lensMaskSrc,
        lensTintSrc,
        lensLogoSrc,
        reflectionSrc,
      ].map(loadTex)
    ).then(([diffuse, depth, alpha, mask, tint, logo, refl]) => {
      if (disposed) return;
      if (!diffuse || !depth || !alpha) {
        finishReady();
        return;
      }
      uniforms.uDiffuse.value = diffuse;
      uniforms.uDepth.value = depth;
      uniforms.uAlpha.value = alpha;
      fallbackReflTex = refl;

      const outlineMask = lensOutline ? buildLensMaskTexture(lensOutline) : null;
      if (outlineMask) trackedTextures.push(outlineMask);

      if ((outlineMask || mask) && tint && (refl || videoTex)) {
        uniforms.uMask.value = outlineMask ?? mask!;
        uniforms.uTint.value = tint;
        uniforms.uLogo.value = logo ?? clearTex;
        uniforms.uLens.value = 1;
      }
      if (useStaticRefl && refl) {
        uniforms.uRefl.value = refl;
      }
      texturesLoaded = true;
      kickLoop();
    });

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      unsubReveal();
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", kickLoop);
      trackedTextures.forEach((tex) => {
        tex.dispose();
        if (canBitmap && tex.image instanceof ImageBitmap) {
          tex.image.close();
        }
      });
      if (videoEl) {
        videoEl.pause();
        videoEl.removeAttribute("src");
        videoEl.load();
      }
      videoTex?.dispose();
      whiteTex.dispose();
      clearTex.dispose();
      geom.dispose();
      mat.dispose();
      renderer.dispose();
      canvas.style.opacity = "0";
      if (fallbackImgRef.current) {
        fallbackImgRef.current.style.opacity = "1";
      }
    };
  }, [
    reducedMotion,
    hasDepthMaps,
    diffuseSrc,
    depthSrc,
    alphaSrc,
    lensMaskSrc,
    lensTintSrc,
    lensLogoSrc,
    reflectionSrc,
    reflectionVideoSrc,
    lensOutline,
  ]);

  const bgSource = (backgroundText ?? title).trim();
  const titleWords = bgSource.split(/\s+/);
  const marqueeRows = [
    titleWords[0] ?? "",
    titleWords.slice(1).join(" ") || titleWords[0] || "",
  ];
  const headingText = heading ?? title;
  const cardDelay = BASE_DELAY + 0.8;
  const bioChars = Array.from(description);

  return (
    <section
      ref={sectionRef}
      aria-label={ariaLabel}
      className={cn(
        "relative z-0 h-svh w-full overflow-hidden lg:sticky lg:top-0 lg:z-[-1] bg-[var(--tint-3)] text-[var(--tint-2)]",
        className
      )}
    >
      <PebbleOverlay blend="screen" />

      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-[calc(8.333%-6svh)] flex h-[112svh] flex-col gap-[2svh]"
      >
        {marqueeRows.map((word, rowIdx) => {
          const wordmark = wordmarkSrcs[rowIdx];
          return (
            <div
              key={rowIdx}
              className="flex flex-[0_0_55svh] items-center overflow-hidden mix-blend-soft-light"
            >
              <motion.div
                initial={reducedMotion ? false : { y: "105%", skewY: 4 }}
                animate={revealed ? { y: "0%", skewY: 0 } : undefined}
                transition={{ duration: 1.2, ease: kitEase, delay: 0.1 + rowIdx * 0.12 }}
                className="flex h-[55svh] items-center"
              >
                <div
                  className="flex h-[55svh] w-max shrink-0 items-center gap-[8vw] px-[4vw]"
                  style={
                    reducedMotion
                      ? { transform: "translateX(-12%)" }
                      : {
                          animation: `${
                            rowIdx ? "marquee-horizontal-reverse" : "marquee-horizontal"
                          } 90s linear infinite`,
                        }
                  }
                >
                  {[0, 1, 2, 3].map((copyIdx) =>
                    wordmark ? (
                      <div key={copyIdx} className="relative h-full shrink-0">
                        <Media
                          src={wordmark}
                          alt=""
                          loading="eager"
                          decoding="async"
                          className="h-full w-auto max-w-none opacity-0"
                        />
                        <div
                          className="absolute inset-0 bg-[var(--background)]"
                          style={{
                            maskImage: `url("${resolveMediaSrc(wordmark)}")`,
                            maskSize: "contain",
                            maskRepeat: "no-repeat",
                            maskPosition: "center",
                            WebkitMaskImage: `url("${resolveMediaSrc(wordmark)}")`,
                            WebkitMaskSize: "contain",
                            WebkitMaskRepeat: "no-repeat",
                            WebkitMaskPosition: "center",
                          }}
                        />
                      </div>
                    ) : (
                      <div
                        key={copyIdx}
                        className="shrink-0 font-[family-name:var(--font-heading)] text-[length:72svh] font-extrabold uppercase leading-[0.8] text-[var(--background)]"
                      >
                        {word}
                      </div>
                    )
                  )}
                </div>
              </motion.div>
            </div>
          );
        })}
      </div>

      <LightOverlay src={TEXTURES.light01} className="z-[5]" />

      <div className="absolute inset-0 z-[6] origin-bottom lg:[transform:scale(calc(1-var(--jj-wipe,0)*0.18))]">
        <Media
          src={imageSrc}
          alt={imageAlt}
          loading="eager"
          fetchPriority="high"
          decoding="async"
          sizes="200vw"
          className={cn(
            "absolute bottom-0 left-1/2 h-[72svh] w-auto max-w-none -translate-x-1/2 object-contain object-bottom",
            hasDepthMaps && "hidden"
          )}
        />
        {hasDepthMaps && (
          <div
            ref={portraitBoxRef}
            className="absolute left-1/2 top-[24svh] aspect-[2432/1750] w-[max(280vw,111svh)] -translate-x-1/2 lg:top-[4.5svh] lg:w-[max(88vw,139svh)]"
          >
            <img
              ref={fallbackImgRef}
              src={resolveMediaSrc(diffuseSrc)}
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              className="absolute inset-0 size-full object-cover"
              style={{
                maskImage: `url("${resolveMediaSrc(alphaSrc)}")`,
                maskSize: "100% 100%",
                maskMode: "luminance",
                WebkitMaskImage: `url("${resolveMediaSrc(alphaSrc)}")`,
                WebkitMaskSize: "100% 100%",
              }}
            />
          </div>
        )}
        {hasDepthMaps && (
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="absolute inset-0 size-full opacity-0"
          />
        )}
      </div>

      <div className="absolute inset-x-0 top-0 z-[7] flex justify-center pt-[2.25rem]">
        <div className="overflow-hidden pb-[0.2em] -mb-[0.2em]">
          <motion.h1
            initial={reducedMotion ? false : { y: "110%" }}
            animate={revealed ? { y: "0%" } : undefined}
            transition={{ duration: kitSlow, ease: kitEase, delay: BASE_DELAY + 0.75 }}
            className="whitespace-nowrap text-[length:clamp(1.25rem,1.6vw,1.6rem)] uppercase leading-[0.9] text-[var(--tint-2)]"
          >
            {headingText}
          </motion.h1>
        </div>
      </div>

      <div className="absolute left-[var(--gutter)] top-[47%] z-[7] hidden w-[clamp(9rem,13.6vw,13rem)] flex-col gap-[1.5rem] lg:flex">
        <div className="flex h-[calc(clamp(6.5rem,10vw,9.5rem)*1.465)] items-end">
          <motion.div
            data-hero-card
            initial={reducedMotion ? false : { opacity: 0, y: 40, rotate: -6 }}
            animate={revealed ? { opacity: 1, y: 0, rotate: 0 } : undefined}
            transition={{ duration: kitSlow, ease: kitEase, delay: cardDelay }}
            className="w-[clamp(6.5rem,10vw,9.5rem)]"
          >
            <motion.div
              animate={reducedMotion ? undefined : { y: [0, -6, 0], rotate: [0, 1, 0] }}
              transition={{ duration: 7, ease: "easeInOut", repeat: Infinity }}
              className="aspect-[144/211] drop-shadow-[0_0.75rem_1.25rem_color-mix(in_srgb,var(--tint-2)_30%,transparent)]"
            >
              <GoldCardFace src={cardImageSrc} alt={cardImageAlt} eager sizes="10rem" />
            </motion.div>
          </motion.div>
        </div>
        <motion.p
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={revealed ? { opacity: 1, y: 0 } : undefined}
          transition={{ duration: kitSlow, ease: kitEase, delay: cardDelay + 0.3 }}
          className="text-pretty text-[length:var(--text-body)] leading-[1.3] text-[var(--band-ink,var(--background))]"
        >
          {cardText}
        </motion.p>
      </div>

      <div className="absolute inset-x-[var(--gutter)] top-[6.5rem] z-[7] flex flex-row-reverse items-start justify-between gap-[1rem] lg:left-auto lg:right-[var(--gutter)] lg:top-[47%] lg:w-[clamp(9rem,13.6vw,13rem)] lg:flex-col lg:items-stretch lg:justify-start lg:gap-[1.5rem]">
        <div className="flex w-[clamp(6.25rem,28vw,7.75rem)] shrink-0 items-end lg:h-[calc(clamp(6.5rem,10vw,9.5rem)*1.465)] lg:w-full">
          {signatureText ? (
            <motion.p
              aria-hidden="true"
              initial={reducedMotion ? false : { clipPath: "inset(-25% 100% -25% -8%)" }}
              animate={revealed ? { clipPath: "inset(-25% -25% -25% -8%)" } : undefined}
              transition={{ duration: 1.6, ease: SIGNATURE_EASE, delay: cardDelay + 0.2 }}
              className="w-full -rotate-[8deg] whitespace-nowrap text-center font-[family-name:var(--font-signature,var(--font-heading))] text-[length:clamp(2.5rem,5vw,4.75rem)] leading-[1.1]"
              style={{
                color: "color-mix(in srgb, var(--accent) 45%, var(--tint-2))",
              }}
            >
              {signatureText}
            </motion.p>
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 467 393"
              fill="none"
              className="h-auto w-full overflow-visible"
            >
              <defs>
                {DEFAULT_SIG_MASKS.map((mask, idx) => {
                  const timing = SIG_TIMINGS.find((t) => t.index === idx);
                  return (
                    <mask
                      key={idx}
                      id={`${maskUid}-sig-${idx}`}
                      maskUnits="userSpaceOnUse"
                      x="0"
                      y="0"
                      width="467"
                      height="393"
                    >
                      <g transform={`matrix(${mask.t})`}>
                        <motion.path
                          d={mask.d}
                          stroke="white"
                          strokeWidth={23}
                          strokeLinecap={mask.cap}
                          fill="none"
                          initial={reducedMotion ? false : { pathLength: 0 }}
                          animate={revealed ? { pathLength: 1 } : undefined}
                          transition={{
                            duration: timing?.duration ?? 0.5,
                            ease: SIGNATURE_EASE,
                            delay: cardDelay + 0.2 + (timing?.at ?? 0),
                          }}
                        />
                      </g>
                    </mask>
                  );
                })}
              </defs>
              {DEFAULT_SIG_GLYPHS.map((glyph, idx) => (
                <g key={idx} mask={`url(#${maskUid}-sig-${glyph.mask})`}>
                  <g transform={`matrix(${glyph.t})`}>
                    <g transform={`matrix(${glyph.t2})`}>
                      <path
                        d={glyph.d}
                        style={{
                          fill: "color-mix(in srgb, var(--accent) 45%, var(--tint-2))",
                        }}
                      />
                    </g>
                  </g>
                </g>
              ))}
            </svg>
          )}
        </div>

        <div className="max-w-[17rem] text-pretty text-[length:var(--text-body)] leading-[1.3] text-[var(--band-ink,var(--background))] lg:max-w-none">
          <div className="sr-only">{description}</div>
          <motion.div
            aria-hidden="true"
            initial={reducedMotion ? false : "hidden"}
            animate={revealed ? "show" : "hidden"}
            variants={{
              hidden: {},
              show: {
                transition: {
                  delayChildren: cardDelay + 0.6,
                  staggerChildren: 0.018,
                },
              },
            }}
          >
            {bioChars.map((ch, idx) => (
              <motion.div
                key={idx}
                className="inline"
                variants={{
                  hidden: { opacity: 0 },
                  show: { opacity: 1, transition: { duration: 0.2 } },
                }}
              >
                {ch}
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}

