/**
 * Shared HTML shell for customer emails that are not one of the three Artist files
 * (confirmation, shipped, cart reminder). Same palette, wordmark and footer as those
 * templates: forest #233d32, cream #f6f3ea, terracotta #ba492e.
 */

export const EMAIL_BRAND = {
  forest: "#233d32",
  cream: "#f6f3ea",
  page: "#ece8db",
  terracotta: "#ba492e",
  muted: "#667065",
  sage: "#e7e9dd",
  panel: "#fffcf4",
  rule: "#c7cdbf",
  footerText: "#f6f3ea",
  footerMuted: "#c9d2c4",
  /** Aliases so older call sites keep compiling against the Artist colours. */
  olive: "#667065",
  copper: "#ba492e",
  cornsilk: "#f6f3ea",
  white: "#fffcf4",
  hairline: "#c7cdbf",
} as const;

export const EMAIL_FONT_SERIF =
  "'Cormorant Garamond',Georgia,'Times New Roman',serif";
export const EMAIL_FONT_SANS = "Inter,Arial,Helvetica,sans-serif";

export function emailLogoUrl(siteOrigin: string): string {
  const base = siteOrigin.replace(/\/$/, "");
  return `${base}/email/yerbatea-wordmark.png`;
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function formatMoney(value: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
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
  /** Set false to omit the subscription line (transactional emails) */
  showSubscriptionFooter?: boolean;
  locale?: "lv" | "en";
};

/**
 * Artist shell: forest header with the cream wordmark, cream body, terracotta button, forest footer.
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
    locale = "lv",
  } = opts;

  const origin = siteOrigin.replace(/\/$/, "");
  const safeOrigin = escapeHtml(origin);
  const pre = escapeHtml(previewText.slice(0, 140));
  const logo = escapeHtml(emailLogoUrl(origin));
  const {
    forest,
    cream,
    page,
    terracotta,
    muted,
    footerText,
    footerMuted,
  } = EMAIL_BRAND;
  const tagline = locale === "en" ? "YERBA MATE IN LATVIA" : "YERBA MATE LATVIJĀ";
  const signOff = "Labas lapas. Silts ūdens. Brīdis tev.";

  const ctaBlock = primaryCta
    ? `
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 8px;">
    <tr>
      <td align="center" bgcolor="${terracotta}" style="background-color:${terracotta};">
        <a href="${escapeHtml(primaryCta.href)}" style="display:inline-block;padding:14px 22px;font-family:${EMAIL_FONT_SANS};font-size:14px;line-height:20px;font-weight:600;color:${cream};text-decoration:none;background-color:${terracotta};">
          ${escapeHtml(primaryCta.label)}
        </a>
      </td>
    </tr>
  </table>`
    : "";

  const eyebrowHtml = eyebrow
    ? `<p style="margin:0 0 14px;font-family:${EMAIL_FONT_SANS};font-size:10px;line-height:15px;font-weight:600;letter-spacing:1.8px;text-transform:uppercase;color:${terracotta};">
        ${escapeHtml(eyebrow)}
      </p>`
    : "";

  const footerSubscription = showSubscriptionFooter
    ? `<p style="margin:0 0 8px;font-family:${EMAIL_FONT_SANS};font-size:12px;line-height:18px;color:${footerText};">You received this because you subscribed to YerbaTea updates.</p>`
    : "";

  const footerNoteHtml = footerNote
    ? `<p style="margin:0 0 8px;font-family:${EMAIL_FONT_SANS};font-size:12px;line-height:18px;color:${footerText};">${footerNote}</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="${locale}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <!--[if !mso]><!--><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&amp;family=Inter:wght@400;500;600&amp;display=swap" rel="stylesheet"><!--<![endif]-->
</head>
<body style="margin:0;padding:0;background-color:${page};">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${page};opacity:0;">
    ${pre}
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${page}" style="background-color:${page};">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${cream}" style="width:100%;max-width:600px;background-color:${cream};">
          <tr>
            <td bgcolor="${forest}" style="background-color:${forest};padding:20px 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="left" valign="middle">
                    <a href="${safeOrigin}" style="text-decoration:none;">
                      <img src="${logo}" width="176" alt="YerbaTea" style="display:block;width:176px;height:auto;border:0;font-family:${EMAIL_FONT_SERIF};font-size:26px;line-height:30px;color:${cream};">
                    </a>
                  </td>
                  <td align="right" valign="middle" style="font-family:${EMAIL_FONT_SANS};font-size:10px;line-height:15px;font-weight:500;letter-spacing:1.8px;color:${cream};">
                    ${tagline}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 32px 28px;font-family:${EMAIL_FONT_SANS};color:${forest};">
              ${eyebrowHtml}
              <h1 style="margin:0 0 16px;font-family:${EMAIL_FONT_SERIF};font-size:40px;line-height:44px;font-weight:500;color:${forest};">
                ${escapeHtml(title)}
              </h1>
              <div style="font-family:${EMAIL_FONT_SANS};font-size:15px;line-height:23px;color:${muted};">
                ${innerHtml}
              </div>
              ${ctaBlock}
            </td>
          </tr>
          <tr>
            <td bgcolor="${forest}" style="background-color:${forest};padding:26px 32px 28px;">
              <p style="margin:0 0 12px;font-family:${EMAIL_FONT_SERIF};font-size:21px;line-height:26px;font-weight:500;color:${footerText};">${signOff}</p>
              <p style="margin:0 0 8px;font-family:${EMAIL_FONT_SANS};font-size:13px;line-height:20px;font-weight:500;color:${footerText};">Jautājumi? Raksti uz <a href="mailto:yerbatealatvia@gmail.com" style="color:${footerText};text-decoration:underline;">yerbatealatvia@gmail.com</a> vai zvani <a href="tel:+37127552577" style="color:${footerText};text-decoration:underline;">+37127552577</a>.</p>
              ${footerNoteHtml}
              ${footerSubscription}
              <p style="margin:12px 0 0;padding-top:12px;border-top:1px solid #3d5a4c;font-family:${EMAIL_FONT_SANS};font-size:11px;line-height:17px;color:${footerMuted};">SIA YerbaTea · Reģ. Nr. 50203504501<br>Ieriķu iela 66 - 112, Rīga, LV-1084<br><a href="https://instagram.com/yerbatealatvia" style="color:${footerMuted};text-decoration:underline;">Instagram @yerbatealatvia</a> · <a href="${safeOrigin}" style="color:${footerMuted};text-decoration:underline;">yerbatea.lv</a></p>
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
