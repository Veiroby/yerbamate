"use client";

import { Fragment, useEffect, useState } from "react";
import { countdownRemaining, type PreorderCopy } from "@/lib/preorder-pricing";

const KEYS = ["days", "hours", "minutes", "seconds"] as const;
const pad = (n: number) => String(n).padStart(2, "0");

export function Countdown({
  copy,
  endsAtMs,
  initialEnded = false,
}: {
  copy: PreorderCopy;
  endsAtMs: number;
  initialEnded?: boolean;
}) {
  const [now, setNow] = useState<number | null>(initialEnded ? endsAtMs : null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const frame = requestAnimationFrame(tick);
    const id = window.setInterval(tick, 1000);
    const onVis = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const parts = now === null ? null : countdownRemaining(now, endsAtMs);

  if (now !== null && !parts) {
    return (
      <div className="countdown">
        <p className="cd-ended">{copy.ended}</p>
      </div>
    );
  }

  return (
    <div
      className="countdown"
      role="timer"
      aria-live="off"
      aria-hidden={now === null ? true : undefined}
      aria-label={
        parts
          ? `${parts.days} ${copy.days}, ${parts.hours} ${copy.hours}, ${parts.minutes} ${copy.minutes}`
          : undefined
      }
    >
      {KEYS.map((key, index) => (
        <Fragment key={key}>
          {index > 0 ? <span className="cd-sep" aria-hidden="true" /> : null}
          <div className="cd-unit">
            <span className="cd-num">{parts ? pad(parts[key]) : "--"}</span>
            <span className="cd-label">{copy[key]}</span>
          </div>
        </Fragment>
      ))}
    </div>
  );
}

/** Caption, hairline rules, zero-padded units, and the date note (Figma 48:12). */
export function CountdownBlock({
  copy,
  endsAtMs,
  initialEnded,
}: {
  copy: PreorderCopy;
  endsAtMs: number;
  initialEnded: boolean;
}) {
  const ended = usePreorderEnded(endsAtMs, initialEnded);
  return (
    <div className="fx-cd-block">
      <div className="fx-countdown">
        {!ended ? (
          <p className="fx-cd-caption">
            <span>{copy.endsIn}</span>
          </p>
        ) : null}
        <div className="fx-rule" aria-hidden="true" />
        <Countdown copy={copy} endsAtMs={endsAtMs} initialEnded={initialEnded} />
        <div className="fx-rule" aria-hidden="true" />
      </div>
      <p className="fx-cd-note">
        <span>{copy.endsOn}</span>
        {" · "}
        <span>{copy.cdNote}</span>
      </p>
    </div>
  );
}

export function usePreorderEnded(endsAtMs: number, initialEnded: boolean) {
  const [ended, setEnded] = useState(initialEnded);

  useEffect(() => {
    const check = () => setEnded(Date.now() >= endsAtMs);
    const frame = requestAnimationFrame(check);
    const id = window.setInterval(check, 1000);
    const onVis = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [endsAtMs]);

  return ended;
}
