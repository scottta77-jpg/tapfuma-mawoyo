import { useEffect, type ImgHTMLAttributes } from "react";
import { motion } from "motion/react";
import "./videoPlayback";
import { buildResponsiveSrcSet, isVideoSrc, resolveMediaSrc } from "./mediaSrc";
import { scheduleEarlyImages } from "./earlyImages";

const IMG_ONLY_PROPS = [
  "alt",
  "onLoad",
  "srcSet",
  "sizes",
  "loading",
  "decoding",
  "fetchPriority",
] as const;

export interface MediaProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src: string;
}

const toVideoProps = (props: MediaProps) => {
  const copy: Record<string, unknown> = { ...props };
  for (const key of IMG_ONLY_PROPS) {
    delete copy[key];
  }
  return {
    ...copy,
    "aria-label": props.alt || undefined,
    onLoadedData: props.onLoad,
    autoPlay: true,
    muted: true,
    loop: true,
    playsInline: true,
  };
};

const toImgProps = (props: MediaProps): ImgHTMLAttributes<HTMLImageElement> => {
  if (props.srcSet) return props;
  const srcSet = buildResponsiveSrcSet(props.src);
  return srcSet ? { ...props, srcSet, sizes: props.sizes ?? "100vw" } : props;
};

export function Media(props: MediaProps) {
  useEffect(scheduleEarlyImages, []);
  const resolved: MediaProps = { ...props, src: resolveMediaSrc(props.src) };
  if (isVideoSrc(resolved.src)) {
    return <video data-webild-media="" {...(toVideoProps(resolved) as Record<string, unknown>)} />;
  }
  return <img data-webild-media="" {...toImgProps(resolved)} />;
}

export function MotionMedia(props: MediaProps) {
  useEffect(scheduleEarlyImages, []);
  const resolved: MediaProps = { ...props, src: resolveMediaSrc(props.src) };
  if (isVideoSrc(resolved.src)) {
    return (
      <motion.video
        data-webild-media=""
        {...(toVideoProps(resolved) as Record<string, unknown>)}
      />
    );
  }
  return <motion.img data-webild-media="" {...(toImgProps(resolved) as Record<string, unknown>)} />;
}

