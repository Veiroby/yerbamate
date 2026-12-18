"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { PreorderCardModel, PreorderCopy } from "@/lib/preorder-pricing";
import { Countdown, usePreorderEnded } from "./Countdown";
import "./preorder.css";
import { PreorderCard } from "./PreorderCard";

const pad = (n: number) => String(n).padStart(2, "0");

export function PreorderCarousel({
  locale,
  copy,
  products,
  endsAtMs,
  initialEnded,
}: {
  locale: Locale;
  copy: PreorderCopy;
  products: PreorderCardModel[];
  endsAtMs: number;
  initialEnded: boolean;
}) {
  const ended = usePreorderEnded(endsAtMs, initialEnded);
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState({ left: 0, width: 100 });
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const step = useCallback(() => {
    const track = trackRef.current;
    const card = track?.querySelector<HTMLElement>(".pcard");
    if (!track || !card) return 300;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return card.getBoundingClientRect().width + gap;
  }, []);

  const update = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const max = track.scrollWidth - track.clientWidth;
    const ratio = max > 0 ? track.scrollLeft / max : 0;
    const visible = track.scrollWidth > 0 ? track.clientWidth / track.scrollWidth : 1;
    setProgress({ width: visible * 100, left: ratio * (1 - visible) * 100 });
    setIndex(Math.min(Math.round(track.scrollLeft / step()) + 1, products.length));
    setAtStart(track.scrollLeft <= 2);
    setAtEnd(track.scrollLeft >= max - 2);
  }, [products.length, step]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => update());
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  const go = (dir: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const distance = step();
    const padLeft = parseFloat(getComputedStyle(track).paddingLeft) || 0;
    const perView = Math.max(1, Math.floor((track.clientWidth - padLeft) / distance));
    const cards = Math.max(1, perView - (window.innerWidth > 900 ? 1 : 0));
    track.scrollBy({ left: dir * distance * cards, behavior: "smooth" });
  };

  const drag = useRef({ down: false, startX: 0, startL: 0, moved: false });
  const onPointerDown = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse" || event.button !== 0 || !trackRef.current) return;
    drag.current = { down: true, startX: event.clientX, startL: trackRef.current.scrollLeft, moved: false };
  };

  useEffect(() => {
    const move = (event: PointerEvent) => {
      const state = drag.current;
      const track = trackRef.current;
      if (!state.down || !track) return;
      const dx = event.clientX - state.startX;
      if (Math.abs(dx) > 4) {
        state.moved = true;
        track.classList.add("is-dragging");
      }
      if (state.moved) track.scrollLeft = state.startL - dx;
    };
    const up = () => {
      const state = drag.current;
      const track = trackRef.current;
      if (!state.down || !track) return;
      state.down = false;
      if (state.moved) {
        track.classList.remove("is-dragging");
        const distance = step();
        track.scrollTo({ left: Math.round(track.scrollLeft / distance) * distance, behavior: "smooth" });
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [step]);

  if (products.length === 0) return null;

  return (
    <section className="ym-preorder preorder-section" aria-labelledby="preorder-title">
      <div className="container pre-head">
        <div>
          <p className="eyebrow">{copy.eyebrow}</p>
          <h2 id="preorder-title">
            {copy.title}
            <br />
            <em>{copy.titleEm}</em>
          </h2>
          <p className="pre-copy">{copy.copy}</p>
        </div>
        <div className="pre-head-side">
          <div>
            {!ended ? (
              <p className="pre-ends">
                <span>{copy.endsIn}</span>
              </p>
            ) : null}
            <Countdown copy={copy} endsAtMs={endsAtMs} tone="dark" />
          </div>
          <Link className="btn" href={`/${locale}/preorder`}>
            {copy.seeAll}
          </Link>
        </div>
      </div>

      <div className="pcar">
        <div
          ref={trackRef}
          className="pcar-track"
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label={copy.carousel}
          onScroll={update}
          onPointerDown={onPointerDown}
          onClickCapture={(event) => {
            if (drag.current.moved) {
              event.preventDefault();
              event.stopPropagation();
              drag.current.moved = false;
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") {
              event.preventDefault();
              go(1);
            }
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              go(-1);
            }
          }}
        >
          {products.map((product) => (
            <PreorderCard key={product.id} product={product} copy={copy} locale={locale} ended={ended} />
          ))}
        </div>
        <div className="container pcar-controls">
          <div className="pcar-progress" aria-hidden="true">
            <span style={{ width: `${progress.width}%`, transform: `translateX(${progress.left}%)` }} />
          </div>
          <div className="pcar-count" aria-live="polite">
            {pad(Math.max(index, 1))} / {pad(products.length)}
          </div>
          <div className="pcar-arrows">
            <button className="pcar-arrow" type="button" aria-label={copy.prev} disabled={atStart} onClick={() => go(-1)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>
            <button className="pcar-arrow" type="button" aria-label={copy.next} disabled={atEnd} onClick={() => go(1)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
