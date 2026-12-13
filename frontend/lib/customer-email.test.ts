import { describe, expect, it } from "vitest";
import {
  brewingGuideUrl,
  buildOrderEmailVariables,
  buildSampleOrderEmailVariables,
  customerNameForEmail,
  emailLocaleOf,
  fulfillmentMethodLabel,
} from "@/lib/email-order-blocks";
import {
  renderFileCustomerEmail,
  shouldAppendOrderDetails,
} from "@/lib/email-file-templates";
import { buildCarrierTrackingUrl, sanitizeTrackingUrl } from "@/lib/tracking-links";
import {
  signCartReminderUnsubscribe,
  verifyCartReminderUnsubscribe,
} from "@/lib/email-unsubscribe";
import {
  abandonedCartMaxAgeHours,
  isWithinAbandonedCartWindow,
  orderFollowsCartUpdate,
} from "@/lib/abandoned-cart-guard";

const templates = ["order-confirmation", "order-shipped", "cart-reminder"] as const;

describe("customer email files", () => {
  it("fills every placeholder in the LV and EN templates", () => {
    for (const locale of ["lv", "en"] as const) {
      const variables = {
        ...buildSampleOrderEmailVariables("https://yerbatea.lv", "anna@example.com"),
        ...buildOrderEmailVariables({
          orderNumber: "ORD-1042",
          email: "anna@example.com",
          total: 28.79,
          currency: "EUR",
          subtotal: { toString: () => "26.40" },
          shippingCost: { toString: () => "0" },
          tax: { toString: () => "2.39" },
          shippingAddress: { name: "Anna", dpdPickupPointId: "1", shippingMethodId: "dpd-parcel-machine" },
          items: [
            {
              quantity: 1,
              unitPrice: { toString: () => "8.80" },
              total: { toString: () => "8.80" },
              product: {
                name: "Canarias Traditional 500g",
                slug: "canarias-traditional-500g",
                images: [{ url: "https://yerbatea.lv/uploads/canarias.jpg" }],
              },
              variant: { name: "500g" },
            },
          ],
          siteOrigin: "https://yerbatea.lv",
          locale,
          hasAccount: false,
          dpdTrackingNumber: "05851234567890",
          carrier: "dpd",
          trackingNumber: "05851234567890",
        }),
        unsubscribeUrl: "https://yerbatea.lv/api/email/unsubscribe?token=sample",
        cartUrl: `https://yerbatea.lv/${locale}/cart`,
      };
      for (const template of templates) {
        const rendered = renderFileCustomerEmail(template, locale, variables);
        expect(rendered.unreplaced, `${template}.${locale}`).toEqual([]);
        expect(rendered.html.split(/<\/html>/i)[1]?.trim() ?? "").toBe("");
      }
    }
  });

  it("does not append order details after a full HTML document", () => {
    const full = "<!DOCTYPE html><html><body>Hi</body></html>";
    expect(shouldAppendOrderDetails(full, true)).toBe(false);
    expect(shouldAppendOrderDetails("<p>Fragment</p>", true)).toBe(true);
    expect(shouldAppendOrderDetails("<p>{{orderDetails}}</p>", true)).toBe(false);
  });

  it("uses the brewing section and a name fallback", () => {
    expect(brewingGuideUrl("https://yerbatea.lv", "lv")).toBe("https://yerbatea.lv/lv#brewing");
    expect(brewingGuideUrl("https://yerbatea.lv/", "en")).toBe("https://yerbatea.lv/en#brewing");
    expect(customerNameForEmail("  ", "lv")).toBe("draugs");
    expect(customerNameForEmail(null, "en")).toBe("friend");
    expect(emailLocaleOf(undefined)).toBe("lv");
    expect(emailLocaleOf("en")).toBe("en");
    expect(
      fulfillmentMethodLabel({
        locale: "lv",
        shippingAddress: { dpdPickupPointId: "42" },
      }),
    ).toBe("DPD pakomāts");
    expect(
      fulfillmentMethodLabel({
        locale: "en",
        shippingAddress: { shippingMethodName: "Local pickup" },
      }),
    ).toBe("Local pickup");
  });
});

describe("carrier tracking links", () => {
  it("builds https links and rejects non-http urls", () => {
    expect(buildCarrierTrackingUrl("dpd", "0585")).toContain("0585");
    expect(buildCarrierTrackingUrl("omniva", "CE1")).toMatch(/^https:\/\/www\.omniva\.lv\//);
    expect(buildCarrierTrackingUrl("latvijas-pasts", "RL1")).toContain("RL1");
    expect(buildCarrierTrackingUrl("venipak", "V1")).toMatch(/^https:\/\/venipak\.com\//);
    expect(buildCarrierTrackingUrl("smartposti", "SP1")).toMatch(/^https:\/\/www\.smartposti\.lv\//);
    expect(buildCarrierTrackingUrl("other", "X")).toBeNull();
    expect(sanitizeTrackingUrl("javascript:alert(1)")).toBeNull();
  });
});

describe("abandoned cart cron guard", () => {
  const now = new Date("2026-12-13T12:00:00Z");

  it("defaults the max age to 72 hours and ignores junk", () => {
    expect(abandonedCartMaxAgeHours({})).toBe(72);
    expect(abandonedCartMaxAgeHours({ ABANDONED_CART_MAX_AGE_HOURS: "48" })).toBe(48);
    expect(abandonedCartMaxAgeHours({ ABANDONED_CART_MAX_AGE_HOURS: "0" })).toBe(72);
  });

  it("keeps carts that are idle but younger than the max age", () => {
    const twoHoursAgo = new Date("2026-12-13T10:00:00Z");
    const threeDaysAgo = new Date("2026-12-10T11:00:00Z");
    const window = { minIdleMs: 2 * 60 * 60 * 1000, maxAgeHours: 72 };
    expect(isWithinAbandonedCartWindow(twoHoursAgo, now, window)).toBe(true);
    expect(isWithinAbandonedCartWindow(new Date("2026-12-13T11:30:00Z"), now, window)).toBe(false);
    expect(isWithinAbandonedCartWindow(threeDaysAgo, now, window)).toBe(false);
  });

  it("skips a cart when that email ordered after the cart was updated", () => {
    const updated = new Date("2026-12-13T09:00:00Z");
    const orders = [
      { email: "Buyer@Example.com", createdAt: new Date("2026-12-13T09:05:00Z") },
    ];
    expect(orderFollowsCartUpdate(updated, "buyer@example.com", orders)).toBe(true);
    expect(
      orderFollowsCartUpdate(updated, "buyer@example.com", [
        { email: "buyer@example.com", createdAt: new Date("2026-12-13T08:00:00Z") },
      ]),
    ).toBe(false);
    expect(orderFollowsCartUpdate(updated, null, orders)).toBe(false);
  });
});

describe("cart reminder unsubscribe", () => {
  it("round-trips a signed token", () => {
    process.env.EMAIL_UNSUBSCRIBE_SECRET = "test-secret";
    const token = signCartReminderUnsubscribe("Buyer@Example.com", 60);
    expect(verifyCartReminderUnsubscribe(token)).toEqual({ email: "buyer@example.com" });
    expect(verifyCartReminderUnsubscribe(`${token}x`)).toBeNull();
  });
});
