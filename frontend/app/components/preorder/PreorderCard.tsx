"use client";

import Image from "next/image";
import { useCart } from "@/lib/cart-context";
import { formatEUR, type PreorderCardModel, type PreorderCopy } from "@/lib/preorder-pricing";
import type { Locale } from "@/lib/locale";

export function PreorderCard({
  product,
  copy,
  locale,
  ended,
}: {
  product: PreorderCardModel;
  copy: PreorderCopy;
  locale: Locale;
  ended: boolean;
}) {
  const { addToCart, isLoading } = useCart();
  const priced = product.priceEUR != null && product.priceEUR > 0;
  const disabled = ended || !priced || isLoading;

  return (
    <article className="pcard" data-type={product.type}>
      <div className="pcard-media">
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="(max-width: 820px) 46vw, 300px"
          className="object-cover"
          draggable={false}
        />
        <span className="pcard-tag">{copy.badge}</span>
      </div>
      <div className="pcard-body">
        <p className="pcard-type">{product.type === "gourd" ? copy.gourd : copy.bombilla}</p>
        <h3 className="pcard-name">{product.name}</h3>
        <p className="pcard-desc">{product.description}</p>
        <div className="pcard-foot">
          <span className="pcard-price">
            {priced && product.priceEUR != null ? formatEUR(product.priceEUR, locale) : copy.priceSoon}
            {product.soldAs === "piece" ? <small className="pcard-unit">{copy.perPiece}</small> : null}
          </span>
          <button
            className="btn"
            type="button"
            disabled={disabled}
            aria-disabled={disabled}
            onClick={() => {
              if (!disabled) void addToCart(product.id, product.name, 1);
            }}
          >
            {ended ? copy.ctaClosed : copy.cta}
          </button>
        </div>
      </div>
    </article>
  );
}
