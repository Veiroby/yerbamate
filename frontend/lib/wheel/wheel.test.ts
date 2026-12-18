import { describe, expect, it } from "vitest";
import {
  OUTCOMES,
  SLICES,
  TOTAL_WEIGHT,
  generateUniqueCode,
  pickOutcome,
  sliceGeometry,
  sliceIndexOf,
} from "@/components/spin-to-win/prizes";
import { alreadySpunPayload, firstSliceIndex, resolveOutcome } from "@/lib/wheel/outcome";
import { classifyWheelProduct, type WheelPoolCandidate } from "@/lib/wheel/pool-rules";
import { outcomeById } from "@/components/spin-to-win/prizes";
import { quoteDiscountRecord, type DiscountRecord } from "@/lib/discount-quote";
import { renderWheelPrizeEmail } from "@/lib/wheel/render-prize-email";

function candidate(overrides: Partial<WheelPoolCandidate> = {}): WheelPoolCandidate {
  return {
    id: "p1",
    slug: "canarias-traditional-500g",
    name: "Canarias Traditional 500g",
    weight: "500g",
    priceEur: "9.00",
    categorySlug: "yerba-mate",
    image: "/uploads/canarias.png",
    active: true,
    archived: false,
    isDraft: false,
    isPreorder: false,
    quantityLeft: 4,
    ...overrides,
  };
}

function code(overrides: Partial<DiscountRecord> = {}): DiscountRecord {
  return {
    id: "d1",
    code: "YT10-ABCDEF",
    type: "PERCENTAGE",
    value: 10,
    minOrderValue: null,
    maxUses: 1,
    usedCount: 0,
    active: true,
    expiresAt: new Date("2099-01-01T00:00:00Z"),
    freeShipping: false,
    singleUse: true,
    usedAt: null,
    boundEmail: "anna@example.lv",
    wheelSpinId: "spin1",
    ...overrides,
  };
}

