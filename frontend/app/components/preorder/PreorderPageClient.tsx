"use client";

import { useMemo, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { PreorderCardModel, PreorderCopy } from "@/lib/preorder-pricing";
import { Countdown, usePreorderEnded } from "./Countdown";
import "./preorder.css";
import { PreorderCard } from "./PreorderCard";

export type PreorderFilter = "all" | "gourd" | "bombilla";

export function PreorderPageClient({
  locale,
  copy,
  products,
  endsAtMs,
  initialEnded,
  initialFilter = "all",
}: {
  locale: Locale;
  copy: PreorderCopy;
  products: PreorderCardModel[];
  endsAtMs: number;
  initialEnded: boolean;
  initialFilter?: PreorderFilter;
}) {
  const ended = usePreorderEnded(endsAtMs, initialEnded);
  const [filter, setFilter] = useState<PreorderFilter>(initialFilter);
  const list = useMemo(
    () => products.filter((product) => filter === "all" || product.type === filter),
    [filter, products],
  );
  const count = (next: PreorderFilter) => products.filter((product) => next === "all" || product.type === next).length;
  const tabs: [PreorderFilter, string][] = [
    ["all", copy.all],
    ["gourd", copy.gourds],
    ["bombilla", copy.bombillas],
  ];

  return (
    <div className="ym-preorder">
      <section className="po-hero">
        <div className="container po-hero-grid">
          <div>
            <p className="eyebrow">{copy.heroEyebrow}</p>
            <h1>
              {copy.heroTitle} <em>{copy.heroEm}</em>
            </h1>
            <p className="lead">{copy.heroLead}</p>
          </div>
          <div className="po-hero-side">
            {!ended ? (
              <p className="pre-ends">
                <span>{copy.endsIn}</span>
                {" · "}
                <span>{copy.endsOn}</span>
              </p>
            ) : null}
            <Countdown copy={copy} endsAtMs={endsAtMs} size="lg" tone="dark" />
          </div>
        </div>
      </section>

      <section className="po-list">
        <div className="container">
          <div className="po-toolbar">
            <div className="tabs" role="tablist" aria-label={copy.filterLabel}>
              {tabs.map(([value, label]) => (
                <button
                  key={value}
                  className="tab"
                  type="button"
                  role="tab"
                  aria-selected={filter === value}
                  onClick={() => setFilter(value)}
                >
                  <span>{label}</span>
                  <span className="n">{count(value)}</span>
                </button>
              ))}
            </div>
            <span className="po-count">
              {list.length} {copy.items}
            </span>
          </div>
          <div className="po-grid">
            {list.map((product) => (
              <PreorderCard key={product.id} product={product} copy={copy} locale={locale} ended={ended} />
            ))}
          </div>
        </div>
      </section>

      <section className="how">
        <div className="container">
          <h2>{copy.howTitle}</h2>
          <div className="how-grid">
            {copy.steps.map((step, index) => (
              <div className="how-step" key={step.title}>
                <span className="how-num">0{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
