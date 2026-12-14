import { Resend } from "resend";
import { prisma } from "@/lib/db";
import {
  buildInvoiceFilename,
  generateInvoicePdf,
  type InvoiceOrderData,
} from "@/lib/invoice";
import {
  brandedEmailLayout,
  EMAIL_BRAND,
  escapeHtml,
  formatMoney,
} from "@/lib/email-layout";
import {
  applyTemplateVariables,
  buildOrderEmailVariables,
  emailLocaleOf,
  hasUnreplacedPlaceholders,
  isFullHtmlDocument,
  renderOrderDetailsHtml,
  renderWireTransferPaymentBlockHtml,
  resolveCustomerName,
  type OrderItemForEmail,
} from "@/lib/email-order-blocks";
import { renderFileCustomerEmail, shouldAppendOrderDetails } from "@/lib/email-file-templates";
import type { EmailTemplateKey } from "@/lib/email-template-registry";

const resend =
  process.env.RESEND_API_KEY && process.env.RESEND_FROM
    ? new Resend(process.env.RESEND_API_KEY)
    : null;

const FROM = process.env.RESEND_FROM ?? "onboarding@resend.dev";
const SITE_NAME = process.env.SITE_NAME ?? "Yerba Mate";

export { applyTemplateVariables, buildSampleOrderEmailVariables } from "@/lib/email-order-blocks";

async function resolveTemplateOverride(options: {
  key: EmailTemplateKey;
  fallbackSubject: string;
  fallbackHtml: string;
  variables?: Record<string, string>;
  wrapOptions?: {
    siteOrigin: string;
    previewText: string;
    title: string;
    primaryCta?: { label: string; href: string };
  };
  /** When true, append orderDetails if custom template omits {{orderDetails}} */
  appendOrderDetailsIfMissing?: boolean;
}) {
  const vars = options.variables ?? {};

  const template = await prisma.emailTemplate.findUnique({
    where: { key: options.key },
    select: { subject: true, html: true },
  });

  if (!template?.html?.trim()) {
    return {
      subject: applyTemplateVariables(options.fallbackSubject, vars),
      html: applyTemplateVariables(options.fallbackHtml, vars),
    };
  }

  const rawTemplate = template.html;

  let bodyHtml = applyTemplateVariables(rawTemplate, vars);

  if (shouldAppendOrderDetails(rawTemplate, options.appendOrderDetailsIfMissing) && vars.orderDetails) {
    bodyHtml = `${bodyHtml}${vars.orderDetails}`;
  }

  const resolvedSubject = applyTemplateVariables(
    template.subject || options.fallbackSubject,
    vars,
  );

  if (hasUnreplacedPlaceholders(bodyHtml) || hasUnreplacedPlaceholders(resolvedSubject)) {
    console.warn(
      `[email] Template "${options.key}" has unreplaced placeholders; using built-in fallback`,
    );
    return {
      subject: resolvedSubject,
      html: applyTemplateVariables(options.fallbackHtml, vars),
    };
  }

  let html = bodyHtml;
  if (!isFullHtmlDocument(html) && options.wrapOptions) {
    html = brandedEmailLayout({
      siteOrigin: options.wrapOptions.siteOrigin,
      previewText: options.wrapOptions.previewText,
      title: options.wrapOptions.title,
      innerHtml: html,
      primaryCta: options.wrapOptions.primaryCta,
      showSubscriptionFooter: false,
    });
  }

  return {
    subject: resolvedSubject,
    html,
  };
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM);
}

type EmailAttachment = {
  filename: string;
  content: string;
  contentType?: string;
};

export async function sendEmail(options: {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
  headers?: Record<string, string>;
}): Promise<{ ok: boolean; error?: string }> {
  if (!resend) {
    console.warn("[email] Resend not configured (RESEND_API_KEY / RESEND_FROM)");
    return { ok: false, error: "Email not configured" };
  }
  const to = Array.isArray(options.to) ? options.to : [options.to];
  try {
    const { error } = await resend.emails.send({
      from: FROM,
      to,
      subject: options.subject,
      html: options.html,
      replyTo: options.replyTo,
      attachments: options.attachments,
      headers: options.headers,
    });
    if (error) {
      console.error("[email] send failed", error);
      return { ok: false, error: String(error) };
    }
    return { ok: true };
  } catch (err) {
    console.error("[email] send threw", err);
    return { ok: false, error: err instanceof Error ? err.message : "Send failed" };
  }
}

