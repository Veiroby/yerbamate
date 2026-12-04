"use client";

import { useEffect, useRef } from "react";
import { toast as sonnerToast } from "sonner";
import { formatMoney } from "@/lib/money";

type Props = {
  toastId: string | number;
  title: string;
  productName: string;
  imageUrl?: string | null;
  weight?: string | null;
  price?: number | null;
  currency?: string;
  quantity?: number;
  viewBagLabel: string;
  continueLabel: string;
  closeLabel: string;
  cartHref: string;
};

export function AddedToCartToast({
  toastId,
  title,
  productName,
  imageUrl,
  weight,
  price,
  currency = "EUR",
  quantity = 1,
  viewBagLabel,
  continueLabel,
  closeLabel,
  cartHref,
}: Props) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.focus();
    return () => {
      previouslyFocused?.focus();
    };
  }, []);

  const dismiss = () => sonnerToast.dismiss(toastId);
  const priceLabel =
    typeof price === "number" && Number.isFinite(price) ? formatMoney(price, currency) : null;

  return (
    <div
      ref={panelRef}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          dismiss();
        }
      }}
      className="pointer-events-auto w-[min(calc(100vw-1.5rem),24rem)] border border-border-divider bg-cream p-4 text-forest outline-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-3 focus-visible:outline-forest"
    >
      <div className="flex items-start gap-4">
        <div className="relative h-[88px] w-[72px] shrink-0 overflow-hidden bg-sage">
          {imageUrl ? (
            // Product photos may be local uploads or remote URLs the image optimizer does not allow.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="" className="h-full w-full object-cover" />
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <p className="font-display text-[26px] font-medium leading-[1.1]">{title}</p>
            <button
              type="button"
              onClick={dismiss}
              className="store-link -mr-1 min-h-11 min-w-11 text-[16px] leading-none text-muted"
              aria-label={closeLabel}
            >
              ×
            </button>
          </div>
          <p className="mt-1 text-[14px] leading-[1.5]">{productName}</p>
          {weight ? <p className="text-[12px] leading-[1.5] text-muted">{weight}</p> : null}
          {priceLabel ? (
            <p className="mt-1 text-[14px] leading-[1.5]">
              {priceLabel}
              {quantity > 1 ? <span className="text-muted"> · {quantity}</span> : null}
            </p>
          ) : null}
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <a href={cartHref} className="btn-primary min-h-11 flex-1 px-4 py-2.5 text-center" onClick={dismiss}>
          {viewBagLabel}
        </a>
        <button type="button" onClick={dismiss} className="store-link min-h-11 px-3 text-[14px] text-forest">
          {continueLabel}
        </button>
      </div>
    </div>
  );
}