describe("wheel odds and slices", () => {
  it("uses the owner's weights out of 1000", () => {
    expect(TOTAL_WEIGHT).toBe(1000);
    expect(OUTCOMES.map((outcome) => [outcome.id, outcome.weight])).toEqual([
      ["gourd", 1],
      ["tea", 10],
      ["off20", 20],
      ["off15", 50],
      ["off10", 200],
      ["none", 2],
      ["shipping", 717],
    ]);
  });

  it("draws 16 slices that add up to a full circle", () => {
    expect(SLICES).toHaveLength(16);
    expect(SLICES.reduce((sum, slice) => sum + slice.angle, 0)).toBe(360);
    expect(SLICES.filter((slice) => slice.id === "gourd")).toHaveLength(1);
    const geo = sliceGeometry();
    expect(geo[geo.length - 1].a1).toBe(360);
  });

  it("picks an outcome from the weighted table", () => {
    const at = (weightIndex: number) => pickOutcome(OUTCOMES, () => (weightIndex + 0.5) / 1000).id;
    expect(at(0)).toBe("gourd");
    expect(at(1)).toBe("tea");
    expect(at(11)).toBe("off20");
    expect(at(31)).toBe("off15");
    expect(at(81)).toBe("off10");
    expect(at(282)).toBe("none");
    expect(at(283)).toBe("shipping");
    expect(at(999)).toBe("shipping");
  });

  it("lands on a slice that shows the awarded outcome", () => {
    const index = sliceIndexOf("off10", () => 0.5);
    expect(SLICES[index].id).toBe("off10");
    expect(firstSliceIndex("gourd")).toBe(15);
  });

  it("builds single-use codes without ambiguous characters", () => {
    const code = generateUniqueCode("YT10");
    expect(code).toMatch(/^YT10-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
  });
});

describe("empty prize pools", () => {
  const gourd = outcomeById("gourd")!;
  const tea = outcomeById("tea")!;

  it("turns an unavailable gourd into tea, then 20% off", () => {
    expect(resolveOutcome(gourd, { gourds: 1, teas: 0 }).id).toBe("gourd");
    expect(resolveOutcome(gourd, { gourds: 0, teas: 3 }).id).toBe("tea");
    expect(resolveOutcome(gourd, { gourds: 0, teas: 0 }).id).toBe("off20");
    expect(resolveOutcome(tea, { gourds: 2, teas: 0 }).id).toBe("off20");
  });
});

describe("already spun", () => {
  it("does not include a discount code", () => {
    const body = alreadySpunPayload({
      prizeId: "off10",
      prizeType: "DISCOUNT",
      prizeLabel: "10% atlaide",
    });
    expect(body).toEqual({
      status: "already_spun",
      prizeId: "off10",
      prizeType: "discount",
      prizeLabel: "10% atlaide",
      sliceIndex: firstSliceIndex("off10"),
      product: null,
    });
    expect(JSON.stringify(body)).not.toContain("discountCode");
  });
});

describe("in-stock pools", () => {
  it("follows the storefront sold-out rule and the owner's exclusions", () => {
    expect(classifyWheelProduct(candidate())).toBe("teas");
    expect(classifyWheelProduct(candidate({ quantityLeft: 0 }))).toBe("excluded");
    expect(classifyWheelProduct(candidate({ quantityLeft: -1 }))).toBe("excluded");
    expect(classifyWheelProduct(candidate({ isPreorder: true, quantityLeft: 10 }))).toBe("excluded");
    expect(classifyWheelProduct(candidate({ categorySlug: "drinks", name: "Club-Mate 0.5 L" }))).toBe("excluded");
    expect(classifyWheelProduct(candidate({ categorySlug: "accessories", name: "Bombilla 15cm", slug: "bombilla" }))).toBe(
      "excluded",
    );
    expect(
      classifyWheelProduct(
        candidate({
          slug: "rosamonte-traditional-1000g",
          name: "Rosamonte Traditional 1kg",
          weight: "1000g",
        }),
      ),
    ).toBe("excluded");
    expect(
      classifyWheelProduct(
        candidate({
          slug: "black-imperial-perito",
          name: "Black Imperial Perito Yerba Mate Gourd",
          categorySlug: "mate-gourds",
          quantityLeft: 1,
        }),
      ),
    ).toBe("gourds");
  });
});

describe("discount quotes", () => {
  const lines = [
    { unitPrice: 20, quantity: 1, isPreorder: false },
    { unitPrice: 40, quantity: 1, isPreorder: true },
  ];

  it("discounts only in-stock lines for a wheel code", () => {
    const quote = quoteDiscountRecord(code(), {
      subtotal: 60,
      lines,
      orderEmail: "anna@example.lv",
      locale: "lv",
    });
    expect(quote.kind).toBe("applied");
    if (quote.kind === "applied") expect(quote.discountAmount).toBe(2);
  });

  it("rejects a wheel code on a pre-order-only cart", () => {
    const quote = quoteDiscountRecord(code(), {
      subtotal: 40,
      lines: [{ unitPrice: 40, quantity: 1, isPreorder: true }],
      orderEmail: "anna@example.lv",
      locale: "en",
    });
    expect(quote.kind).toBe("reject");
  });

  it("zeros shipping for a free-shipping code and keeps it off a pre-order-only cart", () => {
    const shipping = code({ code: "YTSHIP-ABCDEF", freeShipping: true, type: "FIXED_AMOUNT", value: 0 });
    const mixed = quoteDiscountRecord(shipping, {
      subtotal: 60,
      lines,
      orderEmail: "anna@example.lv",
    });
    expect(mixed.kind).toBe("applied");
    if (mixed.kind === "applied") expect(mixed.freeShipping).toBe(true);

    const preorderOnly = quoteDiscountRecord(shipping, {
      subtotal: 40,
      lines: [{ unitPrice: 40, quantity: 1, isPreorder: true }],
      orderEmail: "anna@example.lv",
      locale: "lv",
    });
    expect(preorderOnly.kind).toBe("reject");
    if (preorderOnly.kind === "reject") expect(preorderOnly.message).toContain("priekšpasūt");
  });

  it("rejects a used, expired, or wrong-email wheel code", () => {
    expect(
      quoteDiscountRecord(code({ usedAt: new Date() }), {
        subtotal: 20,
        orderEmail: "anna@example.lv",
        locale: "lv",
      }).kind,
    ).toBe("reject");
    expect(
      quoteDiscountRecord(code({ expiresAt: new Date("2000-01-01") }), {
        subtotal: 20,
        orderEmail: "anna@example.lv",
      }).kind,
    ).toBe("reject");
    const mismatch = quoteDiscountRecord(code(), {
      subtotal: 20,
      orderEmail: "other@example.lv",
      locale: "en",
    });
    expect(mismatch.kind).toBe("reject");
    if (mismatch.kind === "reject") expect(mismatch.message).toMatch(/email/i);
  });

  it("leaves a legacy code as a skip when it is expired, and still skips pre-order lines", () => {
    const legacy = code({
      singleUse: false,
      freeShipping: false,
      wheelSpinId: null,
      boundEmail: null,
      maxUses: null,
      value: 5,
    });
    const applied = quoteDiscountRecord(legacy, {
      subtotal: 60,
      lines,
      locale: "en",
    });
    expect(applied.kind).toBe("applied");
    if (applied.kind === "applied") expect(applied.discountAmount).toBe(1);

    const preorderOnly = quoteDiscountRecord(legacy, {
      subtotal: 40,
      lines: [{ unitPrice: 40, quantity: 1, isPreorder: true }],
      locale: "en",
    });
    expect(preorderOnly.kind).toBe("reject");

    const expired = quoteDiscountRecord(
      { ...legacy, expiresAt: new Date("2000-01-01") },
      { subtotal: 60, lines },
    );
    expect(expired.kind).toBe("skip");
  });
});

describe("winner emails", () => {
  it("fills the discount and claim templates", () => {
    const discount = renderWheelPrizeEmail({
      name: "Anna",
      locale: "lv",
      outcome: outcomeById("off10")!,
      discountCode: "YT10-7K4M9P",
      expiresAt: new Date("2026-12-31T22:00:00Z"),
    });
    expect("html" in discount).toBe(true);
    if ("html" in discount) {
      expect(discount.subject).toContain("10% atlaide");
      expect(discount.html).toContain("YT10-7K4M9P");
      expect(discount.html).not.toContain("{{");
    }

    const claim = renderWheelPrizeEmail({
      name: "",
      locale: "en",
      outcome: outcomeById("gourd")!,
      product: { name: "Black Imperial Perito Yerba Mate Gourd", image: "/uploads/gourd.png" },
    });
    expect("html" in claim).toBe(true);
    if ("html" in claim) {
      expect(claim.subject).toContain("Black Imperial Perito");
      expect(claim.html).toContain("friend");
      expect(claim.html).toContain("https://www.yerbatea.lv/uploads/gourd.png");
      expect(claim.html).toContain("Parcel locker");
    }
  });
});
