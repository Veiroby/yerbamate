import { describe, expect, it } from "vitest";
import { calculateBundleSavings } from "./bundles";

describe("calculateBundleSavings", () => {
  const offer = { minQuantity: 2, discountPercent: 10 };

  it("does not discount a pre-order line", () => {
    const savings = calculateBundleSavings(
      [
        { quantity: 2, unitPrice: 20, isPreorder: false, product: { bundleOffers: [offer] } },
        { quantity: 2, unitPrice: 40, isPreorder: true, product: { bundleOffers: [offer], isPreorder: true } },
      ],
      [],
    );
    expect(savings).toBe(4);
  });
});
