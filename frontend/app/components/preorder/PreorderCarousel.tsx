"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef } from "react";
import type { Locale } from "@/lib/locale";
import type { PreorderCardModel, PreorderCopy } from "@/lib/preorder-pricing";
import { CountdownBlock, usePreorderEnded } from "./Countdown";
import "./preorder.css";
import { PreorderCard } from "./PreorderCard";

const pad = (n: number) => String(n).padStart(2, "0");

/** Left dark panel (Figma 48:4). Reused as the /preorder hero heading. */
export function PreorderOfferPanel({
  copy,
  endsAtMs,
  initialEnded,
  heading = "h2",
  headingId = "preorder-title",
}: {
  copy: PreorderCopy;
  endsAtMs: number;
  initialEnded: boolean;
  heading?: "h1" | "h2";
  headingId?: string;
}) {
  const title = (
    <>
      {copy.titleLine1}
      <br />
      {copy.titleLine2}
    </>
  );
  return (
    <div className="fx-offer">
      <div className="fx-intro">
        <p className="fx-kicker">
          <span className="fx-kicker-line" aria-hidden="true" />
          <span>{copy.edition}</span>
        </p>
        {heading === "h1" ? (
          <h1 id={headingId} className="fx-title">
            {title}
          </h1>
        ) : (
          <h2 id={headingId} className="fx-title">
            {title}
          </h2>
        )}
        <p className="fx-copy">{copy.copy}</p>
      </div>
      <CountdownBlock copy={copy} endsAtMs={endsAtMs} initialEnded={initialEnded} />
    </div>
  );
}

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

  const step = useCallback(() => {
    const track = trackRef.current;
    const card = track?.querySelector<HTMLElement>(".pcard");
    if (!track || !card) return 382;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return card.getBoundingClientRect().width + gap;
  }, []);

  const go = (dir: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: dir * step(), behavior: "smooth" });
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
    <section className="ym-preorder fx-section" aria-labelledby="preorder-title">
      <div className="fx-wrap">
        <div className="fx-feature">
          <PreorderOfferPanel copy={copy} endsAtMs={endsAtMs} initialEnded={initialEnded} />

          <div className="fx-collection pcar">
            <div className="fx-col-head">
              <div className="fx-col-title">
                <p className="fx-col-kicker">{copy.colKicker}</p>
                <p className="fx-col-heading">{copy.colTitle}</p>
              </div>
              <div className="fx-browse">
                <p className="fx-browse-count">
                  {pad(products.length)} {copy.productsWord}
                </p>
                <p className="fx-browse-cue">{copy.scrollCue}</p>
              </div>
            </div>
            <div
              ref={trackRef}
              className="pcar-track"
              tabIndex={0}
              role="region"
              aria-roledescription="carousel"
              aria-label={copy.carousel}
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
              {products.map((product, index) => (
                <PreorderCard
                  key={product.id}
                  product={product}
                  index={index}
                  copy={copy}
                  locale={locale}
                  ended={ended}
                />
              ))}
            </div>
            <div className="fx-col-foot">
              <p>
                YerbaTea <span aria-hidden="true">&nbsp;/&nbsp;</span> {copy.footLeft}
              </p>
              <Link className="fx-all-link" href={`/${locale}/preorder`}>
                {copy.seeAll} →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
