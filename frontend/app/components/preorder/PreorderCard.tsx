"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ProductWishlistHeart } from "@/app/components/product-wishlist-heart";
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
  /** Kept so existing carousel/grid callers can pass list position. */
  index?: number;
}) {
  const { addToCart, isLoading } = useCart();
  const [addingToCart, setAddingToCart] = useState(false);
  const priced = product.priceEUR != null && product.priceEUR > 0;
  const disabled = ended || !priced || isLoading || addingToCart;
  const href = `/${locale}/products/${encodeURIComponent(product.slug)}`;
  const typeLabel = product.type === "gourd" ? copy.gourd : copy.bombilla;
  const meta = [typeLabel, copy.shipsHint, product.soldAs === "piece" ? copy.perPiece : null, priced ? null : copy.priceSoon]
    .filter(Boolean)
    .join(" · ");

  const handleAddToCart = async () => {
    if (disabled) return;
    setAddingToCart(true);
    await addToCart(product.id, product.name, 1);
    setAddingToCart(false);
  };

  return (
    <article className="pcard flex h-full min-w-0 flex-col gap-3.5">
      <Link href={href} className="block" aria-label={product.name}>
        <div className="relative aspect-square w-full overflow-hidden bg-sage lg:aspect-[421/390]">
          <Image
            src={product.image}
            alt={product.name}
            fill
            className="object-contain p-4 transition duration-300 hover:scale-[1.02] lg:p-6"
            sizes="(max-width: 768px) 100vw, 33vw"
            unoptimized
            draggable={false}
          />
          <span className="absolute left-3 top-3 bg-cream px-[11px] py-1.5 text-[9px] uppercase leading-[1.5] text-forest lg:left-4 lg:top-4">
            {copy.badge}
          </span>
          <ProductWishlistHeart
            productId={product.id}
            className="absolute right-3 top-3 z-10 !h-8 !w-8 !rounded-none !bg-cream/90 !shadow-none"
          />
        </div>
      </Link>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-start gap-2.5">
          <Link href={href} className="store-link min-w-0 flex-1">
            <h2 className="font-display text-[28px] font-medium leading-[1.1] text-forest lg:text-[29px]">{product.name}</h2>
          </Link>
          {priced && product.priceEUR != null ? (
            <p className="shrink-0 pt-1 text-[16px] leading-[1.5] text-forest">{formatEUR(product.priceEUR, locale)}</p>
          ) : null}
        </div>
        {product.description ? (
          <p className="line-clamp-2 text-[13px] leading-[1.5] text-forest">{product.description}</p>
        ) : null}
        <p className="text-[11px] leading-[1.5] text-muted">{meta}</p>
      </div>

      {ended ? (
        <button type="button" disabled aria-disabled="true" className="btn-sold-out mt-auto text-[14px] lg:text-[13px]">
          {copy.ctaClosed}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleAddToCart()}
          disabled={disabled}
          aria-disabled={disabled}
          className="btn-outline mt-auto text-[14px] lg:text-[13px]"
        >
          <span>{copy.cta}</span>
          <span className="text-[20px] leading-none" aria-hidden>
            +
          </span>
        </button>
      )}
    </article>
  );
}
