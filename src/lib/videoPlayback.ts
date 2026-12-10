const MAX_RETRIES = 20;

const ensureMuted = (video: HTMLVideoElement) => {
  video.defaultMuted = true;
  video.muted = true;
};

const tryPlay = (video: HTMLVideoElement, onSuccess: () => void, retries = MAX_RETRIES) => {
  if (!video.isConnected) return;
  video.play().then(onSuccess, () => {
    if (retries > 1) {
      window.setTimeout(() => tryPlay(video, onSuccess, retries - 1), 600);
    }
  });
};

const ensureAutoplay = (video: HTMLVideoElement) => {
  if (!video.autoplay || !video.paused || video.dataset.webildPlaying !== undefined) return;
  video.dataset.webildPlaying = "";
  tryPlay(video, () => {});
};

const setupVideo = (video: HTMLVideoElement) => {
  if (video.dataset.webildVideo !== undefined) return;
  video.dataset.webildVideo = "";
  if (video.muted || video.hasAttribute("muted") || video.autoplay) {
    ensureMuted(video);
  }
  video.setAttribute("playsinline", "");
  ensureAutoplay(video);
};

const scanVideos = (root: Document | Element) => {
  if (root instanceof HTMLVideoElement) {
    setupVideo(root);
  }
  root.querySelectorAll?.("video").forEach(setupVideo);
};

const resumeAllVideos = () => {
  document.querySelectorAll("video").forEach((video) => {
    delete video.dataset.webildPlaying;
    ensureAutoplay(video);
  });
};

let initialized = false;

const initVideoPlayback = () => {
  if (initialized || typeof document === "undefined" || typeof MutationObserver === "undefined") {
    return;
  }
  initialized = true;
  scanVideos(document);
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === "attributes") {
        if (!(mutation.target instanceof HTMLVideoElement)) continue;
        delete mutation.target.dataset.webildVideo;
        delete mutation.target.dataset.webildPlaying;
        setupVideo(mutation.target);
      } else {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof Element) {
            scanVideos(
              node.tagName === "SOURCE" && node.parentElement ? node.parentElement : node
            );
          }
        });
      }
    }
  }).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["src", "autoplay"],
  });

  document.addEventListener("touchstart", resumeAllVideos, { once: true, passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      resumeAllVideos();
    }
  });
};

export const primeVideoFrame = (video: HTMLVideoElement) => {
  if (!video.paused || video.readyState >= 2) return;
  ensureMuted(video);
  video.setAttribute("playsinline", "");
  tryPlay(video, () => video.pause());
};

initVideoPlayback();

