import { EMAIL_BRAND, escapeHtml, formatMoney } from "@/lib/email-layout";
import { renderDiscountRow, renderEmailItemRows, type EmailLineItem } from "@/lib/email-order-items";
import { resolveTrackingLink } from "@/lib/tracking-links";

export type OrderItemForEmail = {
  quantity: number;
  unitPrice: { toString(): string };
  total: { toString(): string };
  isPreorder?: boolean;
  product?: {
    name: string;
    slug?: string | null;
    images?: { url: string }[];
    isPreorder?: boolean;
  } | null;
  variant?: { attributes?: unknown; sku?: string | null; name?: string | null } | null;
};

export type EmailLocale = "lv" | "en";

export type OrderEmailBlockInput = {
  orderNumber: string;
  email: string;
  total: number | string;
  currency: string;
  subtotal: { toString(): string };
  shippingCost: { toString(): string };
  tax: { toString(): string };
  shippingAddress: unknown;
  items: OrderItemForEmail[];
  siteOrigin: string;
  companyName?: string;
  dpdTrackingNumber?: string | null;
  locale?: EmailLocale | null;
  discountAmount?: { toString(): string } | number | null;
  discountCode?: string | null;
  hasAccount?: boolean;
  carrier?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
};

export function applyTemplateVariables(
  template: string,
  variables: Record<string, string>,
): string {
  let out = template;
  for (const [k, v] of Object.entries(variables)) {
    out = out.replaceAll(`{{${k}}}`, v);
  }
  return out;
}

const UNREPLACED_PLACEHOLDER = /\{\{[a-zA-Z][a-zA-Z0-9_]*\}\}/;

export function hasUnreplacedPlaceholders(html: string): boolean {
  return UNREPLACED_PLACEHOLDER.test(html);
}

export function isFullHtmlDocument(html: string): boolean {
  const trimmed = html.trim().toLowerCase();
  return trimmed.startsWith("<!doctype") || trimmed.startsWith("<html");
}

export function resolveCustomerName(
  shippingAddress: unknown,
  companyName?: string,
): string {
  if (companyName?.trim()) return companyName.trim();
  if (!shippingAddress || typeof shippingAddress !== "object" || Array.isArray(shippingAddress)) {
    return "";
  }
  const name = (shippingAddress as Record<string, unknown>).name;
  return typeof name === "string" && name.trim() ? name.trim() : "";
}

export function emailLocaleOf(value: string | null | undefined): EmailLocale {
  return value?.trim().toLowerCase() === "en" ? "en" : "lv";
}

/** Guest orders have no name. The templates greet "{{customerName}}", so empty becomes draugs/friend. */
export function customerNameForEmail(
  name: string | null | undefined,
  locale: EmailLocale,
): string {
  const trimmed = name?.replace(/\s+/g, " ").trim();
  if (trimmed) return trimmed;
  return locale === "en" ? "friend" : "draugs";
}

/** Home page brewing section is `#brewing` (not the sample `#mate-guide`). */
export function brewingGuideUrl(siteOrigin: string, locale: EmailLocale): string {
  return `${siteOrigin.replace(/\/$/, "")}/${locale}#brewing`;
}

export function variantDisplayName(
  variant: { attributes?: unknown; sku?: string | null; name?: string | null } | null | undefined,
): string | null {
  const named = variant?.name?.trim();
  if (named) return named;
  const attrs = variant?.attributes;
  if (!attrs || typeof attrs !== "object") return null;
  if (Array.isArray(attrs)) {
    const parts = attrs.map((part) => String(part).trim()).filter(Boolean);
    return parts.length ? parts.join(" · ") : null;
  }
  const parts = Object.values(attrs as Record<string, unknown>)
    .filter((value) => value != null && String(value).trim())
    .map((value) => String(value).trim());
  return parts.length ? parts.join(" · ") : null;
}

