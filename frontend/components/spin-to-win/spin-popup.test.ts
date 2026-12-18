import { describe, expect, it } from "vitest";
import { isSpinPopupExcludedPath } from "./spin-popup";

describe("isSpinPopupExcludedPath", () => {
  it("allows ordinary storefront pages", () => {
    expect(isSpinPopupExcludedPath("/lv")).toBe(false);
    expect(isSpinPopupExcludedPath("/en")).toBe(false);
    expect(isSpinPopupExcludedPath("/lv/products")).toBe(false);
    expect(isSpinPopupExcludedPath("/en/products/canarias")).toBe(false);
    expect(isSpinPopupExcludedPath("/lv/shipping-policy")).toBe(false);
  });

  it("skips checkout, cart, and the shareable spin page", () => {
    expect(isSpinPopupExcludedPath("/lv/checkout")).toBe(true);
    expect(isSpinPopupExcludedPath("/en/checkout/success")).toBe(true);
    expect(isSpinPopupExcludedPath("/lv/checkout/wire-transfer-success")).toBe(true);
    expect(isSpinPopupExcludedPath("/lv/cart")).toBe(true);
    expect(isSpinPopupExcludedPath("/en/cart/")).toBe(true);
    expect(isSpinPopupExcludedPath("/lv/spin")).toBe(true);
    expect(isSpinPopupExcludedPath("/en/spin")).toBe(true);
    expect(isSpinPopupExcludedPath("/spin")).toBe(true);
  });

  it("skips admin and the Telegram mini app", () => {
    expect(isSpinPopupExcludedPath("/admin")).toBe(true);
    expect(isSpinPopupExcludedPath("/admin/orders")).toBe(true);
    expect(isSpinPopupExcludedPath("/tg")).toBe(true);
    expect(isSpinPopupExcludedPath("/tg/cart")).toBe(true);
  });
});
