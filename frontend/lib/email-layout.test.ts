import { describe, expect, it } from "vitest";
import {
  EMAIL_BRAND,
  brandedEmailLayout,
  emailLogoUrl,
  renderNewsletterWelcomeHtml,
} from "./email-layout";
import { renderOrderDetailsHtml, renderWireTransferPaymentBlockHtml } from "./email-order-blocks";

describe("artist email shell", () => {
  const siteOrigin = "https://www.yerbatea.lv";

  it("uses the Artist forest, cream and terracotta shell", () => {
    const html = brandedEmailLayout({
      siteOrigin,
      previewText: "Reset your password",
      title: "Reset your password",
      innerHtml: "<p>Hello</p>",
      primaryCta: { label: "Choose a new password", href: `${siteOrigin}/account/reset-password` },
    });
    expect(html).toContain(EMAIL_BRAND.forest);
    expect(html).toContain(EMAIL_BRAND.cream);
    expect(html).toContain(EMAIL_BRAND.terracotta);
    expect(html).toContain("yerbatea-wordmark.png");
    expect(html).toContain("YerbaTea");
    expect(html).toContain("YERBA MATE LATVIJĀ");
    expect(html).toContain("Labas lapas. Silts ūdens. Brīdis tev.");
    expect(html).toContain("SIA YerbaTea");
    expect(html).toContain("50203504501");
    expect(html).not.toContain("#0d9488");
    expect(html).not.toContain("#134e4a");
    expect(html).not.toContain("#606C38");
    expect(html).not.toContain("#FEFAE0");
    expect(html).not.toContain("#BC6C25");
    expect(html).not.toContain("linear-gradient");
    expect(html).not.toContain("Mēs mīlam Mate");
    expect(html).not.toContain("yerbatea-logo.png");
    expect(html).not.toContain("border-radius:9999px");
  });

  it("points the wordmark at /email on the shop origin", () => {
    expect(emailLogoUrl(siteOrigin)).toBe(`${siteOrigin}/email/yerbatea-wordmark.png`);
  });

  it("styles order tables and the wire-transfer block with Artist colours", () => {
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
    expect(wire).toContain(EMAIL_BRAND.terracotta);
    expect(wire).not.toContain("#0d9488");
    expect(wire).not.toContain("#BC6C25");
  });

  it("wraps the newsletter welcome email in the same shell", () => {
    const html = renderNewsletterWelcomeHtml({
      discountCode: "WELCOME10",
      siteOrigin,
    });
    expect(html).toContain(EMAIL_BRAND.terracotta);
    expect(html).toContain(EMAIL_BRAND.forest);
    expect(html).toContain("yerbatea-wordmark.png");
    expect(html).toContain("WELCOME10");
    expect(html).not.toContain("#0d9488");
    expect(html).not.toContain("#BC6C25");
  });
});
