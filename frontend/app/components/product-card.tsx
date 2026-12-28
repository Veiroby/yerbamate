"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { useCart } from "@/lib/cart-context";
import { useTranslation } from "@/lib/translation-context";
import { ProductWishlistHeart } from "@/app/components/product-wishlist-heart";
import { productListingImageAlt } from "@/lib/seo-yerba";
import { formatMoney } from "@/lib/money";
import { contentAttrs } from "@/lib/content-attrs";

export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  price: number;
  bottleDeposit?: number | null;
  currency: string;
  imageUrl: string | null;
  imageAlt: string | null;
  /** Category slug for SEO alt text (e.g. yerba-mate) */
  categorySlug?: string | null;
  quantityLeft: number;
  /** "in_stock" | "get_in_5_7_days" for display */
  stockStatus?: string;
  stockLocation?: string | null;
  description?: string | null;
  brand?: string | null;
  origin?: string | null;
  weight?: string | null;
};

type Props = {
  product: ProductCardData;
  /** Recommendation row uses a slightly shorter photo than the home grid. */
  image?: "card" | "recommend";
};

export function ProductCard({ product, image = "card" }: Props) {
  const pathname = usePathname();
  const { t, translations } = useTranslation();
  const localePrefix = pathname?.match(/^\/(lv|en)/)?.[0] ?? "";
  const locale = localePrefix === "/lv" ? "lv" : "en";
  const productHref = `${localePrefix}/products/${encodeURIComponent(product.slug)}`;
  const listingAlt = productListingImageAlt(
    locale,
    product.categorySlug,
    product.name,
    product.imageAlt,
  );
  const soldOut = product.quantityLeft <= 0;
  const stockStatus = soldOut
    ? "sold_out"
    : product.stockLocation === "warehouse"
      ? "get_in_5_7_days"
      : "in_stock";
  const { addToCart, isLoading } = useCart();
  const [addingToCart, setAddingToCart] = useState(false);

  const handleAddToCart = async () => {
    setAddingToCart(true);
    await addToCart(product.id, product.name, 1);
    setAddingToCart(false);
  };

  const chip = (product.brand || product.categorySlug || "").replace(/-/g, " ");
  const blurb = (product.description || product.origin || "").replace(/\s+/g, " ").trim();
  const aspect = image === "recommend" ? "lg:aspect-[465/350] aspect-square" : "aspect-square lg:aspect-[421/390]";
  const focalX = (product as { focalX?: number }).focalX;
  const focalY = (product as { focalY?: number }).focalY;
  const zoom = (product as { zoom?: number }).zoom;

  return (
    <article className={`flex h-full flex-col gap-3.5 ${soldOut ? "opacity-70" : ""}`}>
      <Link href={soldOut ? "#" : productHref} className={soldOut ? "pointer-events-none" : ""} aria-label={t("product.viewProduct")}>
        <div className={`relative w-full overflow-hidden bg-sage ${aspect}`}>
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={listingAlt}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 33vw"
              unoptimized
              style={{
                objectPosition:
                  focalX != null && focalY != null
                    ? `${Math.round(focalX * 100)}% ${Math.round(focalY * 100)}%`
                    : "center",
                transform: typeof zoom === "number" && zoom !== 1 ? `scale(${zoom})` : undefined,
              }}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[12px] text-muted">{t("product.productImage")}</div>
          )}
          {chip ? (
            <span className="absolute left-3 top-3 bg-cream px-[11px] py-1.5 text-[9px] uppercase leading-[1.5] text-forest lg:left-4 lg:top-4">
              {chip}
            </span>
          ) : null}
          {soldOut ? (
            <span className="absolute inset-x-0 bottom-0 bg-forest/80 px-3 py-2 text-center text-[12px] text-cream">
              {t("product.soldOut")}
            </span>
          ) : null}
          {!soldOut ? (
            <ProductWishlistHeart
              productId={product.id}
              className="absolute right-3 top-3 z-10 !h-8 !w-8 !rounded-none !bg-cream/90 !shadow-none"
            />
          ) : null}
        </div>
      </Link>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2.5">
          <Link href={productHref} className="store-link min-w-0 flex-1">
            <h2 className="font-display text-[28px] font-medium leading-[1.1] text-forest lg:text-[29px]">{product.name}</h2>
          </Link>
          <p className="shrink-0 text-[16px] leading-[1.5] text-forest">{formatMoney(product.price, product.currency)}</p>
        </div>
        {blurb ? <p className="line-clamp-2 text-[13px] leading-[1.5] text-forest lg:text-[13px]">{blurb}</p> : null}
        <p className="text-[11px] leading-[1.5] text-muted lg:text-[11px]">
          {product.weight || (stockStatus === "in_stock" ? t("product.inStock") : stockStatus === "sold_out" ? t("product.soldOut") : t("product.getIn57Days"))}
          {Number(product.bottleDeposit) > 0
            ? ` · + ${formatMoney(Number(product.bottleDeposit), product.currency)} ${t("product.bottleDeposit")}`
            : ""}
        </p>
      </div>

      {soldOut ? (
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="btn-sold-out mt-auto text-[14px] lg:text-[13px]"
        >
          {t("product.soldOut")}
        </button>
      ) : (
        <button type="button" onClick={handleAddToCart} disabled={addingToCart || isLoading} className="btn-outline mt-auto text-[14px] lg:text-[13px]">
          <span {...contentAttrs("home.card.add", "design.addToBag", translations["design.addToBag"] ?? t("design.addToBag"))}>
            {addingToCart ? t("cart.adding") : t("design.addToBag")}
          </span>
          <span className="text-[20px] leading-none" aria-hidden>+</span>
        </button>
      )}
    </article>
  );
}