/** Add contact to Resend (for Broadcasts). Optional RESEND_SEGMENT_ID to add to a segment. */
export async function addContactToResend(options: {
  email: string;
  firstName?: string;
  lastName?: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!resend) return { ok: false, error: "Email not configured" };
  try {
    const { error: createErr } = await resend.contacts.create({
      email: options.email,
      firstName: options.firstName,
      lastName: options.lastName,
    });
    if (createErr) {
      console.error("[email] addContact failed", createErr);
      return { ok: false, error: String(createErr) };
    }
    const segmentId = process.env.RESEND_SEGMENT_ID;
    if (segmentId) {
      const { error: segmentErr } = await resend.contacts.segments.add({
        email: options.email,
        segmentId,
      });
      if (segmentErr) {
        console.error("[email] addContactToSegment failed", segmentErr);
        return { ok: false, error: String(segmentErr) };
      }
    }
    return { ok: true };
  } catch (err) {
    console.error("[email] addContact threw", err);
    return { ok: false, error: err instanceof Error ? err.message : "Add contact failed" };
  }
}

type BusinessFields = {
  customerType?: "INDIVIDUAL" | "BUSINESS";
  companyName?: string;
  companyAddress?: string;
  vatNumber?: string;
  phone?: string;
};

export async function sendOrderConfirmationEmail(options: {
  orderId: string;
  orderNumber: string;
  email: string;
  total: number | string;
  currency: string;
  createdAt: Date;
  subtotal: { toString(): string };
  shippingCost: { toString(): string };
  tax: { toString(): string };
  shippingAddress: unknown;
  items: OrderItemForEmail[];
  siteOriginOverride?: string;
  locale?: string | null;
  discountAmount?: { toString(): string } | number | null;
  discountCode?: string | null;
  hasAccount?: boolean;
} & BusinessFields): Promise<{ ok: boolean; error?: string }> {
  if (!isEmailConfigured()) {
    return { ok: false, error: "Email not configured" };
  }

  const siteOrigin =
    options.siteOriginOverride ??
    process.env.NEXT_PUBLIC_APP_ORIGIN ??
    "http://localhost:3000";

  const locale = emailLocaleOf(options.locale);
  const orderVars = buildOrderEmailVariables({
    orderNumber: options.orderNumber,
    email: options.email,
    total: options.total,
    currency: options.currency,
    subtotal: options.subtotal,
    shippingCost: options.shippingCost,
    tax: options.tax,
    shippingAddress: options.shippingAddress,
    items: options.items,
    siteOrigin,
    companyName: options.companyName,
    locale,
    discountAmount: options.discountAmount,
    discountCode: options.discountCode,
    hasAccount: options.hasAccount,
  });
  const file = renderFileCustomerEmail("order-confirmation", locale, orderVars);
  if (file.unreplaced.length > 0) {
    console.error("[email] order confirmation unreplaced", file.unreplaced);
    return { ok: false, error: `Unreplaced placeholders: ${file.unreplaced.join(", ")}` };
  }

  const invoice = await getOrCreateStoredInvoice({
    orderId: options.orderId,
    orderNumber: options.orderNumber,
    email: options.email,
    currency: options.currency,
    createdAt: options.createdAt,
    subtotal: options.subtotal,
    shippingCost: options.shippingCost,
    tax: options.tax,
    total: { toString: () => String(options.total) },
    shippingAddress: options.shippingAddress,
    items: options.items,
    customerType: options.customerType,
    companyName: options.companyName,
    companyAddress: options.companyAddress,
    vatNumber: options.vatNumber,
    phone: options.phone,
  });

  const NOTIFY_EMAIL = "yerbatealatvia@gmail.com";

  return sendEmail({
    to: Array.from(new Set([options.email, NOTIFY_EMAIL])),
    subject: file.subject,
    html: file.html,
    attachments: [
      {
        filename: buildInvoiceFilename(invoice.invoiceNumber),
        content: invoice.pdfBase64,
        contentType: "application/pdf",
      },
    ],
  });
}

