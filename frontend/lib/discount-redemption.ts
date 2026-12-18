import "server-only";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/app/generated/prisma/client";
import { checkoutDiscountCandidates, selectCheckoutDiscount } from "@/lib/checkout-discount";
import {
  quoteDiscountRecord,
  type AppliedDiscount,
  type CheckoutLine,
  type DiscountRecord,
} from "@/lib/discount-quote";

export type DiscountClaimTarget = {
  id: string;
  singleUse: boolean;
  maxUses: number | null;
};

export type CheckoutDiscountDecision =
  | {
      action: "apply";
      code: string;
      discountAmount: number;
      freeShipping: boolean;
      claim: DiscountClaimTarget;
    }
  | { action: "ignore" }
  | { action: "reject"; status: number; error: string };

class DiscountClaimError extends Error {
  constructor() {
    super("discount_claim_failed");
    this.name = "DiscountClaimError";
  }
}

function alreadyUsedMessage(locale: string | null | undefined): string {
  return locale === "lv"
    ? "Šis kods jau ir izmantots. Lūdzu, atsvaidziniet lapu."
    : "This code has already been used. Please refresh the page.";
}

function asRecord(row: {
  id: string;
  code: string;
  type: "FIXED_AMOUNT" | "PERCENTAGE";
  value: { toString(): string } | number;
  minOrderValue: { toString(): string } | number | null;
  maxUses: number | null;
  usedCount: number;
  active: boolean;
  expiresAt: Date | null;
  freeShipping: boolean;
  singleUse: boolean;
  usedAt: Date | null;
  boundEmail: string | null;
  wheelSpinId: string | null;
}): DiscountRecord {
  return row;
}

export async function findOpenDiscountCodesForEmail(email: string | null | undefined): Promise<string[]> {
  const boundEmail = email?.trim().toLowerCase() ?? "";
  if (!boundEmail) return [];
  const now = new Date();
  const rows = await prisma.discountCode.findMany({
    where: {
      boundEmail,
      active: true,
      usedAt: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: { code: true },
  });
  return rows.map((row) => row.code);
}

export async function resolveCheckoutDiscount(input: {
  explicitCode?: string | null;
  rememberedCode?: string | null;
  accountEmail?: string | null;
  lines: CheckoutLine[];
  subtotal: number;
  orderEmail?: string | null;
  locale?: string | null;
}): Promise<CheckoutDiscountDecision> {
  const accountCodes = await findOpenDiscountCodesForEmail(input.accountEmail);
  const candidates = checkoutDiscountCandidates({
    explicit: input.explicitCode,
    remembered: input.rememberedCode,
    accountCodes,
  });
  return selectCheckoutDiscount(candidates, (code) =>
    decideCheckoutDiscount({
      code,
      lines: input.lines,
      subtotal: input.subtotal,
      orderEmail: input.orderEmail,
      locale: input.locale,
    }),
  );
}

export async function decideCheckoutDiscount(input: {
  code: string | null | undefined;
  lines: CheckoutLine[];
  subtotal: number;
  orderEmail?: string | null;
  locale?: string | null;
}): Promise<CheckoutDiscountDecision> {
  const raw = input.code?.trim();
  if (!raw) return { action: "ignore" };

  const row = await prisma.discountCode.findUnique({
    where: { code: raw.toUpperCase() },
  });
  const quote = quoteDiscountRecord(row ? asRecord(row) : null, {
    subtotal: input.subtotal,
    lines: input.lines,
    orderEmail: input.orderEmail,
    locale: input.locale,
  });

  if (quote.kind === "reject") {
    return { action: "reject", status: 400, error: quote.message };
  }
  if (quote.kind !== "applied") return { action: "ignore" };
  return {
    action: "apply",
    code: quote.code,
    discountAmount: quote.discountAmount,
    freeShipping: quote.freeShipping,
    claim: { id: quote.id, singleUse: quote.singleUse, maxUses: quote.maxUses },
  };
}

export async function quoteCartDiscount(input: {
  code: string;
  lines: CheckoutLine[];
  subtotal: number;
  locale?: string | null;
}): Promise<AppliedDiscount | { error: string }> {
  const row = await prisma.discountCode.findUnique({
    where: { code: input.code.trim().toUpperCase() },
  });
  const quote = quoteDiscountRecord(row ? asRecord(row) : null, {
    subtotal: input.subtotal,
    lines: input.lines,
    locale: input.locale,
  });
  if (quote.kind !== "applied") {
    return { error: quote.kind === "none" ? "Invalid discount code" : quote.message };
  }
  return quote;
}

/**
 * Atomic redemption. Single-use codes update only while usedAt is null.
 * Limited codes increment only while usedCount is still under maxUses.
 * Returns false when a concurrent checkout already consumed the code.
 */
export async function claimDiscountCode(
  tx: Prisma.TransactionClient,
  claim: DiscountClaimTarget,
  orderId: string,
): Promise<boolean> {
  const now = new Date();
  const result = await tx.discountCode.updateMany({
    where: {
      id: claim.id,
      active: true,
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      ...(claim.singleUse
        ? { usedAt: null }
        : claim.maxUses != null
          ? { usedCount: { lt: claim.maxUses } }
          : {}),
    },
    data: {
      usedCount: { increment: 1 },
      ...(claim.singleUse ? { usedAt: now, usedOrderId: orderId } : {}),
    },
  });
  return result.count === 1;
}

export async function commitCheckoutOrder<T extends { id: string }>(
  claim: DiscountClaimTarget | null,
  locale: string | null | undefined,
  create: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<{ ok: true; order: T } | { ok: false; status: number; error: string }> {
  try {
    const order = await prisma.$transaction(async (tx) => {
      const created = await create(tx);
      if (claim) {
        const claimed = await claimDiscountCode(tx, claim, created.id);
        if (!claimed) throw new DiscountClaimError();
      }
      return created;
    });
    return { ok: true, order };
  } catch (error) {
    if (error instanceof DiscountClaimError) {
      return { ok: false, status: 409, error: alreadyUsedMessage(locale) };
    }
    throw error;
  }
}
