"use client";

import { useState, useEffect } from "react";
import { useCart } from "@/lib/cart-context";
import { useTranslation } from "@/lib/translation-context";
import { formatMoney } from "@/lib/money";

type AddToCartFormProps = {
  productId: string;
  productName: string;
  quantityLeft: number;
  price: number;
  currency: string;
  addLabel?: string;
  hideStockHint?: boolean;
};

export function AddToCartForm({
  productId,
  productName,
  quantityLeft,
  price,
  currency,
  addLabel,
  hideStockHint = false,
}: AddToCartFormProps) {
  const { addToCart, isLoading } = useCart();
  const { t } = useTranslation();
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);

  useEffect(() => {
    const handleScroll = () => setShowStickyBar(window.scrollY > 300);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const clampedQty = Math.max(1, Math.min(quantityLeft, quantity));

  const handleAddToCart = async () => {
    setAddingToCart(true);
    await addToCart(productId, productName, clampedQty);
    setAddingToCart(false);
  };

  const handleBuyNow = async () => {
    setAddingToCart(true);
    const success = await addToCart(productId, productName, clampedQty);
    setAddingToCart(false);
    if (success) window.location.href = "/checkout";
  };

  const handleStickyAddToCart = async () => {
    setAddingToCart(true);
    await addToCart(productId, productName, 1);
    setAddingToCart(false);
  };

  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <div className="qty-stepper w-[108px] lg:w-[124px]">
            <button
              type="button"
              onClick={() => setQuantity((n) => Math.max(1, n - 1))}
              disabled={quantity <= 1}
              aria-label={t("cart.decreaseQty")}
            >
              −
            </button>
            <span>{clampedQty}</span>
            <button
              type="button"
              onClick={() => setQuantity((n) => Math.min(quantityLeft, n + 1))}
              disabled={quantity >= quantityLeft}
              aria-label={t("cart.increaseQty")}
            >
              +
            </button>
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={addingToCart || isLoading}
            className="btn-primary h-[52px] min-h-[52px] flex-1 justify-between px-[18px] py-0"
          >
            <span>{addingToCart ? t("product.adding") : addLabel || t("design.addToBag")}</span>
            <span>{formatMoney(price * clampedQty, currency)}</span>
          </button>
        </div>
        <button
          type="button"
          onClick={handleBuyNow}
          disabled={addingToCart || isLoading}
          className="store-link self-start text-[13px] text-forest disabled:opacity-50"
        >
          {t("product.buyNow")}  ↗
        </button>
      </div>

      <div
        className={`fixed bottom-0 left-0 right-0 z-40 border-t border-border-divider bg-cream px-6 py-3 transition-transform duration-300 lg:hidden ${
          showStickyBar ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[16px] text-forest">{formatMoney(price, currency)}</p>
            {hideStockHint ? null : (
              <p className="text-[12px] text-muted">{t("product.onlyLeftInStock", { count: quantityLeft })}</p>
            )}
          </div>
          <button
            type="button"
            onClick={handleStickyAddToCart}
            disabled={addingToCart || isLoading}
            className="btn-primary max-w-[200px] flex-1 py-3"
          >
            {addingToCart ? "…" : addLabel || t("design.addToBag")}
          </button>
        </div>
      </div>
    </>
  );
}
