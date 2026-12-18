import { describe, expect, it } from "vitest";
import { checkoutDiscountCandidates, selectCheckoutDiscount } from "./checkout-discount";
import type { CheckoutDiscountDecision } from "./discount-redemption";

describe("checkoutDiscountCandidates", () => {
  it("prefers the typed code, then the remembered code, then account codes", () => {
    expect(
      checkoutDiscountCandidates({
        explicit: " news-abc ",
        remembered: "YT10-ABCDEF",
        accountCodes: ["YT20-ZZZZZZ", "YT10-ABCDEF"],
      }).map((item) => item.code),
    ).toEqual(["NEWS-ABC", "YT10-ABCDEF", "YT20-ZZZZZZ"]);
  });
});

describe("selectCheckoutDiscount", () => {
  const applied = (code: string): CheckoutDiscountDecision => ({
    action: "apply",
    code,
    discountAmount: 2,
    freeShipping: false,
    claim: { id: code, singleUse: true, maxUses: 1 },
  });

  it("keeps an explicit rejection instead of swapping in another code", async () => {
    const decision = await selectCheckoutDiscount(
      [
        { code: "OLD", explicit: true },
        { code: "NEW", explicit: false },
      ],
      async (code) => (code === "NEW" ? applied(code) : { action: "reject", status: 400, error: "used" }),
    );
    expect(decision).toEqual({ action: "reject", status: 400, error: "used" });
  });

  it("falls through a remembered code that does not apply", async () => {
    const decision = await selectCheckoutDiscount(
      [
        { code: "REMEMBERED", explicit: false },
        { code: "ACCOUNT", explicit: false },
      ],
      async (code) => (code === "ACCOUNT" ? applied(code) : { action: "reject", status: 400, error: "email" }),
    );
    expect(decision.action).toBe("apply");
    if (decision.action === "apply") expect(decision.code).toBe("ACCOUNT");
  });
});
