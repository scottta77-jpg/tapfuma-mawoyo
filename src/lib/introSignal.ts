import { claimPending } from "./webildReady";

const bus = new EventTarget();

const state = {
  claimed: false,
  ready: false,
  revealed: false,
};

let releasePending = () => {};

const subscribeOnce = (event: string, alreadyFired: boolean, cb: () => void) => {
  if (alreadyFired) {
    cb();
    return () => {};
  }
  bus.addEventListener(event, cb, { once: true });
  return () => bus.removeEventListener(event, cb);
};

export const introSignal = {
  claim: () => {
    if (!state.claimed && !state.revealed) {
      releasePending = claimPending();
    }
    state.claimed = true;
  },
  isClaimed: () => state.claimed,
  isRevealed: () => state.revealed,
  markReady: () => {
    if (!state.ready) {
      state.ready = true;
      bus.dispatchEvent(new Event("ready"));
    }
  },
  reveal: () => {
    if (!state.revealed) {
      state.revealed = true;
      releasePending();
      bus.dispatchEvent(new Event("reveal"));
    }
  },
  onReady: (cb: () => void) => subscribeOnce("ready", state.ready, cb),
  onReveal: (cb: () => void) => subscribeOnce("reveal", state.revealed, cb),
};