export async function sendWireTransferInvoiceEmail(options: {
  orderId: string;
  orderNumber: string;
  email: string;
  total: number | string;
  currency: string;
  createdAt: Date;
  subtotal: { toString(): string };
  shippingCost: { toString(): string };
  tax: { toString(): string };
  shippingAddress: unknown;
  items: OrderItemForEmail[];
  siteOriginOverride?: string;
} & BusinessFields): Promise<{ ok: boolean; error?: string }> {
  if (!isEmailConfigured()) {
    return { ok: false, error: "Email not configured" };
  }

  const siteOrigin =
    options.siteOriginOverride ??
    process.env.NEXT_PUBLIC_APP_ORIGIN ??
    "http://localhost:3000";

  const orderVars = buildOrderEmailVariables({
    orderNumber: options.orderNumber,
    email: options.email,
    total: options.total,
    currency: options.currency,
    subtotal: options.subtotal,
    shippingCost: options.shippingCost,
    tax: options.tax,
    shippingAddress: options.shippingAddress,
    items: options.items,
    siteOrigin,
    companyName: options.companyName,
  });

  const html = renderWireTransferInvoiceHtml({
    orderNumber: options.orderNumber,
    total: String(options.total),
    currency: options.currency,
    siteOrigin,
    items: options.items,
    subtotal: options.subtotal,
    shippingCost: options.shippingCost,
    tax: options.tax,
    shippingAddress: options.shippingAddress,
    email: options.email,
    companyName: options.companyName,
  });
  const resolved = await resolveTemplateOverride({
    key: "wire_transfer_invoice",
    fallbackSubject: `Invoice for Order ${options.orderNumber} - Payment Required`,
    fallbackHtml: html,
    variables: orderVars,
    appendOrderDetailsIfMissing: true,
    wrapOptions: {
      siteOrigin,
      previewText: `Invoice ${options.orderNumber} — payment required`,
      title: `Invoice for order ${options.orderNumber}`,
    },
  });

  const invoice = await getOrCreateStoredInvoice({
    orderId: options.orderId,
    orderNumber: options.orderNumber,
    email: options.email,
    currency: options.currency,
    createdAt: options.createdAt,
    subtotal: options.subtotal,
    shippingCost: options.shippingCost,
    tax: options.tax,
    total: { toString: () => String(options.total) },
    shippingAddress: options.shippingAddress,
    items: options.items,
    customerType: options.customerType,
    companyName: options.companyName,
    companyAddress: options.companyAddress,
    vatNumber: options.vatNumber,
    phone: options.phone,
  });

  return sendEmail({
    to: options.email,
    subject: resolved.subject,
    html: resolved.html,
    attachments: [
      {
        filename: buildInvoiceFilename(invoice.invoiceNumber),
        content: invoice.pdfBase64,
        contentType: "application/pdf",
      },
    ],
  });
}

