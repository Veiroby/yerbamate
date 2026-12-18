"use client";

import { useMemo, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { PreorderCardModel, PreorderCopy } from "@/lib/preorder-pricing";
import { usePreorderEnded } from "./Countdown";
import "./preorder.css";
import { PreorderCard } from "./PreorderCard";
import { PreorderOfferPanel } from "./PreorderCarousel";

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
  const indexById = useMemo(() => new Map(products.map((product, index) => [product.id, index])), [products]);
  const count = (next: PreorderFilter) => products.filter((product) => next === "all" || product.type === next).length;
  const tabs: [PreorderFilter, string][] = [
    ["all", copy.all],
    ["gourd", copy.gourds],
    ["bombilla", copy.bombillas],
  ];

  return (
    <div className="ym-preorder">
      <section className="fx-section fx-page-hero" aria-labelledby="preorder-hero-title">
        <div className="fx-wrap">
          <div className="fx-feature fx-feature--hero">
            <PreorderOfferPanel
              copy={copy}
              endsAtMs={endsAtMs}
              initialEnded={initialEnded}
              heading="h1"
              headingId="preorder-hero-title"
            />
            <div className="fx-collection fx-hero-side">
              <div className="fx-col-head">
                <div className="fx-col-title">
                  <p className="fx-col-kicker">{copy.colKicker}</p>
                  <p className="fx-col-heading">{copy.colTitle}</p>
                </div>
              </div>
              <ol className="fx-hero-steps">
                {copy.steps.map((step, index) => (
                  <li key={step.title}>
                    <span className="n">0{index + 1}</span>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </li>
                ))}
              </ol>
              <div className="fx-col-foot">
                <p>
                  YerbaTea <span aria-hidden="true">&nbsp;/&nbsp;</span> {copy.footLeft}
                </p>
                <p>{copy.paidNow}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="fx-list">
        <div className="fx-wrap">
          <div className="fx-toolbar">
            <div className="fx-tabs" role="tablist" aria-label={copy.filterLabel}>
              {tabs.map(([value, label]) => (
                <button
                  key={value}
                  className="fx-tab"
                  type="button"
                  role="tab"
                  aria-selected={filter === value}
                  onClick={() => setFilter(value)}
                >
                  {label} <span className="n">{count(value)}</span>
                </button>
              ))}
            </div>
            <span className="fx-list-count">
              {list.length} {copy.items}
            </span>
          </div>
          <div className="fx-grid">
            {list.map((product) => (
              <PreorderCard
                key={product.id}
                product={product}
                index={indexById.get(product.id) ?? 0}
                copy={copy}
                locale={locale}
                ended={ended}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="fx-how">
        <div className="fx-wrap">
          <p className="fx-col-kicker">{copy.howKicker}</p>
          <h2>{copy.howTitle}</h2>
          <div className="fx-how-grid">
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
