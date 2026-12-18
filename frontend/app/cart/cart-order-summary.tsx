"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useTranslation } from "@/lib/translation-context";
import { contentAttrs } from "@/lib/content-attrs";
import { DiscountCodeInput } from "./discount-code-input";
import { CartShippingPreview } from "./cart-shipping-preview";
import { CartReminder } from "@/app/components/cart-reminder";
import { formatMoney } from "@/lib/money";

type Props = {
  subtotal: number;
  currency: string;
  showReminder: boolean;
  bundleSavings?: number;
  itemCount?: number;
};

export function CartOrderSummary({ subtotal, currency, showReminder, bundleSavings = 0, itemCount = 0 }: Props) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const checkoutPrefix = pathname?.match(/^\/(lv|en)/)?.[0] ?? "";
  const checkoutAction = checkoutPrefix ? `${checkoutPrefix}/checkout` : "/checkout";
  const [appliedDiscount, setAppliedDiscount] = useState<{
    code: string;
    type: string;
    value: number;
    discountAmount: number;
    freeShipping?: boolean;
  } | null>(null);

  const discountAmount = appliedDiscount?.discountAmount ?? 0;
  const discountedSubtotal = subtotal - discountAmount - bundleSavings;

  return (
    <div className="flex flex-col gap-[22px] bg-sage p-6 lg:p-[30px]">
      <h2 className="font-display text-[34px] font-medium leading-[1.05] text-forest lg:text-[37px]">{t("cart.orderSummary")}</h2>
      <dl className="flex flex-col gap-3 text-[14px]">
        <div className="flex justify-between text-forest">
          <dt>{t("cart.subtotal")} · {itemCount === 1 ? t("design.itemOne", { count: itemCount }) : t("design.items", { count: itemCount })}</dt>
          <dd>{formatMoney(subtotal, currency)}</dd>
        </div>
        {bundleSavings > 0 && (
          <div className="flex justify-between text-terracotta">
            <dt>{t("cart.bundleSavings")}</dt>
            <dd>-{formatMoney(bundleSavings, currency)}</dd>
          </div>
        )}
        {appliedDiscount && !appliedDiscount.freeShipping && (
          <div className="flex justify-between text-terracotta">
            <dt>{t("cart.discountCode", { code: appliedDiscount.code })}</dt>
            <dd>-{formatMoney(discountAmount, currency)}</dd>
          </div>
        )}
        {appliedDiscount?.freeShipping && (
          <div className="flex justify-between text-terracotta">
            <dt>{t("cart.freeShippingCode", { code: appliedDiscount.code })}</dt>
            <dd>{formatMoney(0, currency)}</dd>
          </div>
        )}
        <div className="border-t border-border-divider pt-3">
          <CartShippingPreview
            subtotal={discountedSubtotal}
            currency={currency}
            freeShipping={Boolean(appliedDiscount?.freeShipping)}
          />
        </div>
        <div className="flex justify-between border-t border-border-divider pt-5 text-[20px] text-forest lg:text-[22px]">
          <dt>{t("checkout.estimatedTotal")}</dt>
          <dd>{formatMoney(Math.max(0, discountedSubtotal), currency)}</dd>
        </div>
      </dl>
      <p className="text-[12px] text-muted">{t("design.estimatedNote")}</p>

      <div>
        <DiscountCodeInput
          subtotal={subtotal}
          currency={currency}
          onDiscountApplied={setAppliedDiscount}
        />
      </div>

      <form action={checkoutAction} method="get" className="pt-1">
        {appliedDiscount && (
          <input type="hidden" name="discountCode" value={appliedDiscount.code} />
        )}
        <button type="submit" className="btn-primary w-full justify-between">
          <span className="flex-1 text-left">{t("design.continueCheckout")}</span>
          <span className="text-[20px]" aria-hidden>↗</span>
        </button>
      </form>

      <p className="text-[12px] text-muted">{t("design.checkoutNote")}</p>
      <p className="text-[12px] text-muted">{t("cart.youCanCheckout")}</p>
      {showReminder && (
        <div className="border-t border-gray-100 pt-4">
          <p className="mb-2 text-xs font-medium text-gray-700" {...contentAttrs("cart.reminderTitle", "cart.getReminder", t("cart.getReminder"))}>
            {t("cart.getReminder")}
          </p>
          <CartReminder />
        </div>
      )}
    </div>
  );
}
