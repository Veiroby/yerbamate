import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { GA4_CONNECT_SRC, GA4_IMG_SRC, GA4_SCRIPT_SRC } from "./csp";
import {
  analyticsStorageGranted,
  buildAddToCartEvent,
  buildBeginCheckoutEvent,
  buildPurchaseEvent,
  buildViewItemEvent,
  ga4BootstrapSource,
  ga4Currency,
  ga4PurchaseClaimId,
  ga4PurchaseDecision,
  GA_CONSENT_STORAGE_KEY,
} from "./ga4";
import { ga4PurchaseToken, ga4PurchaseTokenMatches, withGa4PurchaseToken } from "./ga4-purchase-token";

const REQUIRED_COLLECT_HOSTS = [
  "https://analytics.google.com",
  "https://www.google.com",
  "https://*.analytics.google.com",
  "https://*.google-analytics.com",
  "https://www.google-analytics.com",
];

describe("GA4 consent", () => {
  it("grants analytics after accept and denies essential-only on the storefront", () => {
    expect(analyticsStorageGranted("accepted", "/lv")).toBe(true);
    expect(analyticsStorageGranted("accepted", "/en/checkout")).toBe(true);
    expect(analyticsStorageGranted("rejected", "/lv")).toBe(false);
    expect(analyticsStorageGranted("rejected", "/en")).toBe(false);
    expect(analyticsStorageGranted(null, "/lv")).toBe(false);
    expect(analyticsStorageGranted(null, "/en/products/canarias")).toBe(false);
  });

  it("does not leave hidden-banner surfaces stuck denied before a choice", () => {
    expect(analyticsStorageGranted(null, "/tg")).toBe(true);
    expect(analyticsStorageGranted(null, "/tg/checkout")).toBe(true);
    expect(analyticsStorageGranted(null, "/admin/orders")).toBe(true);
    expect(analyticsStorageGranted("rejected", "/tg")).toBe(false);
    expect(analyticsStorageGranted("rejected", "/admin")).toBe(false);
  });

  it("bootstraps consent mode before config and does not auto-send page views", () => {
    const source = ga4BootstrapSource("G-NCGS9RHWLK");
    expect(source).toContain(GA_CONSENT_STORAGE_KEY);
    expect(source).toContain('gtag("consent", "default"');
    expect(source).toContain("analytics_storage: state");
    expect(source).toContain("ad_user_data: state");
    expect(source).toContain("ad_personalization: state");
    expect(source).toContain('send_page_view: false');
    expect(source).toContain('"G-NCGS9RHWLK"');
    expect(source.indexOf('gtag("consent", "default"')).toBeLessThan(
      source.indexOf('gtag("config"'),
    );
  });
});

describe("GA4 ecommerce payloads", () => {
  it("builds view_item, add_to_cart and begin_checkout in EUR", () => {
    expect(
      buildViewItemEvent({
        itemId: "prod_1",
        itemName: "Canarias",
        price: 8.5,
        currency: "eur",
        category: "yerba-mate",
      }),
    ).toEqual({
      currency: "EUR",
      value: 8.5,
      items: [
        {
          item_id: "prod_1",
          item_name: "Canarias",
          price: 8.5,
          quantity: 1,
          index: 0,
          item_category: "yerba-mate",
        },
      ],
    });

    expect(
      buildAddToCartEvent({
        itemId: "prod_1",
        itemName: "Canarias",
        unitPrice: 8.5,
        quantity: 2,
        currency: "EUR",
      }),
    ).toMatchObject({ currency: "EUR", value: 17, items: [{ quantity: 2, price: 8.5 }] });

    expect(
      buildBeginCheckoutEvent({
        currency: "EUR",
        value: 21.49,
        coupon: "WELCOME",
        items: [{ itemId: "prod_1", itemName: "Canarias", price: 8.5, quantity: 2 }],
      }),
    ).toMatchObject({
      currency: "EUR",
      value: 21.49,
      coupon: "WELCOME",
      items: [{ item_id: "prod_1", quantity: 2 }],
    });
  });

  it("builds one purchase payload with transaction id, EUR value and items", () => {
    const event = buildPurchaseEvent({
      orderNumber: "LV26-42",
      total: 24.99,
      currency: "eur",
      tax: 0,
      shipping: 4.99,
      coupon: "MATE10",
      items: [
        { productId: "prod_1", name: "Canarias", unitPrice: 10, quantity: 2 },
        { productId: null, name: "  ", unitPrice: 1.2, quantity: 1 },
      ],
    });

    expect(event).toEqual({
      transaction_id: "LV26-42",
      currency: "EUR",
      value: 24.99,
      tax: 0,
      shipping: 4.99,
      coupon: "MATE10",
      items: [
        { item_id: "prod_1", item_name: "Canarias", price: 10, quantity: 2, index: 0 },
        { item_id: "item-2", item_name: "Item", price: 1.2, quantity: 1, index: 1 },
      ],
    });
    expect(ga4Currency(null)).toBe("EUR");
    expect(ga4Currency("usd")).toBe("USD");
  });
});