export function fulfillmentMethodLabel(input: {
  locale: EmailLocale;
  shippingAddress: unknown;
}): string {
  const lv = input.locale === "lv";
  const addr =
    input.shippingAddress && typeof input.shippingAddress === "object"
      ? (input.shippingAddress as Record<string, unknown>)
      : {};
  const id = typeof addr.shippingMethodId === "string" ? addr.shippingMethodId.toLowerCase() : "";
  const name = typeof addr.shippingMethodName === "string" ? addr.shippingMethodName.trim() : "";
  const nameLower = name.toLowerCase();
  const dpd = typeof addr.dpdPickupPointId === "string" && addr.dpdPickupPointId;
  if (dpd || id.includes("dpd") || nameLower.includes("dpd")) {
    return lv ? "DPD pakomāts" : "DPD pickup point";
  }
  const smartpostiLocker =
    typeof addr.smartpostiPickupPointId === "string" && addr.smartpostiPickupPointId;
  if (smartpostiLocker || id.includes("smartposti") || nameLower.includes("smartposti")) {
    if (id.includes("postal") || smartpostiLocker) {
      return lv ? "SmartPosti pakomāts" : "SmartPosti parcel locker";
    }
    if (id.includes("home")) {
      return lv ? "SmartPosti kurjers" : "SmartPosti home delivery";
    }
    return lv ? "SmartPosti Express Business Day" : "SmartPosti Express Business Day";
  }
  if (id.includes("pickup") || nameLower.includes("pickup") || nameLower.includes("saņem")) {
    return lv ? "Saņemšana uz vietas" : "Local pickup";
  }
  if (name) return name;
  return lv ? "Piegāde" : "Delivery";
}

export function buildDpdTrackingUrl(trackingNumber: string | null | undefined): string {
  if (!trackingNumber?.trim()) return "";
  const parcel = encodeURIComponent(trackingNumber.trim());
  const template =
    process.env.DPD_PUBLIC_TRACKING_URL ??
    "https://www.dpdbaltics.com/lv/m_Shipment_Show?parcelNumber={parcelNumber}";
  return template.replace("{parcelNumber}", parcel);
}

export function renderOrderItemsTableHtml(
  items: OrderItemForEmail[],
  currency: string,
  options?: { showUnitPrice?: boolean; locale?: EmailLocale },
): string {
  const showUnitPrice = options?.showUnitPrice ?? true;
  const preorderLabel = options?.locale === "en" ? "Pre-order" : "Priekšpasūtījums";
  const rows = items
    .map(
      (i) =>
        `<tr>
          <td style="padding:10px 8px;border-bottom:1px solid ${EMAIL_BRAND.hairline};font-size:14px;color:${EMAIL_BRAND.forest};">${escapeHtml(i.product?.name ?? "Item")}${i.isPreorder || i.product?.isPreorder ? ` <span style="display:inline-block;margin-left:6px;padding:1px 6px;background:#ba492e;color:#f6f3ea;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;">${escapeHtml(preorderLabel)}</span>` : ""}</td>
          <td style="padding:10px 8px;border-bottom:1px solid ${EMAIL_BRAND.hairline};text-align:center;font-size:14px;">${i.quantity}</td>
          ${
            showUnitPrice
              ? `<td style="padding:10px 8px;border-bottom:1px solid ${EMAIL_BRAND.hairline};text-align:right;font-size:14px;">${escapeHtml(formatMoney(Number(i.unitPrice.toString()), currency))}</td>`
              : ""
          }
          <td style="padding:10px 8px;border-bottom:1px solid ${EMAIL_BRAND.hairline};text-align:right;font-size:14px;font-weight:600;">${escapeHtml(formatMoney(Number(i.total.toString()), currency))}</td>
        </tr>`,
    )
    .join("");

  const unitHeader = showUnitPrice
    ? `<th align="right" style="padding:8px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.16em;color:${EMAIL_BRAND.olive};">Price</th>`
    : "";

  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:8px;">
    <thead>
      <tr style="border-bottom:2px solid ${EMAIL_BRAND.hairline};">
        <th align="left" style="padding:8px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.16em;color:${EMAIL_BRAND.olive};">Product</th>
        <th style="padding:8px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.16em;color:${EMAIL_BRAND.olive};">Qty</th>
        ${unitHeader}
        <th align="right" style="padding:8px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.16em;color:${EMAIL_BRAND.olive};">Total</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>`;
}

export function renderOrderSummaryHtml(options: {
  subtotal: { toString(): string };
  shippingCost: { toString(): string };
  tax: { toString(): string };
  total: number | string;
  currency: string;
}): string {
  const { currency } = options;
  const row = (label: string, value: string) =>
    `<tr>
      <td style="padding:6px 0;font-size:14px;color:${EMAIL_BRAND.olive};">${escapeHtml(label)}</td>
      <td style="padding:6px 0;text-align:right;font-size:14px;color:${EMAIL_BRAND.forest};">${escapeHtml(value)}</td>
    </tr>`;

  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:12px 0 0;">
    ${row("Subtotal", formatMoney(Number(options.subtotal.toString()), currency))}
    ${row("Shipping", formatMoney(Number(options.shippingCost.toString()), currency))}
    ${row("Tax", formatMoney(Number(options.tax.toString()), currency))}
    <tr>
      <td style="padding:10px 0 0;font-size:16px;font-weight:700;color:${EMAIL_BRAND.forest};">Total</td>
      <td style="padding:10px 0 0;text-align:right;font-size:16px;font-weight:700;color:${EMAIL_BRAND.forest};">${escapeHtml(formatMoney(Number(options.total), currency))}</td>
    </tr>
  </table>`;
}

