/**
 * Preview a customer email without the database.
 *
 *   npx tsx scripts/send-test-email.ts --template order-confirmation --locale lv --out /tmp/order.html
 *   npx tsx scripts/send-test-email.ts --template order-shipped --locale en
 *   npx tsx scripts/send-test-email.ts --template cart-reminder --locale lv --out /tmp/cart.html
 */
import "dotenv/config";
import { writeFileSync } from "node:fs";
import { buildOrderEmailVariables } from "../lib/email-order-blocks";
import { renderFileCustomerEmail } from "../lib/email-file-templates";

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

const templates = ["order-confirmation", "order-shipped", "cart-reminder"] as const;
type TemplateId = (typeof templates)[number];

function isTemplate(value: string): value is TemplateId {
  return (templates as readonly string[]).includes(value);
}

const template = arg("template") ?? "order-confirmation";
if (!isTemplate(template)) {
  console.error(`Unknown template. Use ${templates.join(", ")}.`);
  process.exit(1);
}
const locale = arg("locale") === "en" ? "en" : "lv";
const variables = buildOrderEmailVariables({
  orderNumber: "ORD-1042",
  email: "anna@example.com",
  total: 28.79,
  currency: "EUR",
  subtotal: { toString: () => "26.40" },
  shippingCost: { toString: () => "4.99" },
  tax: { toString: () => "0" },
  discountAmount: 2,
  discountCode: "MATE",
  shippingAddress: {
    name: "Anna",
    dpdPickupPointId: "LV123",
    shippingMethodId: "dpd-parcel-machine",
  },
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
    },
  ],
  siteOrigin: "https://yerbatea.lv",
  locale,
  hasAccount: true,
  carrier: "dpd",
  trackingNumber: "05851234567890",
  dpdTrackingNumber: "05851234567890",
});
variables.unsubscribeUrl = "https://yerbatea.lv/api/email/unsubscribe?token=sample";
variables.cartUrl = `https://yerbatea.lv/${locale}/cart`;

const rendered = renderFileCustomerEmail(template, locale, variables);
if (rendered.unreplaced.length > 0) {
  console.error(`Unreplaced placeholders: ${rendered.unreplaced.join(", ")}`);
  process.exit(1);
}
const out = arg("out");
if (out) {
  writeFileSync(out, rendered.html);
  console.error(`Wrote ${out}`);
}
console.error(`Subject: ${rendered.subject}`);
if (!out) process.stdout.write(rendered.html);
