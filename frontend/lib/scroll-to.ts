/** 400ms ease-in-out scroll. Matches the Figma prototype SCROLL_ANIMATE timing. */
export function scrollToId(id: string, duration = 400) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const start = window.scrollY;
  const end = el.getBoundingClientRect().top + start;
  if (reduce || duration <= 0) {
    window.scrollTo(0, end);
    return;
  }
  const t0 = performance.now();
  const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / duration);
    window.scrollTo(0, start + (end - start) * ease(p));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Horizontal scroll inside a snap gallery (350ms ease-in-out). */
export function scrollXTo(el: HTMLElement, left: number, duration = 350) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const start = el.scrollLeft;
  if (reduce || duration <= 0) {
    el.scrollLeft = left;
    return;
  }
  const t0 = performance.now();
  const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / duration);
    el.scrollLeft = start + (left - start) * ease(p);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
