"use client";

import { useEffect, useState } from "react";
import { countdownRemaining, type PreorderCopy } from "@/lib/preorder-pricing";

const KEYS = ["days", "hours", "minutes", "seconds"] as const;
const pad = (n: number) => String(n).padStart(2, "0");

export function Countdown({
  copy,
  endsAtMs,
  size = "md",
  tone = "dark",
}: {
  copy: PreorderCopy;
  endsAtMs: number;
  size?: "md" | "lg";
  tone?: "dark" | "light";
}) {
  const [now, setNow] = useState<number | null>(null);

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

  const cls = ["countdown", tone === "dark" ? "countdown-dark" : "", size === "lg" ? "countdown-lg" : ""]
    .filter(Boolean)
    .join(" ");

  if (now === null) {
    return (
      <div className={cls} aria-hidden="true">
        {KEYS.map((key) => (
          <div className="cd-unit" key={key}>
            <span className="cd-num">--</span>
            <span className="cd-label">{copy[key]}</span>
          </div>
        ))}
      </div>
    );
  }

  const parts = countdownRemaining(now, endsAtMs);
  if (!parts) {
    return (
      <div className={cls}>
        <p className="cd-ended">{copy.ended}</p>
      </div>
    );
  }

  return (
    <div
      className={cls}
      role="timer"
      aria-live="off"
      aria-label={`${parts.days} ${copy.days}, ${parts.hours} ${copy.hours}, ${parts.minutes} ${copy.minutes}`}
    >
      {KEYS.map((key) => (
        <div className="cd-unit" key={key}>
          <span className="cd-num">{key === "days" ? parts[key] : pad(parts[key])}</span>
          <span className="cd-label">{copy[key]}</span>
        </div>
      ))}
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
