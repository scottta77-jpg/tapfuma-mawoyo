import { useEffect, useState, type RefObject } from "react";

export const getSectionSibling = (
  el: Element | null,
  dir: "prev" | "next"
): Element | null => {
  for (let node: Element | null = el; node && node !== document.body; node = node.parentElement) {
    const sib = dir === "prev" ? node.previousElementSibling : node.nextElementSibling;
    if (sib) return sib;
  }
  return null;
};

const hasBoundaryAttr = (el: Element | null, dir: "prev" | "next", attr: string): boolean => {
  for (
    let node: Element | null = el;
    node;
    node = dir === "prev" ? node.lastElementChild : node.firstElementChild
  ) {
    if (node.hasAttribute(attr)) return true;
  }
  return false;
};

const observeDom = (cb: () => void) => {
  cb();
  const observer = new MutationObserver(cb);
  observer.observe(document.body, { childList: true, subtree: true });
  return () => observer.disconnect();
};

export const useHasSiblingAttr = (
  ref: RefObject<HTMLElement | null>,
  dir: "prev" | "next",
  attr: string
) => {
  const [found, setFound] = useState(false);
  useEffect(
    () =>
      observeDom(() => {
        const el = ref.current;
        setFound(el ? hasBoundaryAttr(getSectionSibling(el, dir), dir, attr) : false);
      }),
    [ref, dir, attr]
  );
  return found;
};

export const useNextSectionStack = (ref: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    let target: HTMLElement | null = null;
    let touchedProps: string[] = [];

    const cleanupTarget = () => {
      touchedProps.forEach((prop) => target?.style.removeProperty(prop));
      target = null;
      touchedProps = [];
    };

    const disconnect = observeDom(() => {
      const el = ref.current;
      const next = el ? (getSectionSibling(el, "next") as HTMLElement | null) : null;
      if (next === target) return;
      cleanupTarget();
      if (!next) return;

      const style = getComputedStyle(next);
      if (style.position === "static") touchedProps.push("position");
      if (style.zIndex === "auto") touchedProps.push("z-index");
      if (
        style.backgroundColor === "rgba(0, 0, 0, 0)" ||
        style.backgroundColor === "transparent"
      ) {
        touchedProps.push("background-color");
      }

      const values: Record<string, string> = {
        position: "relative",
        "z-index": "2",
        "background-color": "var(--background)",
      };
      touchedProps.forEach((prop) => next.style.setProperty(prop, values[prop]));
      target = next;
    });

    return () => {
      disconnect();
      cleanupTarget();
    };
  }, [ref]);
};

