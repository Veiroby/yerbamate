"use client";

import Image from "next/image";
import { useCart } from "@/lib/cart-context";
import { formatEUR, type PreorderCardModel, type PreorderCopy } from "@/lib/preorder-pricing";
import type { Locale } from "@/lib/locale";

const pad = (n: number) => String(n).padStart(2, "0");

export function PreorderCard({
  product,
  copy,
  locale,
  ended,
  index,
}: {
  product: PreorderCardModel;
  copy: PreorderCopy;
  locale: Locale;
  ended: boolean;
  /** 0-based position in the full pre-order list → badge "01", "02", … */
  index: number;
}) {
  const { addToCart, isLoading } = useCart();
  const priced = product.priceEUR != null && product.priceEUR > 0;
  const disabled = ended || !priced || isLoading;
  const typeLabel = product.type === "gourd" ? copy.gourd : copy.bombilla;
  const meta = [priced ? null : copy.priceSoon, typeLabel, product.soldAs === "piece" ? copy.perPiece : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="pcard" data-type={product.type}>
      <div className="pcard-media">
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="(max-width: 900px) 78vw, 368px"
          style={{ objectFit: "contain", objectPosition: "center" }}
          draggable={false}
        />
        <span className="pcard-num">{pad(index + 1)}</span>
      </div>
      <div className="pcard-body">
        <div className="pcard-row">
          <h3 className="pcard-name" title={product.name}>
            {product.name}
          </h3>
          {priced && product.priceEUR != null ? (
            <span className="pcard-price">{formatEUR(product.priceEUR, locale)}</span>
          ) : null}
        </div>
        <p className="pcard-desc" title={product.description}>
          {product.description}
        </p>
        <p className="pcard-meta">{meta}</p>
        <button
          className="pcard-btn"
          type="button"
          disabled={disabled}
          aria-disabled={disabled}
          onClick={() => {
            if (!disabled) void addToCart(product.id, product.name, 1);
          }}
        >
          <span>{ended ? copy.ctaClosed : copy.cta}</span>
          <span className="pcard-arrow" aria-hidden="true">
            ↗
          </span>
        </button>
      </div>
    </article>
  );
}
