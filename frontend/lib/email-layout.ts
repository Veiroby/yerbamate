import { getEmailCopy } from "./email-copy";

/**
 * Shared HTML layout and helpers for Resend transactional and marketing emails.
 * Visuals follow the live storefront (Raiz / artist palette): Black Forest,
 * Olive Leaf, Cornsilk, Light Caramel, Copper; Fraunces-like serif + sans body.
 * Table-based outer structure improves rendering in common email clients.
 */

/** Storefront CSS tokens from app/globals.css */
export const EMAIL_BRAND = {
  olive: "#606C38",
  forest: "#283618",
  cornsilk: "#FEFAE0",
  caramel: "#DDA15E",
  copper: "#BC6C25",
  copperHover: "#a55a1f",
  white: "#FFFFFF",
  muted: "#606C38",
  body: "#283618",
  hairline: "#e8e0d0",
} as const;

export const EMAIL_FONT_SERIF =
  "Georgia,'Times New Roman',Times,ui-serif,serif";
export const EMAIL_FONT_SANS =
  "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif";

export function emailLogoUrl(siteOrigin: string): string {
  const base = siteOrigin.replace(/\/$/, "");
  return `${base}/images/yerbatea-logo.png`;
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function formatMoney(value: number, currency: string, locale: "en" | "lv" = "en"): string {
  return new Intl.NumberFormat(locale === "lv" ? "lv-LV" : "en-US", {
    style: "currency",
    currency: currency || "USD",
  }).format(value);
}

export function resolveEmailAssetUrl(url: string | null | undefined, siteOrigin: string): string | null {
  if (!url?.trim()) return null;
  const u = url.trim();
  if (u.startsWith("http://") || u.startsWith("https://")) return u;
  const base = siteOrigin.replace(/\/$/, "");
  return `${base}${u.startsWith("/") ? u : `/${u}`}`;
}

type BrandedLayoutOptions = {
  siteOrigin: string;
  /** Shown in inbox preview (hidden in body) */
  previewText: string;
  /** Optional eyebrow above title */
  eyebrow?: string;
  title: string;
  /** Main inner HTML (trusted / pre-escaped) */
  innerHtml: string;
  /** Primary CTA */
  primaryCta?: { label: string; href: string };
  /** Extra footer line above the standard legal */
  footerNote?: string;
  /** Set false to omit "You subscribed…" line (order emails) */
  showSubscriptionFooter?: boolean;
  locale?: "en" | "lv";
};

/**
 * YerbaTea branded shell matching the public shop (logo lockup, forest/copper).
 */
export function brandedEmailLayout(opts: BrandedLayoutOptions): string {
  const {
    siteOrigin,
    previewText,
    eyebrow,
    title,
    innerHtml,
    primaryCta,
    footerNote,
    showSubscriptionFooter = false,
    locale,
  } = opts;

  const copy = getEmailCopy(locale);
  const origin = siteOrigin.replace(/\/$/, "");
  const shopPath = `/${copy.htmlLang}`;
  const safeShop = escapeHtml(`${origin}${shopPath}`);
  const safeProducts = escapeHtml(`${origin}${shopPath}/products`);
  const pre = escapeHtml(previewText.slice(0, 140));
  const logo = escapeHtml(emailLogoUrl(siteOrigin));
  const {
    forest,
    olive,
    cornsilk,
    copper,
    white,
    hairline,
  } = EMAIL_BRAND;

  const ctaBlock = primaryCta
    ? `
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 8px;">
    <tr>
      <td style="border-radius:9999px;background:${copper};">
        <a href="${escapeHtml(primaryCta.href)}" style="display:inline-block;padding:14px 28px;font-family:${EMAIL_FONT_SANS};font-size:14px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:${white};text-decoration:none;border-radius:9999px;">
          ${escapeHtml(primaryCta.label)}
        </a>
      </td>
    </tr>
  </table>`
    : "";

  const eyebrowHtml = eyebrow
    ? `<p style="margin:0 0 8px;font-family:${EMAIL_FONT_SANS};font-size:11px;font-weight:600;letter-spacing:0.16em;text-transform:uppercase;color:${olive};">
        ${escapeHtml(eyebrow)}
      </p>`
    : "";

  const footerSubscription = showSubscriptionFooter
    ? `<p style="margin:0 0 12px;font-size:12px;line-height:1.6;color:${olive};">
        ${escapeHtml(copy.subscribed)}
      </p>`
    : "";

  const footerNoteHtml = footerNote
    ? `<p style="margin:0 0 16px;font-size:12px;line-height:1.6;color:${olive};">${footerNote}</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="${copy.htmlLang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="x-ua-compatible" content="ie=edge">
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:${cornsilk};-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${cornsilk};opacity:0;">
    ${pre}
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${cornsilk};padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${white};border:1px solid ${hairline};">
          <tr>
            <td style="background:${white};padding:28px 32px 20px;border-bottom:1px solid ${hairline};text-align:center;">
              <a href="${safeShop}" style="text-decoration:none;">
                <img src="${logo}" alt="yerbatea" width="72" height="72" style="display:block;margin:0 auto 12px;width:72px;height:72px;border:0;">
                <p style="margin:0;font-family:${EMAIL_FONT_SERIF};font-size:26px;font-weight:500;letter-spacing:0.02em;color:${forest};">
                  yerbatea
                </p>
              </a>
              <p style="margin:8px 0 0;font-family:${EMAIL_FONT_SANS};font-size:11px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:${olive};">
                Mēs mīlam Mate
              </p>
            </td>
          </tr>
          <tr>
            <td style="height:3px;line-height:3px;font-size:0;background:${copper};">&nbsp;</td>
          </tr>
          <tr>
            <td style="padding:32px 32px 28px;font-family:${EMAIL_FONT_SANS};color:${forest};">
              ${eyebrowHtml}
              <h1 style="margin:0 0 20px;font-family:${EMAIL_FONT_SERIF};font-size:28px;font-weight:500;line-height:1.2;letter-spacing:-0.02em;color:${forest};">
                ${escapeHtml(title)}
              </h1>
              ${innerHtml}
              ${ctaBlock}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px 32px;border-top:1px solid ${hairline};font-family:${EMAIL_FONT_SANS};font-size:12px;line-height:1.65;color:${olive};background:${cornsilk};">
              ${footerNoteHtml}
              ${footerSubscription}
              <p style="margin:0 0 8px;font-size:12px;color:${olive};">
                <a href="${safeShop}" style="color:${copper};font-weight:600;text-decoration:none;">${escapeHtml(copy.visitShop)}</a>
                <span style="color:${hairline};"> · </span>
                <a href="${safeProducts}" style="color:${olive};text-decoration:underline;">${escapeHtml(copy.allProducts)}</a>
              </p>
              <p style="margin:0;font-size:11px;color:${olive};">
                © ${new Date().getFullYear()} yerbatea. ${escapeHtml(copy.copyright)}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/** Wraps free-form campaign HTML (admin-composed) in the same brand shell. */
export function wrapCampaignContentHtml(options: {
  siteOrigin: string;
  previewText: string;
  title: string;
  bodyHtml: string;
}): string {
  const inner = `
  <div style="font-size:15px;line-height:1.65;color:${EMAIL_BRAND.forest};">
    ${options.bodyHtml}
  </div>`;
  return brandedEmailLayout({
    siteOrigin: options.siteOrigin,
    previewText: options.previewText,
    title: options.title,
    innerHtml: inner,
    showSubscriptionFooter: true,
  });
}

export function renderNewsletterWelcomeHtml(options: {
  discountCode: string;
  siteOrigin: string;
}): string {
  const { discountCode, siteOrigin } = options;
  const shopUrl = `${siteOrigin.replace(/\/$/, "")}/products`;
  const { forest, olive, copper, cornsilk } = EMAIL_BRAND;

  const inner = `
  <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:${forest};">
    Thank you for joining our community. Here is your exclusive discount code:
  </p>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;background:${cornsilk};border:1px dashed ${copper};">
    <tr>
      <td align="center" style="padding:22px 16px;">
        <p style="margin:0 0 6px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.16em;color:${olive};">
          Your 10% code
        </p>
        <p style="margin:0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:26px;font-weight:700;letter-spacing:0.12em;color:${copper};">
          ${escapeHtml(discountCode)}
        </p>
      </td>
    </tr>
  </table>
  <p style="margin:0 0 8px;font-size:15px;line-height:1.65;color:${forest};">
    Use it at checkout for <strong>10% off</strong> your first order. Valid for 30 days, one use.
  </p>
  <p style="margin:16px 0 0;font-size:14px;line-height:1.6;color:${olive};">
    You will be first to hear about new arrivals, offers, and brewing tips.
  </p>`;

  return brandedEmailLayout({
    siteOrigin,
    previewText: "Your 10% welcome code is inside",
    title: "Welcome to yerbatea",
    innerHtml: inner,
    primaryCta: { label: "Shop the collection", href: shopUrl },
    showSubscriptionFooter: true,
  });
}

export type NewProductRow = {
  name: string;
  slug: string;
  /** Formatted price with currency symbol */
  priceFormatted: string;
  imageUrl: string | null;
};

export function renderNewArrivalsEmailHtml(options: {
  siteOrigin: string;
  products: NewProductRow[];
  days: number;
}): string {
  const { siteOrigin, products, days } = options;
  const base = siteOrigin.replace(/\/$/, "");
  const { forest, olive, copper, hairline, cornsilk } = EMAIL_BRAND;

  const rows = products
    .map((p) => {
      const url = `${base}/products/${encodeURIComponent(p.slug)}`;
      const img = p.imageUrl
        ? `<img src="${escapeHtml(p.imageUrl)}" alt="" width="120" height="120" style="display:block;width:120px;height:120px;object-fit:cover;border:1px solid ${hairline};">`
        : `<div style="width:120px;height:120px;background:${cornsilk};border:1px solid ${hairline};"></div>`;

      return `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;border-bottom:1px solid ${hairline};padding-bottom:20px;">
        <tr>
          <td width="132" valign="top" style="padding-right:12px;">${img}</td>
          <td valign="top" style="font-family:${EMAIL_FONT_SANS};">
            <p style="margin:0 0 6px;font-size:16px;font-weight:600;color:${forest};">
              <a href="${escapeHtml(url)}" style="color:${forest};text-decoration:none;">${escapeHtml(p.name)}</a>
            </p>
            <p style="margin:0 0 12px;font-size:15px;font-weight:600;color:${copper};">
              ${escapeHtml(p.priceFormatted)}
            </p>
            <a href="${escapeHtml(url)}" style="display:inline-block;font-size:13px;font-weight:600;color:${copper};text-decoration:none;">
              View product →
            </a>
          </td>
        </tr>
      </table>`;
    })
    .join("");

  const inner = `
  <p style="margin:0 0 20px;font-size:15px;line-height:1.65;color:${forest};">
    Here is what landed in the shop over the last <strong>${days}</strong> days. Brew something new.
  </p>
  ${rows}`;

  return brandedEmailLayout({
    siteOrigin,
    previewText: `${products.length} new products at yerbatea`,
    eyebrow: "Fresh arrivals",
    title: "New in store",
    innerHtml: inner,
    primaryCta: { label: "Browse all products", href: `${base}/products` },
    showSubscriptionFooter: true,
  });
}