export async function sendOrderShippedEmail(options: {
  orderId: string;
  orderNumber: string;
  email: string;
  total: number | string;
  currency: string;
  subtotal: { toString(): string };
  shippingCost: { toString(): string };
  tax: { toString(): string };
  shippingAddress: unknown;
  items: OrderItemForEmail[];
  dpdTrackingNumber?: string | null;
  siteOriginOverride?: string;
  companyName?: string;
  locale?: string | null;
  hasAccount?: boolean;
  carrier?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  if (!isEmailConfigured()) {
    return { ok: false, error: "Email not configured" };
  }

  const siteOrigin =
    options.siteOriginOverride ??
    process.env.NEXT_PUBLIC_APP_ORIGIN ??
    "http://localhost:3000";

  const locale = emailLocaleOf(options.locale);
  const trackingNumber = options.trackingNumber?.trim() || options.dpdTrackingNumber?.trim() || "";
  if (!trackingNumber) {
    return { ok: false, error: "Tracking number is required" };
  }
  const orderVars = buildOrderEmailVariables({
    orderNumber: options.orderNumber,
    email: options.email,
    total: options.total,
    currency: options.currency,
    subtotal: options.subtotal,
    shippingCost: options.shippingCost,
    tax: options.tax,
    shippingAddress: options.shippingAddress,
    items: options.items,
    siteOrigin,
    companyName: options.companyName,
    dpdTrackingNumber: options.dpdTrackingNumber,
    locale,
    hasAccount: options.hasAccount,
    carrier: options.carrier ?? "dpd",
    trackingNumber,
    trackingUrl: options.trackingUrl,
  });
  if (!orderVars.trackingUrl) {
    return { ok: false, error: "Tracking link is required" };
  }
  const file = renderFileCustomerEmail("order-shipped", locale, orderVars);
  if (file.unreplaced.length > 0) {
    console.error("[email] order shipped unreplaced", file.unreplaced);
    return { ok: false, error: `Unreplaced placeholders: ${file.unreplaced.join(", ")}` };
  }

  return sendEmail({
    to: options.email,
    subject: file.subject,
    html: file.html,
  });
}

async function getOrCreateStoredInvoice(
  order: Omit<InvoiceOrderData, "invoiceNumber"> & { orderId: string },
): Promise<{ invoiceNumber: string; pdfBase64: string }> {
  const existing = await prisma.invoice.findUnique({
    where: { orderId: order.orderId },
    select: { invoiceNumber: true, pdfBase64: true },
  });
  if (existing) return existing;

  // `Order.orderNumber` is the source of truth for invoice numbering.
  // Allocation happens only in checkout create endpoints for new orders.
  const invoiceNumber = order.orderNumber;
  const invoicePdf = await generateInvoicePdf({
    ...order,
    invoiceNumber,
  });
  const pdfBase64 = Buffer.from(invoicePdf).toString("base64");

  try {
    const created = await prisma.invoice.create({
      data: {
        orderId: order.orderId,
        invoiceNumber,
        customerEmail: order.email,
        customerName: resolveCustomerNameForInvoice(order.shippingAddress, order.companyName),
        phone: order.phone ?? null,
        pdfBase64,
      },
      select: { invoiceNumber: true, pdfBase64: true },
    });
    return created;
  } catch {
    const raceExisting = await prisma.invoice.findUnique({
      where: { orderId: order.orderId },
      select: { invoiceNumber: true, pdfBase64: true },
    });
    if (raceExisting) return raceExisting;
    throw new Error("Failed to create invoice record");
  }
}

function resolveCustomerNameForInvoice(
  shippingAddress: unknown,
  companyName?: string,
): string | null {
  const name = resolveCustomerName(shippingAddress, companyName);
  return name || null;
}

function renderWireTransferInvoiceHtml(options: {
  orderNumber: string;
  total: string;
  currency: string;
  siteOrigin: string;
  items: OrderItemForEmail[];
  subtotal: { toString(): string };
  shippingCost: { toString(): string };
  tax: { toString(): string };
  shippingAddress: unknown;
  email: string;
  companyName?: string;
}): string {
  const { orderNumber, total, currency, siteOrigin } = options;
  const orderDetails = renderOrderDetailsHtml({
    orderNumber,
    email: options.email,
    total,
    currency,
    subtotal: options.subtotal,
    shippingCost: options.shippingCost,
    tax: options.tax,
    shippingAddress: options.shippingAddress,
    items: options.items,
    siteOrigin,
    companyName: options.companyName,
  });
  const inner = `
  <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:${EMAIL_BRAND.forest};">
    Please find your invoice attached. We ship after payment is received.
  </p>
  ${renderWireTransferPaymentBlockHtml(orderNumber, total, currency)}
  ${orderDetails}`;

  return brandedEmailLayout({
    siteOrigin,
    previewText: `Invoice ${orderNumber} — payment required`,
    title: `Invoice for order ${orderNumber}`,
    innerHtml: inner,
    showSubscriptionFooter: false,
  });
}

export function renderOrderConfirmationHtml(options: {
  orderNumber: string;
  email: string;
  total: string;
  currency: string;
  items: OrderItemForEmail[];
  siteOrigin: string;
  subtotal: { toString(): string };
  shippingCost: { toString(): string };
  tax: { toString(): string };
  shippingAddress: unknown;
  companyName?: string;
}): string {
  const { orderNumber, total, currency, siteOrigin } = options;
  const orderDetails = renderOrderDetailsHtml({
    orderNumber,
    email: options.email,
    total,
    currency,
    subtotal: options.subtotal,
    shippingCost: options.shippingCost,
    tax: options.tax,
    shippingAddress: options.shippingAddress,
    items: options.items,
    siteOrigin,
    companyName: options.companyName,
  });

  const inner = `
  <p style="margin:0 0 8px;font-size:14px;color:${EMAIL_BRAND.olive};">
    Order <strong style="color:${EMAIL_BRAND.forest};font-family:ui-monospace,monospace;">${escapeHtml(orderNumber)}</strong>
  </p>
  <p style="margin:0 0 20px;font-size:15px;line-height:1.65;color:${EMAIL_BRAND.forest};">
    We have received your payment. Your invoice is attached to this message.
  </p>
  ${orderDetails}`;

  return brandedEmailLayout({
    siteOrigin,
    previewText: `Order ${orderNumber} confirmed — thank you`,
    title: "Thanks for your order",
    innerHtml: inner,
    primaryCta: { label: "View store", href: siteOrigin },
    showSubscriptionFooter: false,
  });
}

export function renderOrderShippedHtml(options: {
  orderNumber: string;
  currency: string;
  items: OrderItemForEmail[];
  siteOrigin: string;
  subtotal: { toString(): string };
  shippingCost: { toString(): string };
  tax: { toString(): string };
  total: number | string;
  shippingAddress: unknown;
  companyName?: string;
  dpdTrackingNumber?: string | null;
}): string {
  const { orderNumber, siteOrigin } = options;
  const orderVars = buildOrderEmailVariables({
    orderNumber,
    email: "",
    total: options.total,
    currency: options.currency,
    subtotal: options.subtotal,
    shippingCost: options.shippingCost,
    tax: options.tax,
    shippingAddress: options.shippingAddress,
    items: options.items,
    siteOrigin,
    companyName: options.companyName,
    dpdTrackingNumber: options.dpdTrackingNumber,
  });

  const inner = `
  <p style="margin:0 0 8px;font-size:14px;color:${EMAIL_BRAND.olive};">
    Order <strong style="color:${EMAIL_BRAND.forest};font-family:ui-monospace,monospace;">${escapeHtml(orderNumber)}</strong>
  </p>
  <p style="margin:0 0 20px;font-size:15px;line-height:1.65;color:${EMAIL_BRAND.forest};">
    Good news — your order is on its way.
  </p>
  ${orderVars.trackingBlock}
  ${orderVars.orderDetails}`;

  return brandedEmailLayout({
    siteOrigin,
    previewText: `Order ${orderNumber} is on its way`,
    title: "Your order has shipped",
    innerHtml: inner,
    primaryCta: orderVars.trackingUrl
      ? { label: "Track your parcel", href: orderVars.trackingUrl }
      : { label: "Visit the shop", href: siteOrigin },
    showSubscriptionFooter: false,
  });
}

export function renderAbandonedCartHtml(options: {
  items: { productName: string; quantity: number; lineTotal: string }[];
  cartTotal: string;
  currency: string;
  cartUrl: string;
  siteOrigin: string;
}): string {
  const { items, cartTotal, cartUrl, siteOrigin } = options;
  const rows = items
    .map(
      (i) =>
        `<tr>
          <td style="padding:10px 8px;border-bottom:1px solid #f5f5f4;font-size:14px;">${escapeHtml(i.productName)}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #f5f5f4;text-align:center;">${i.quantity}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #f5f5f4;text-align:right;font-size:14px;">${escapeHtml(i.lineTotal)}</td>
        </tr>`,
    )
    .join("");

  const inner = `
  <p style="margin:0 0 20px;font-size:15px;line-height:1.65;color:${EMAIL_BRAND.forest};">
    Your cart still has items waiting. Complete your order whenever you are ready.
  </p>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:12px;">
    <thead>
      <tr style="border-bottom:2px solid #e7e5e4;">
        <th align="left" style="padding:8px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:${EMAIL_BRAND.olive};">Product</th>
        <th style="padding:8px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:${EMAIL_BRAND.olive};">Qty</th>
        <th align="right" style="padding:8px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:${EMAIL_BRAND.olive};">Total</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <p style="margin:0 0 8px;font-size:15px;font-weight:600;color:${EMAIL_BRAND.forest};">Cart total: ${escapeHtml(cartTotal)}</p>`;

  return brandedEmailLayout({
    siteOrigin,
    previewText: "Your cart is waiting — complete your order",
    title: "You left something behind",
    innerHtml: inner,
    primaryCta: { label: "Complete your order", href: cartUrl },
    showSubscriptionFooter: false,
  });
}

export async function sendAbandonedCartTemplateEmail(options: {
  to: string;
  items: OrderItemForEmail[];
  cartTotal: string;
  currency: string;
  cartUrl: string;
  siteOrigin: string;
  customerName?: string | null;
  locale?: string | null;
  unsubscribeUrl: string;
}): Promise<{ ok: boolean; error?: string }> {
  const locale = emailLocaleOf(options.locale);
  const orderVars = buildOrderEmailVariables({
    orderNumber: "",
    email: options.to,
    total: options.cartTotal.replace(/[^0-9.]/g, "") || "0",
    currency: options.currency,
    subtotal: { toString: () => "0" },
    shippingCost: { toString: () => "0" },
    tax: { toString: () => "0" },
    shippingAddress: { name: options.customerName ?? "" },
    items: options.items,
    siteOrigin: options.siteOrigin,
    locale,
  });
  const variables = {
    ...orderVars,
    customerName: orderVars.customerName,
    cartTotal: options.cartTotal,
    cartUrl: options.cartUrl,
    cartItems: orderVars.orderItems,
    cartItemCount: orderVars.cartItemCount,
    unsubscribeUrl: options.unsubscribeUrl,
    siteUrl: options.siteOrigin.replace(/\/$/, ""),
  };
  const file = renderFileCustomerEmail("cart-reminder", locale, variables);
  if (file.unreplaced.length > 0) {
    console.error("[email] cart reminder unreplaced", file.unreplaced);
    return { ok: false, error: `Unreplaced placeholders: ${file.unreplaced.join(", ")}` };
  }
  return sendEmail({
    to: options.to,
    subject: file.subject,
    html: file.html,
    headers: { "List-Unsubscribe": `<${options.unsubscribeUrl}>` },
  });
}

export async function sendPasswordResetEmail(options: {
  email: string;
  resetUrl: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!isEmailConfigured()) {
    return { ok: false, error: "Email not configured" };
  }

  const siteOrigin =
    process.env.NEXT_PUBLIC_APP_ORIGIN ?? "http://localhost:3000";

  const inner = `
  <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:${EMAIL_BRAND.forest};">
    We received a request to reset your password. Use the button below to choose a new one.
  </p>
  <p style="margin:0 0 16px;font-size:13px;line-height:1.6;color:${EMAIL_BRAND.olive};">
    This link expires in one hour. If you did not request a reset, you can ignore this email.
  </p>`;

  const fallbackHtml = brandedEmailLayout({
    siteOrigin,
    previewText: "Reset your YerbaTea password",
    title: "Reset your password",
    innerHtml: inner,
    primaryCta: { label: "Choose a new password", href: options.resetUrl },
    showSubscriptionFooter: false,
  });

  const resolved = await resolveTemplateOverride({
    key: "password_reset",
    fallbackSubject: `Reset your ${SITE_NAME} password`,
    fallbackHtml,
    variables: {
      resetUrl: options.resetUrl,
      customerEmail: options.email,
      siteUrl: siteOrigin,
    },
  });

  return sendEmail({
    to: options.email,
    subject: resolved.subject,
    html: resolved.html,
  });
}

/** Options for the "leave a review" email sent 4 days after order */
export async function sendReviewRequestEmail(options: {
  email: string;
  customerName?: string | null;
  productLinks: { name: string; url: string }[];
  siteOrigin?: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!isEmailConfigured()) {
    return { ok: false, error: "Email not configured" };
  }
  if (options.productLinks.length === 0) {
    return { ok: false, error: "No products to review" };
  }

  const siteOrigin =
    options.siteOrigin ??
    process.env.NEXT_PUBLIC_APP_ORIGIN ??
    "http://localhost:3000";

  const fallbackHtml = renderReviewRequestHtml({
    customerName: options.customerName,
    productLinks: options.productLinks.map((p) => ({
      name: p.name,
      url: p.url.startsWith("http") ? p.url : `${siteOrigin}${p.url.startsWith("/") ? "" : "/"}${p.url}`,
    })),
    siteOrigin,
  });

  const resolved = await resolveTemplateOverride({
    key: "review_request",
    fallbackSubject: `How was your order? Leave a review (1–5 stars)`,
    fallbackHtml,
    variables: {
      customerName: options.customerName ?? "",
      siteUrl: siteOrigin,
    },
  });

  return sendEmail({
    to: options.email,
    subject: resolved.subject,
    html: resolved.html,
  });
}

export async function sendUnpaidOrderReminderEmail(options: {
  orderNumber: string;
  email: string;
  total: number | string;
  currency: string;
  paymentMethod: "STRIPE" | "WIRE_TRANSFER" | "MAKSEKESKUS";
  siteOriginOverride?: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!isEmailConfigured()) {
    return { ok: false, error: "Email not configured" };
  }
  const siteOrigin =
    options.siteOriginOverride ??
    process.env.NEXT_PUBLIC_APP_ORIGIN ??
    "http://localhost:3000";

  const paymentHint =
    options.paymentMethod === "WIRE_TRANSFER"
      ? "Please complete the bank transfer using your invoice details."
      : options.paymentMethod === "MAKSEKESKUS"
        ? "Your payment has not been completed yet. You can return to checkout and finish payment."
        : "Your Stripe payment is still pending. You can return to checkout and complete payment.";

  const fallbackHtml = brandedEmailLayout({
    siteOrigin,
    previewText: `Payment reminder for order ${options.orderNumber}`,
    title: "Complete your order payment",
    innerHtml: `
      <p style="margin:0 0 10px;font-size:14px;color:${EMAIL_BRAND.olive};">
        Order <strong style="color:${EMAIL_BRAND.forest};font-family:ui-monospace,monospace;">${escapeHtml(options.orderNumber)}</strong>
      </p>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:${EMAIL_BRAND.forest};">
        We noticed this order is still unpaid.
      </p>
      <p style="margin:0 0 16px;font-size:15px;font-weight:600;color:${EMAIL_BRAND.forest};">
        Total due: ${escapeHtml(formatMoney(Number(options.total), options.currency))}
      </p>
      <p style="margin:0;font-size:14px;line-height:1.65;color:${EMAIL_BRAND.forest};">
        ${escapeHtml(paymentHint)}
      </p>
    `,
    primaryCta: { label: "Return to store", href: siteOrigin },
    showSubscriptionFooter: false,
  });

  const resolved = await resolveTemplateOverride({
    key: "unpaid_order_reminder",
    fallbackSubject: `Payment reminder for order ${options.orderNumber}`,
    fallbackHtml,
    variables: {
      orderNumber: options.orderNumber,
      total: formatMoney(Number(options.total), options.currency),
      currency: options.currency,
      customerEmail: options.email,
      siteUrl: siteOrigin,
    },
  });

  return sendEmail({
    to: options.email,
    subject: resolved.subject,
    html: resolved.html,
  });
}

function renderReviewRequestHtml(options: {
  customerName?: string | null;
  productLinks: { name: string; url: string }[];
  siteOrigin: string;
}): string {
  const greeting = options.customerName
    ? `Hi ${escapeHtml(options.customerName)},`
    : "Hi,";
  const productList = options.productLinks
    .map(
      (p) =>
        `<li style="margin:8px 0;line-height:1.5;">
          <a href="${escapeHtml(p.url)}" style="color:${EMAIL_BRAND.copper};font-weight:600;text-decoration:none;">${escapeHtml(p.name)}</a>
          <span style="color:${EMAIL_BRAND.olive};"> — tap to leave a review (1–5 stars)</span>
        </li>`,
    )
    .join("");

  const inner = `
  <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:${EMAIL_BRAND.forest};">${greeting}</p>
  <p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:${EMAIL_BRAND.forest};">
    You ordered from us a few days ago. We would love a quick star rating and a few words on the products below.
  </p>
  <ul style="margin:0 0 22px;padding-left:18px;color:${EMAIL_BRAND.forest};">
    ${productList}
  </ul>
  <p style="margin:0;font-size:15px;line-height:1.65;color:${EMAIL_BRAND.forest};">Thank you for supporting YerbaTea.</p>`;

  return brandedEmailLayout({
    siteOrigin: options.siteOrigin,
    previewText: "How was your order? Leave a quick review",
    title: "How was your order?",
    innerHtml: inner,
    primaryCta: { label: "Back to the shop", href: options.siteOrigin },
    showSubscriptionFooter: false,
  });
}

export { SITE_NAME, FROM, escapeHtml, formatMoney };
