const LAZY_IMG_SELECTOR = 'img[data-webild-media][loading="lazy"]';
const ROOT_MARGIN = "150% 0px";
const BATCH_SIZE = 3;
const DECODE_TIMEOUT_MS = 8000;
const LAZY_VIDEO_SELECTOR = 'video[data-webild-media][preload="none"]';

let imgObserver: IntersectionObserver | null = null;
let videoObserver: IntersectionObserver | null = null;
let scheduled = false;
let draining = false;

const promoteImage = (img: HTMLImageElement) => {
  imgObserver?.unobserve(img);
  if (img.loading === "lazy") {
    img.loading = "eager";
  }
};

const runWhenIdle = (cb: () => void) => {
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(cb, { timeout: 2000 });
  } else {
    setTimeout(cb, 200);
  }
};

const decodeImages = (imgs: HTMLImageElement[]) =>
  Promise.race([
    Promise.allSettled(imgs.map((img) => img.decode())),
    new Promise((resolve) => window.setTimeout(resolve, DECODE_TIMEOUT_MS)),
  ]);

const drainBatch = () => {
  const batch = Array.from(document.querySelectorAll<HTMLImageElement>(LAZY_IMG_SELECTOR)).slice(
    0,
    BATCH_SIZE
  );
  if (!batch.length) {
    draining = false;
    return;
  }
  for (const img of batch) {
    if (img.fetchPriority !== "high") {
      img.fetchPriority = "low";
    }
    promoteImage(img);
  }
  decodeImages(batch).then(() => runWhenIdle(drainBatch));
};

const startDrainAfterHighPriority = () => {
  if (draining) return;
  draining = true;
  const run = () => {
    const highPriority = Array.from(
      document.querySelectorAll<HTMLImageElement>('img[fetchpriority="high"]')
    ).filter((img) => !img.complete);
    decodeImages(highPriority).then(() => runWhenIdle(drainBatch));
  };
  if (document.readyState === "complete") {
    runWhenIdle(run);
  } else {
    window.addEventListener("load", () => runWhenIdle(run), { once: true });
  }
};

const scanMedia = () => {
  scheduled = false;
  imgObserver ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          promoteImage(entry.target as HTMLImageElement);
        }
      }
    },
    { rootMargin: ROOT_MARGIN }
  );
  imgObserver.disconnect();

  videoObserver ??= new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const vid = entry.target as HTMLVideoElement;
      if (entry.isIntersecting) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    }
  });
  videoObserver.disconnect();

  document.querySelectorAll<HTMLVideoElement>(LAZY_VIDEO_SELECTOR).forEach((v) => {
    videoObserver?.observe(v);
  });

  const lazyImgs = document.querySelectorAll<HTMLImageElement>(LAZY_IMG_SELECTOR);
  lazyImgs.forEach((img) => imgObserver?.observe(img));
  if (lazyImgs.length) {
    startDrainAfterHighPriority();
  }
};

export const scheduleEarlyImages = () => {
  if (scheduled || typeof IntersectionObserver === "undefined") return;
  scheduled = true;
  window.requestAnimationFrame(scanMedia);
};

