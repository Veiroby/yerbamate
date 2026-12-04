"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCart } from "@/lib/cart-context";
import { useTranslation } from "@/lib/translation-context";
import { formatMoney } from "@/lib/money";
import type { ProductCardData } from "@/app/components/product-card";

type Props = {
  products: ProductCardData[];
  previousLabel: string;
  nextLabel: string;
};

const EASE = "cubic-bezier(0.42, 0, 0.58, 1)";

export function StackedProductCarousel({ products, previousLabel, nextLabel }: Props) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const { addToCart, isLoading } = useCart();
  const [index, setIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [reduce, setReduce] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const startX = useRef(0);
  const moved = useRef(false);
  const active = useRef(false);
  const localePrefix = pathname?.match(/^\/(lv|en)/)?.[0] ?? "";
  const count = products.length;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  if (count === 0) return null;

  const go = (delta: number) => {
    setIndex((current) => (current + delta + count) % count);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    active.current = true;
    moved.current = false;
    startX.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!active.current) return;
    const dx = event.clientX - startX.current;
    if (Math.abs(dx) > 8) {
      moved.current = true;
      setDragging(true);
    }
    if (moved.current) setDragX(dx);
  };

  const onPointerUp = () => {
    if (!active.current) return;
    active.current = false;
    if (dragX <= -48) go(1);
    else if (dragX >= 48) go(-1);
    setDragX(0);
    setDragging(false);
  };

  const visible = products
    .map((product, position) => ({
      product,
      position,
      distance: (position - index + count) % count,
    }))
    .filter((item) => item.distance <= 2);

  return (
    <div
      className="outline-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-forest"
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          go(1);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          go(-1);
        }
      }}
    >
      <div
        className="relative mx-auto h-[460px] w-full max-w-[460px] touch-pan-y [--deck-1:52px] [--deck-2:108px] sm:h-[500px] lg:mx-0 lg:h-[540px] lg:max-w-[560px] lg:[--deck-1:78px] lg:[--deck-2:152px]"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {visible.map(({ product, distance }) => {
          const front = distance === 0;
          const offset =
            reduce || distance === 0 ? "0px" : distance === 1 ? "var(--deck-1)" : "var(--deck-2)";
          const scale = reduce ? 1 : distance === 0 ? 1 : distance === 1 ? 0.92 : 0.84;
          const opacity = reduce ? (front ? 1 : 0) : distance === 0 ? 1 : distance === 1 ? 0.72 : 0.48;
          const href = `${localePrefix}/products/${encodeURIComponent(product.slug)}`;
          const soldOut = product.quantityLeft <= 0;
          return (
            <article
              key={product.id}
              className="absolute left-0 top-0 w-[min(78%,320px)] border border-border-divider bg-cream sm:w-[340px] lg:w-[380px]"
              style={{
                zIndex: 10 - distance,
                opacity,
                transform: `translateX(calc(${offset} + ${front ? dragX : 0}px)) scale(${scale})`,
                transformOrigin: "left center",
                transition: dragging || reduce
                  ? reduce
                    ? "opacity 200ms linear"
                    : "none"
                  : `transform 350ms ${EASE}, opacity 350ms ${EASE}`,
                pointerEvents: front ? "auto" : "none",
              }}
              aria-hidden={!front}
            >
              <Link
                href={href}
                className="block"
                draggable={false}
                tabIndex={front ? 0 : -1}
                onClick={(event) => {
                  if (moved.current) {
                    event.preventDefault();
                    moved.current = false;
                  }
                }}
              >
                <div className="flex h-[250px] items-center justify-center bg-sage p-6 sm:h-[280px]">
                  {product.imageUrl ? (
                    <Image
                      src={product.imageUrl}
                      alt={product.imageAlt ?? product.name}
                      width={320}
                      height={280}
                      unoptimized
                      className="max-h-full w-auto max-w-full object-contain"
                    />
                  ) : null}
                </div>
                <div className="flex items-start justify-between gap-3 px-4 pt-4">
                  <h3 className="font-display text-[26px] font-medium leading-[1.1] text-forest">{product.name}</h3>
                  <p className="shrink-0 pt-1 text-[16px] text-forest">{formatMoney(product.price, product.currency)}</p>
                </div>
                {product.weight ? <p className="px-4 pb-3 text-[12px] text-muted">{product.weight}</p> : <div className="h-3" />}
              </Link>
              {!soldOut ? (
                <div className="px-4 pb-4">
                  <button
                    type="button"
                    className="btn-outline"
                    disabled={isLoading || addingId === product.id}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={async (event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      setAddingId(product.id);
                      await addToCart(product.id, product.name, 1);
                      setAddingId(null);
                    }}
                  >
                    <span>{addingId === product.id ? t("cart.adding") : t("design.addToBag")}</span>
                    <span className="text-[20px]" aria-hidden>+</span>
                  </button>
                </div>
              ) : (
                <p className="px-4 pb-4 text-[13px] text-muted">{t("product.soldOut")}</p>
              )}
            </article>
          );
        })}
      </div>
      <div className="mt-4 flex items-center gap-4">
        <button type="button" className="min-h-11 border border-border-divider px-3 text-[18px] text-forest" onClick={() => go(-1)} aria-label={previousLabel}>
          ←
        </button>
        <button type="button" className="min-h-11 border border-border-divider px-3 text-[18px] text-forest" onClick={() => go(1)} aria-label={nextLabel}>
          →
        </button>
        <p className="text-[12px] tracking-[0.08em] text-muted" aria-live="polite">
          {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
        </p>
        {count <= 12 ? (
          <div className="flex flex-wrap gap-1.5" role="tablist">
            {products.map((product, position) => (
              <button
                key={product.id}
                type="button"
                role="tab"
                aria-selected={position === index}
                aria-label={product.name}
                className={`h-1.5 w-1.5 ${position === index ? "bg-forest" : "bg-border-divider"}`}
                onClick={() => setIndex(position)}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