export function renderOrderDetailsHtml(input: OrderEmailBlockInput): string {
  const itemsTable = renderOrderItemsTableHtml(input.items, input.currency, {
    locale: emailLocaleOf(input.locale),
  });
  const summary = renderOrderSummaryHtml({
    subtotal: input.subtotal,
    shippingCost: input.shippingCost,
    tax: input.tax,
    total: input.total,
    currency: input.currency,
  });
  return `${itemsTable}${summary}`;
}

export function renderShippingAddressHtml(shippingAddress: unknown): string {
  if (!shippingAddress || typeof shippingAddress !== "object" || Array.isArray(shippingAddress)) {
    return `<p style="margin:0;font-size:14px;color:${EMAIL_BRAND.olive};">—</p>`;
  }
  const addr = shippingAddress as Record<string, unknown>;
  const lines: string[] = [];
  const push = (v: unknown) => {
    if (typeof v === "string" && v.trim()) lines.push(v.trim());
  };
  push(addr.name);
  push(addr.line1 ?? addr.address1 ?? addr.street);
  push(addr.line2 ?? addr.address2);
  const cityLine = [addr.city, addr.state, addr.postalCode ?? addr.zip]
    .filter((x) => typeof x === "string" && x.trim())
    .join(", ");
  if (cityLine) lines.push(cityLine);
  push(addr.country);
  push(addr.phone);

  if (lines.length === 0) {
    return `<p style="margin:0;font-size:14px;color:${EMAIL_BRAND.olive};">—</p>`;
  }

  return `<p style="margin:0;font-size:14px;line-height:1.65;color:${EMAIL_BRAND.forest};">${lines.map((l) => escapeHtml(l)).join("<br>")}</p>`;
}

export function renderTrackingBlockHtml(options: {
  trackingNumber?: string | null;
  trackingUrl?: string;
}): string {
  const number = options.trackingNumber?.trim();
  if (!number) {
    return `<p style="margin:0;font-size:14px;color:${EMAIL_BRAND.olive};">Tracking will be available once your parcel is registered with the carrier.</p>`;
  }
  const url = options.trackingUrl?.trim();
  const link = url
    ? `<a href="${escapeHtml(url)}" style="color:${EMAIL_BRAND.copper};font-weight:600;text-decoration:none;">Track your parcel</a>`
    : "";
  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;background:${EMAIL_BRAND.cornsilk};border:1px solid ${EMAIL_BRAND.hairline};">
    <tr>
      <td style="padding:16px 18px;font-size:14px;line-height:1.65;color:${EMAIL_BRAND.forest};">
        <p style="margin:0 0 6px;font-weight:600;color:${EMAIL_BRAND.forest};">Tracking number</p>
        <p style="margin:0;font-family:ui-monospace,monospace;font-size:15px;color:${EMAIL_BRAND.forest};">${escapeHtml(number)}</p>
        ${link ? `<p style="margin:10px 0 0;">${link}</p>` : ""}
      </td>
    </tr>
  </table>`;
}

export function renderWireTransferPaymentBlockHtml(orderNumber: string, total: string, currency: string): string {
  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;background:${EMAIL_BRAND.cornsilk};border:1px solid ${EMAIL_BRAND.hairline};">
    <tr>
      <td style="padding:18px 20px;font-family:system-ui,-apple-system,sans-serif;font-size:14px;line-height:1.7;color:${EMAIL_BRAND.forest};">
        <p style="margin:0 0 8px;font-weight:600;color:${EMAIL_BRAND.forest};">Payment details</p>
        <p style="margin:0;">Bank: Swedbank</p>
        <p style="margin:4px 0 0;">IBAN: LV30HABA0551057129470</p>
        <p style="margin:4px 0 0;">Reference: <span style="font-family:ui-monospace,monospace;">${escapeHtml(orderNumber)}</span></p>
        <p style="margin:12px 0 0;font-weight:600;color:${EMAIL_BRAND.copper};">Amount: ${escapeHtml(formatMoney(Number(total), currency))}</p>
      </td>
    </tr>
  </table>`;
}

