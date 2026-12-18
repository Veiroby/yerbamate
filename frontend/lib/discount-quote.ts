import { WHEEL_CODES_APPLY_TO_PREORDER } from "@/lib/wheel/config";

export type CheckoutLine = {
  unitPrice: number;
  quantity: number;
  isPreorder: boolean;
};

export type DiscountRecord = {
  id: string;
  code: string;
  type: "FIXED_AMOUNT" | "PERCENTAGE";
  value: { toString(): string } | number | string;
  minOrderValue: { toString(): string } | number | string | null;
  maxUses: number | null;
  usedCount: number;
  active: boolean;
  expiresAt: Date | null;
  freeShipping: boolean;
  singleUse: boolean;
  usedAt: Date | null;
  boundEmail: string | null;
  wheelSpinId: string | null;
};

export type DiscountRejectReason =
  | "missing"
  | "inactive"
  | "expired"
  | "used"
  | "min_order"
  | "email"
  | "preorder";

type Locale = "lv" | "en";

export type AppliedDiscount = {
  kind: "applied";
  id: string;
  code: string;
  type: "FIXED_AMOUNT" | "PERCENTAGE" | "FREE_SHIPPING";
  value: number;
  discountAmount: number;
  freeShipping: boolean;
  singleUse: boolean;
  maxUses: number | null;
  wheelCode: boolean;
};

export type DiscountQuote =
  | { kind: "none" }
  | { kind: "skip"; reason: DiscountRejectReason; message: string }
  | { kind: "reject"; reason: DiscountRejectReason; message: string }
  | AppliedDiscount;

function localeOf(value: string | null | undefined): Locale {
  return value === "lv" ? "lv" : "en";
}

function money(value: { toString(): string } | number | string | null | undefined): number {
  if (value == null) return 0;
  const parsed = typeof value === "number" ? value : Number(value.toString());
  return Number.isFinite(parsed) ? parsed : 0;
}

function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function isStrictWheelCode(discount: Pick<DiscountRecord, "singleUse" | "freeShipping" | "wheelSpinId">): boolean {
  return discount.singleUse || discount.freeShipping || discount.wheelSpinId != null;
}

function message(reason: DiscountRejectReason, locale: Locale, minOrder?: number): string {
  const lv = locale === "lv";
  switch (reason) {
    case "missing":
      return lv ? "Nederīgs atlaides kods" : "Invalid discount code";
    case "inactive":
      return lv ? "Šis kods vairs nav aktīvs" : "This discount code is no longer active";
    case "expired":
      return lv ? "Šī koda derīguma termiņš ir beidzies" : "This discount code has expired";
    case "used":
      return lv
        ? "Šis kods jau ir izmantots"
        : "This code has already been used";
    case "min_order":
      return lv
        ? `Minimālā pasūtījuma summa ir EUR ${(minOrder ?? 0).toFixed(2)}`
        : `Minimum order value of EUR ${(minOrder ?? 0).toFixed(2)} required`;
    case "email":
      return lv
        ? "Šis kods der tikai e-pastam, ar kuru tas laimēts"
        : "This code can only be used with the email it was won with";
    case "preorder":
      return lv
        ? "Šis kods neattiecas uz priekšpasūtījuma precēm"
        : "This code does not apply to pre-order items";
  }
}

function lineSubtotal(lines: CheckoutLine[], predicate: (line: CheckoutLine) => boolean): number {
  return lines.reduce((sum, line) => {
    if (!predicate(line)) return sum;
    return sum + line.unitPrice * line.quantity;
  }, 0);
}

export function quoteDiscountRecord(
  discount: DiscountRecord | null,
  input: {
    subtotal: number;
    lines?: CheckoutLine[];
    orderEmail?: string | null;
    locale?: string | null;
    now?: Date;
    applyToPreorder?: boolean;
  },
): DiscountQuote {
  const locale = localeOf(input.locale);
  const now = input.now ?? new Date();
  if (!discount) {
    return { kind: "skip", reason: "missing", message: message("missing", locale) };
  }

  const strict = isStrictWheelCode(discount);
  const fail = (reason: DiscountRejectReason, minOrder?: number): DiscountQuote => {
    const text = message(reason, locale, minOrder);
    return strict ? { kind: "reject", reason, message: text } : { kind: "skip", reason, message: text };
  };

  if (!discount.active) return fail("inactive");
  if (discount.expiresAt && discount.expiresAt.getTime() <= now.getTime()) return fail("expired");
  if (discount.singleUse && discount.usedAt) return fail("used");
  if (discount.maxUses != null && discount.usedCount >= discount.maxUses) {
    const text =
      locale === "lv"
        ? "Šis kods jau ir izmantots"
        : discount.singleUse
          ? "This code has already been used"
          : "This discount code has reached its maximum uses";
    return strict
      ? { kind: "reject", reason: "used", message: text }
      : { kind: "skip", reason: "used", message: text };
  }

  const minOrder = discount.minOrderValue == null ? null : money(discount.minOrderValue);
  if (minOrder != null && input.subtotal < minOrder) return fail("min_order", minOrder);

  const bound = discount.boundEmail?.trim().toLowerCase() ?? "";
  const orderEmail = input.orderEmail?.trim().toLowerCase() ?? "";
  if (bound && orderEmail && bound !== orderEmail) return fail("email");

  const applyToPreorder = input.applyToPreorder ?? WHEEL_CODES_APPLY_TO_PREORDER;
  const lines = input.lines ?? [];
  const excludePreorder = !applyToPreorder && lines.length > 0;
  const eligible = excludePreorder
    ? lineSubtotal(lines, (line) => !line.isPreorder)
    : input.subtotal;

  if (excludePreorder && eligible <= 0) {
    const text = message("preorder", locale);
    return { kind: "reject", reason: "preorder", message: text };
  }

  if (discount.freeShipping) {
    return {
      kind: "applied",
      id: discount.id,
      code: discount.code,
      type: "FREE_SHIPPING",
      value: 0,
      discountAmount: 0,
      freeShipping: true,
      singleUse: discount.singleUse,
      maxUses: discount.maxUses,
      wheelCode: strict,
    };
  }

  const value = money(discount.value);
  const discountAmount =
    discount.type === "PERCENTAGE"
      ? roundMoney((eligible * value) / 100)
      : roundMoney(Math.min(value, eligible));

  return {
    kind: "applied",
    id: discount.id,
    code: discount.code,
    type: discount.type,
    value,
    discountAmount,
    freeShipping: false,
    singleUse: discount.singleUse,
    maxUses: discount.maxUses,
    wheelCode: strict,
  };
}
