import type { CheckoutDiscountDecision } from "@/lib/discount-redemption";

export function checkoutDiscountCandidates(input: {
  explicit?: string | null;
  remembered?: string | null;
  accountCodes?: string[] | null;
}): { code: string; explicit: boolean }[] {
  const out: { code: string; explicit: boolean }[] = [];
  const push = (value: string | null | undefined, explicit: boolean) => {
    const code = value?.trim().toUpperCase() ?? "";
    if (!code || out.some((item) => item.code === code)) return;
    out.push({ code, explicit });
  };
  push(input.explicit, true);
  push(input.remembered, false);
  for (const code of input.accountCodes ?? []) push(code, false);
  return out;
}

/**
 * Use the first code that prices. An explicit code that is rejected is not
 * replaced by a quieter fallback — the shopper asked for that code.
 */
export async function selectCheckoutDiscount(
  candidates: { code: string; explicit: boolean }[],
  decide: (code: string) => Promise<CheckoutDiscountDecision>,
): Promise<CheckoutDiscountDecision> {
  let fallbackReject: CheckoutDiscountDecision | null = null;
  for (const candidate of candidates) {
    const decision = await decide(candidate.code);
    if (decision.action === "apply") return decision;
    if (decision.action === "reject") {
      fallbackReject = decision;
      if (candidate.explicit) return decision;
    }
  }
  return fallbackReject ?? { action: "ignore" };
}