export function buildOrderEmailVariables(input: OrderEmailBlockInput): Record<string, string> {
  const locale = emailLocaleOf(input.locale);
  const trackingNumber = (input.trackingNumber ?? input.dpdTrackingNumber)?.trim() ?? "";
  const trackingUrl =
    resolveTrackingLink({
      carrier: input.carrier ?? (trackingNumber ? "dpd" : null),
      trackingNumber,
      trackingUrl: input.trackingUrl,
    }) ?? buildDpdTrackingUrl(trackingNumber || null);
  const customerName = customerNameForEmail(
    resolveCustomerName(input.shippingAddress, input.companyName),
    locale,
  );
  const origin = input.siteOrigin.replace(/\/$/, "");
  const discountAmount =
    input.discountAmount == null
      ? 0
      : typeof input.discountAmount === "number"
        ? input.discountAmount
        : Number(input.discountAmount.toString());
  const lineItems: EmailLineItem[] = input.items.map((item) => ({
    quantity: item.quantity,
    total: item.total,
    isPreorder: item.isPreorder === true || item.product?.isPreorder === true,
    product: item.product,
    variant: variantDisplayName(item.variant) ? { name: variantDisplayName(item.variant) } : null,
  }));
  const orderItems = renderEmailItemRows(lineItems, {
    currency: input.currency || "EUR",
    siteOrigin: origin,
    locale,
  });
  const orderDetails = renderOrderDetailsHtml(input);
  const orderSummary = renderOrderSummaryHtml({
    subtotal: input.subtotal,
    shippingCost: input.shippingCost,
    tax: input.tax,
    total: input.total,
    currency: input.currency,
  });
  const shippingAddress = renderShippingAddressHtml(input.shippingAddress);
  const trackingBlock = renderTrackingBlockHtml({ trackingNumber, trackingUrl });
  const paymentDetails = renderWireTransferPaymentBlockHtml(
    input.orderNumber,
    String(input.total),
    input.currency,
  );

  return {
    orderNumber: input.orderNumber,
    total: formatMoney(Number(input.total), input.currency),
    currency: input.currency,
    customerEmail: input.email,
    customerName,
    siteUrl: origin,
    orderDetails,
    orderSummary,
    shippingAddress,
    trackingNumber: trackingNumber || "—",
    trackingUrl,
    trackingBlock,
    paymentDetails,
    orderItems,
    subtotal: formatMoney(Number(input.subtotal.toString()), input.currency),
    shippingTotal: formatMoney(Number(input.shippingCost.toString()), input.currency),
    taxTotal: formatMoney(Number(input.tax.toString()), input.currency),
    discountRow: renderDiscountRow({
      amount: discountAmount,
      code: input.discountCode,
      currency: input.currency || "EUR",
      locale,
    }),
    fulfillmentMethod: fulfillmentMethodLabel({ locale, shippingAddress: input.shippingAddress }),
    orderUrl: input.hasAccount ? `${origin}/${locale}/account/orders` : `${origin}/${locale}`,
    brewingGuideUrl: brewingGuideUrl(origin, locale),
    cartUrl: `${origin}/${locale}/cart`,
    cartTotal: formatMoney(Number(input.total), input.currency),
    cartItems: orderItems,
    cartItemCount: String(input.items.reduce((sum, item) => sum + item.quantity, 0)),
    unsubscribeUrl: "",
  };
}

/** Sample merge-tag values for admin test emails. */
export function buildSampleOrderEmailVariables(siteOrigin: string, to: string): Record<string, string> {
  const sampleItems: OrderItemForEmail[] = [
    {
      quantity: 2,
      unitPrice: { toString: () => "12.99" },
      total: { toString: () => "25.98" },
      product: { name: "Organic Yerba Mate 500g" },
    },
    {
      quantity: 1,
      unitPrice: { toString: () => "8.50" },
      total: { toString: () => "8.50" },
      product: { name: "Bombilla — stainless steel" },
    },
  ];
  const input: OrderEmailBlockInput = {
    orderNumber: "INV-TEST-1234",
    email: to,
    total: 39.99,
    currency: "EUR",
    subtotal: { toString: () => "34.48" },
    shippingCost: { toString: () => "3.99" },
    tax: { toString: () => "1.52" },
    shippingAddress: {
      name: "Test Customer",
      line1: "Brīvības iela 1",
      city: "Rīga",
      postalCode: "LV-1010",
      country: "Latvia",
    },
    items: sampleItems,
    siteOrigin,
    dpdTrackingNumber: "12345678901",
  };
  return buildOrderEmailVariables(input);
}