describe("GA4 purchase exactly once", () => {
  it("sends only for paid orders and waits while payment is still pending", () => {
    expect(ga4PurchaseDecision({ status: "PAID" })).toBe("send");
    expect(ga4PurchaseDecision({ status: "PROCESSING" })).toBe("send");
    expect(ga4PurchaseDecision({ status: "SHIPPED" })).toBe("send");
    expect(ga4PurchaseDecision({ status: "REQUIRES_PAYMENT", stripePaid: true })).toBe("send");
    expect(ga4PurchaseDecision({ status: "REQUIRES_PAYMENT" })).toBe("pending");
    expect(ga4PurchaseDecision({ status: "PENDING" })).toBe("pending");
    expect(ga4PurchaseDecision({ status: "CANCELLED" })).toBe("skip");
    expect(ga4PurchaseDecision({ status: "REFUNDED", stripePaid: true })).toBe("skip");
  });

  it("uses a stable claim id so a second success-page load cannot insert another hit", () => {
    expect(ga4PurchaseClaimId("order_abc")).toBe("ga4purchase_order_abc");
    expect(ga4PurchaseClaimId("order_abc")).toBe(ga4PurchaseClaimId("order_abc"));
  });

  const previousEncryption = process.env.ENCRYPTION_KEY;

  afterEach(() => {
    if (previousEncryption === undefined) delete process.env.ENCRYPTION_KEY;
    else process.env.ENCRYPTION_KEY = previousEncryption;
  });

  it("accepts the Makecommerce return token for that order only", () => {
    process.env.ENCRYPTION_KEY = "test-secret";
    const token = ga4PurchaseToken("LV26-42");
    expect(token).toBeTruthy();
    expect(ga4PurchaseTokenMatches("LV26-42", token)).toBe(true);
    expect(ga4PurchaseTokenMatches("LV26-43", token)).toBe(false);
    expect(ga4PurchaseTokenMatches("LV26-42", "nope")).toBe(false);

    const url = withGa4PurchaseToken(
      "https://www.yerbatea.lv/api/checkout/maksekeskus/return?orderNumber=LV26-42&locale=lv",
      "LV26-42",
    );
    expect(new URL(url).searchParams.get("pt")).toBe(token);
  });
});

describe("GA4 content security policy", () => {
  it("allows the collect hosts the live tag was blocked from using", () => {
    for (const host of REQUIRED_COLLECT_HOSTS) {
      expect(GA4_CONNECT_SRC).toContain(host);
    }
    expect(GA4_IMG_SRC).toContain("https://*.analytics.google.com");
    expect(GA4_SCRIPT_SRC).toContain("https://www.googletagmanager.com");
  });

  it("is wired into the site policy", () => {
    const config = readFileSync(path.join(__dirname, "../next.config.ts"), "utf8");
    expect(config).toContain("GA4_CONNECT_SRC.join");
    expect(config).toContain("GA4_IMG_SRC.join");
    expect(config).toContain("GA4_SCRIPT_SRC.join");
  });
});
