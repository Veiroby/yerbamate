import { describe, expect, it } from "vitest";
import {
  EMAIL_BRAND,
  brandedEmailLayout,
  emailLogoUrl,
  renderNewsletterWelcomeHtml,
} from "./email-layout";
import { renderOrderDetailsHtml, renderWireTransferPaymentBlockHtml } from "./email-order-blocks";

describe("branded shop emails", () => {
  const siteOrigin = "https://www.yerbatea.lv";

  it("uses the storefront forest / copper / cornsilk lockup", () => {
    const html = brandedEmailLayout({
      siteOrigin,
      previewText: "Thanks for your order",
      title: "Thanks for your order",
      innerHtml: "<p>Hello</p>",
    });
    expect(html).toContain(EMAIL_BRAND.cornsilk);
    expect(html).toContain(EMAIL_BRAND.forest);
    expect(html).toContain(EMAIL_BRAND.copper);
    expect(html).toContain("yerbatea-logo.png");
    expect(html).toContain("yerbatea");
    expect(html).toContain("Mēs mīlam Mate");
    expect(html).not.toContain("#0d9488");
    expect(html).not.toContain("linear-gradient");
    expect(html).not.toContain("Premium yerba mate");
  });

  it("points the logo at the shop origin", () => {
    expect(emailLogoUrl(siteOrigin)).toBe(`${siteOrigin}/images/yerbatea-logo.png`);
  });

  it("styles order tables with forest and copper, not teal", () => {
    const details = renderOrderDetailsHtml({
      orderNumber: "LV26-TEST",
      email: "veipsroberts@gmail.com",
      total: "1.45",
      currency: "EUR",
      items: [
        {
          quantity: 1,
          unitPrice: { toString: () => "1.45" },
          total: { toString: () => "1.45" },
          product: { name: "Cleaning brush" },
        },
      ],
      siteOrigin,
      subtotal: { toString: () => "1.45" },
      shippingCost: { toString: () => "0" },
      tax: { toString: () => "0" },
      shippingAddress: { name: "TEST ORDER — do not ship" },
    });
    expect(details).toContain(EMAIL_BRAND.forest);
    expect(details).not.toContain("#134e4a");
    expect(details).not.toContain("#0d9488");

    const wire = renderWireTransferPaymentBlockHtml("LV26-TEST", "1.45", "EUR");
    expect(wire).toContain(EMAIL_BRAND.copper);
    expect(wire).not.toContain("#0d9488");
  });

  it("styles the newsletter welcome email the same way", () => {
    const html = renderNewsletterWelcomeHtml({
      discountCode: "WELCOME10",
      siteOrigin,
    });
    expect(html).toContain(EMAIL_BRAND.copper);
    expect(html).toContain("WELCOME10");
    expect(html).not.toContain("#0d9488");
  });
});
