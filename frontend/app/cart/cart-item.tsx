"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslation } from "@/lib/translation-context";
import { useCart } from "@/lib/cart-context";
import { formatMoney } from "@/lib/money";
import { PreorderBadge } from "@/app/components/preorder/PreorderBadge";

type Props = {
  id: string;
  quantity: number;
  unitPrice: number;
  currency: string;
  bundleLine?: string | null;
  preorderLabel?: string | null;
  product: {
    name: string;
    slug?: string;
    weight?: string | null;
    image?: { url: string; altText?: string | null } | null;
  } | null;
};

export function CartItem({ id, quantity: initialQuantity, unitPrice, currency, bundleLine, preorderLabel, product }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useTranslation();
  const localePrefix = pathname?.match(/^\/(lv|en)/)?.[0] ?? "";
  const { refreshCart } = useCart();
  const [quantity, setQuantity] = useState(initialQuantity);
  const [loading, setLoading] = useState(false);

  const updateQuantity = async (newQuantity: number) => {
    if (newQuantity < 0 || loading) return;

    setLoading(true);
    try {
      if (newQuantity === 0) {
        const res = await fetch(`/api/cart/items/${id}`, { method: "DELETE" });
        if (res.ok) {
          await refreshCart();
          router.refresh();
        }
      } else {
        const res = await fetch(`/api/cart/items/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quantity: newQuantity }),
        });
        if (res.ok) {
          setQuantity(newQuantity);
          await refreshCart();
          router.refresh();
        }
      }
    } catch (error) {
      console.error("Error updating quantity:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => updateQuantity(0);
  const handleDecrement = () => updateQuantity(quantity - 1);
  const handleIncrement = () => updateQuantity(quantity + 1);

  const lineTotal = unitPrice * quantity;
  const name = product?.name ?? t("common.product");
  const href = product?.slug ? `${localePrefix}/products/${encodeURIComponent(product.slug)}` : null;

  return (
    <div className="flex flex-col gap-[18px] border-b border-border-divider pb-6 lg:flex-row lg:items-center lg:gap-6">
      <div className="relative h-[134px] w-[104px] shrink-0 overflow-hidden bg-sage lg:h-[164px] lg:w-[140px]">
        {product?.image ? (
          <Image src={product.image.url} alt={product.image.altText ?? name} fill className="object-cover" sizes="140px" />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        {preorderLabel ? <PreorderBadge label={preorderLabel} /> : null}
        {href ? (
          <Link href={href} className="store-link font-display text-[28px] font-medium leading-[1.05] text-forest lg:text-[33px]">
            {name}
          </Link>
        ) : (
          <p className="font-display text-[28px] font-medium leading-[1.05] text-forest lg:text-[33px]">{name}</p>
        )}
        {product?.weight ? <p className="text-[13px] text-muted">{product.weight}</p> : null}
        <p className="text-[12px] text-muted">{formatMoney(unitPrice, currency)} {t("cart.each")}</p>
        {bundleLine ? <p className="text-[12px] text-forest">{bundleLine}</p> : null}
        <div className="mt-1 flex items-center gap-3 lg:hidden">
          <div className="qty-stepper h-11 w-[108px] px-3.5 text-[15px]">
            <button type="button" onClick={handleDecrement} disabled={loading} aria-label={t("cart.decreaseQty")}>−</button>
            <span>{loading ? "…" : quantity}</span>
            <button type="button" onClick={handleIncrement} disabled={loading} aria-label={t("cart.increaseQty")}>+</button>
          </div>
          <p className="ml-auto text-[16px] text-forest">{formatMoney(lineTotal, currency)}</p>
        </div>
        <button type="button" onClick={handleDelete} disabled={loading} className="store-link self-start text-[12px] text-muted underline lg:hidden">
          {t("cart.removeItem")}
        </button>
      </div>
      <div className="qty-stepper hidden h-11 w-[124px] shrink-0 px-3.5 text-[15px] lg:flex">
        <button type="button" onClick={handleDecrement} disabled={loading} aria-label={t("cart.decreaseQty")}>−</button>
        <span>{loading ? "…" : quantity}</span>
        <button type="button" onClick={handleIncrement} disabled={loading} aria-label={t("cart.increaseQty")}>+</button>
      </div>
      <p className="hidden w-[70px] shrink-0 text-right text-[18px] text-forest lg:block">{formatMoney(lineTotal, currency)}</p>
      <button type="button" onClick={handleDelete} disabled={loading} className="store-link hidden text-[12px] text-muted underline lg:inline">
        {t("cart.removeItem")}
      </button>
    </div>
  );
}
