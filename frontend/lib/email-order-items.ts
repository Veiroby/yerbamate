/**
 * Reference renderer for the {{orderItems}} / {{cartItems}} placeholder values used by the
 * YerbaTea Figma email templates. Drop into frontend/lib/ (e.g. frontend/lib/email-order-items.ts).
 * Pure string output, inline CSS, table based - same conventions as lib/email-order-blocks.ts.
 *
 * It only uses erasable TypeScript syntax, so it also runs directly with Node 24 (used by tools/preview.mjs).
 */

export type EmailLineItem = {
  quantity: number;
  /** Line total, e.g. "8.80" (Decimal.toString() works) */
  total: { toString(): string };
  isPreorder?: boolean;
  product?: { name: string; slug?: string | null; images?: { url: string }[] } | null;
  variant?: { name?: string | null } | null;
};

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Same behaviour as formatMoney() in lib/email-layout.ts (en-US => "€8.80"). */
export function money(value: number, currency: string): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "EUR" }).format(value);
}

export function absoluteUrl(url: string | null | undefined, siteOrigin: string): string | null {
  if (!url?.trim()) return null;
  const u = url.trim();
  if (/^https?:\/\//.test(u)) return u;
  return siteOrigin.replace(/\/$/, "") + (u.startsWith("/") ? u : "/" + u);
}

const MUTED = "#667065";
const GREEN = "#233d32";
const FONT_SERIF = "'Cormorant Garamond',Georgia,'Times New Roman',serif";
const FONT_SANS = "Inter,Arial,Helvetica,sans-serif";

/**
 * One row per product: 82x88 thumbnail, product name (Cormorant), "Daudzums: n" line and line total.
 * Returns a complete <table> (rows separated by a 1px sage line) so it can be injected at {{orderItems}}.
 */
export function renderEmailItemRows(
  items: EmailLineItem[],
  opts: { currency: string; siteOrigin: string; locale?: "lv" | "en" },
): string {
  const lv = (opts.locale ?? "lv") === "lv";
  const qtyLabel = lv ? "Daudzums" : "Qty";
  const preorderLabel = lv ? "Priekšpasūtījums" : "Pre-order";
  const rows = items
    .map((i, idx) => {
      const name = i.product?.name ?? (lv ? "Prece" : "Item");
      const img = absoluteUrl(i.product?.images?.[0]?.url, opts.siteOrigin);
      const href = i.product?.slug
        ? opts.siteOrigin.replace(/\/$/, "") + (lv ? "/lv" : "/en") + "/products/" + encodeURIComponent(i.product.slug)
        : null;
      const variant = i.variant?.name?.trim() ? " · " + escapeHtml(i.variant.name.trim()) : "";
      const thumb = img
        ? '<img src="' + escapeHtml(img) + '" width="70" height="76" alt="' + escapeHtml(name) + '" style="display:block;width:70px;height:76px;object-fit:contain;border:0;outline:none;">'
        : '<div style="width:70px;height:76px;font-size:1px;line-height:1px;">&nbsp;</div>';
      const thumbLinked = href ? '<a href="' + escapeHtml(href) + '" style="text-decoration:none;">' + thumb + "</a>" : thumb;
      const nameHtml = href
        ? '<a class="dm-heading" href="' + escapeHtml(href) + '" style="color:' + GREEN + ';text-decoration:none;">' + escapeHtml(name) + "</a>"
        : escapeHtml(name);
      const border = idx < items.length - 1 ? "border-bottom:1px solid #c7cdbf;" : "";
      return (
        '<tr><td style="padding:' + (idx === 0 ? "0" : "14px") + " 0 14px;" + border + '">' +
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' +
        '<td width="82" valign="middle" style="width:82px;padding-right:16px;" class="thumb-cell">' +
        '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="82" height="88" align="center" valign="middle" bgcolor="#efe9db" class="dm-thumb" style="width:82px;height:88px;background-color:#efe9db;">' +
        thumbLinked + "</td></tr></table></td>" +
        '<td valign="middle" style="padding-right:12px;">' +
        '<p class="item-name dm-heading" style="margin:0 0 3px;font-family:' + FONT_SERIF + ";font-size:24px;line-height:1.15;font-weight:500;color:" + GREEN + ';">' + nameHtml + "</p>" +
        (i.isPreorder
          ? '<p style="margin:0 0 4px;font-family:' + FONT_SANS + ';font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#ba492e;">' + preorderLabel + "</p>"
          : "") +
        '<p class="dm-muted" style="margin:0;font-family:' + FONT_SANS + ";font-size:12px;line-height:1.5;color:" + MUTED + ';">' + qtyLabel + ": " + i.quantity + variant + "</p></td>" +
        '<td valign="middle" align="right" class="dm-heading" style="white-space:nowrap;font-family:' + FONT_SANS + ";font-size:14px;font-weight:600;color:" + GREEN + ';">' +
        escapeHtml(money(Number(i.total.toString()), opts.currency)) + "</td>" +
        "</tr></table></td></tr>"
      );
    })
    .join("");
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">' + rows + "</table>";
}

/** Optional discount row for the payment breakdown ({{discountRow}}). Empty string when there is no discount. */
export function renderDiscountRow(opts: { amount?: number | null; code?: string | null; currency: string; locale?: "lv" | "en" }): string {
  if (!opts.amount || opts.amount <= 0) return "";
  const lv = (opts.locale ?? "lv") === "lv";
  const label = (lv ? "Atlaide" : "Discount") + (opts.code ? " (" + escapeHtml(opts.code) + ")" : "");
  return (
    '<tr><td class="dm-muted" style="padding:3px 0;font-family:' + FONT_SANS + ";font-size:13px;line-height:1.5;color:" + MUTED + ';">' + label + "</td>" +
    '<td align="right" class="dm-heading" style="padding:3px 0;font-family:' + FONT_SANS + ";font-size:13px;line-height:1.5;font-weight:600;color:" + GREEN + ';white-space:nowrap;">-' +
    escapeHtml(money(opts.amount, opts.currency)) + "</td></tr>"
  );
}
