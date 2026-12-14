# YerbaTea client emails — handoff

Source: Figma file `auM1qf25DAfWk5FMcqwHEu` (page "Page 1"), three new email frames at the bottom of the canvas.
Brand: real YerbaTea (not the Figma "RAÍZ" placeholder), EUR, Latvian copy with an English variant.
Everything here is **not deployed** — nothing was pushed to GitHub, no PR opened, nothing sent.

## 1. Figma frames found

| # | Figma frame | Node id | Size | Figma screenshot |
|---|---|---|---|---|
| 01 | RAÍZ Email — Order confirmation | `25:2` | 640×1235 | figma-screenshots/order-confirmation-figma.png |
| 02 | RAÍZ Email — Cart reminder | `25:10` | 640×1131 | figma-screenshots/cart-reminder-figma.png |
| 03 | RAÍZ Email — Order shipped | `25:18` | 640×1158 | figma-screenshots/order-shipped-figma.png |

Each frame = an "Inbox copy" block (subject + preview text) + the email body (brand header, message + CTA, sage detail card, editorial image + ritual note, footer).
The other 16 frames in the file (storefront / product / cart / checkout desktop + mobile, 8 prototype frames) are the site redesign, not emails.

## 2. Existing site emails (repo Veiroby/yerbamate, read only) and mapping

Sending: **Resend** (`frontend/lib/email.ts`), HTML built as strings (`email-layout.ts`, `email-order-blocks.ts`). The repo does **not** use React Email (only `react-email-editor`, the Unlayer editor in /admin/email), so no TSX version was made — the HTML is the deliverable.
Admin-editable overrides live in the `EmailTemplate` table (key, subject, html, designJson); `resolveTemplateOverride()` uses a stored template when `html` is non-empty, runs `applyTemplateVariables()` (plain `{{camelCase}}` replace-all, no loops/conditionals) and **falls back to the built-in HTML if any `{{placeholder}}` is left unreplaced** (also in the subject).

| Template key | Trigger | Sender fn | Figma template |
|---|---|---|---|
| `order_confirmation` | Stripe webhook (`app/api/stripe/webhook/route.ts`), Maksekeskus (`lib/maksekeskus-order.ts`); attaches invoice PDF, also BCCs-by-to yerbatealatvia@gmail.com | `sendOrderConfirmationEmail` | **01 Order confirmation** |
| `order_shipped` | `lib/ship-order-service.ts` (admin ship / DPD label) | `sendOrderShippedEmail` | **03 Order shipped** |
| `abandoned_cart` | cron `app/api/cron/abandoned-cart` + admin abandoned-carts actions → `lib/abandoned-cart-email.ts` (3 stages) | `sendAbandonedCartTemplateEmail` | **02 Cart reminder** |
| `wire_transfer_invoice` | `app/api/checkout/wire-transfer` | `sendWireTransferInvoiceEmail` | — (no Figma frame; reuse the confirmation layout, swap CTA block for `{{paymentDetails}}`) |
| `unpaid_order_reminder` | admin / cron | `sendUnpaidOrderReminderEmail` | — |
| `review_request` | cron `app/api/cron/review-request` (4 days after order) | `sendReviewRequestEmail` | — |
| `password_reset` | `app/api/auth/forgot-password` | `sendPasswordResetEmail` | — |
| `marketing_campaign` / newsletter welcome / new-arrivals / contact form | admin campaigns, `app/api/newsletter`, `email-new-arrivals`, `api/contact` | `wrapCampaignContentHtml`, `renderNewsletterWelcomeHtml`, `renderNewArrivalsEmailHtml` | — |

None of the three Figma emails is new: all three replace existing keys. The remaining emails still use the old teal/system-font `brandedEmailLayout` and are visually inconsistent with the new ones until they get the same shell (the header/footer/button markup in these files can be lifted into `brandedEmailLayout` later).

## 3. Files

```
email-templates/
├─ html/                         ← THE TEMPLATES (placeholders still in place)
│  ├─ order-confirmation.lv.html / .en.html   → EmailTemplate key order_confirmation
│  ├─ cart-reminder.lv.html / .en.html        → key abandoned_cart
│  └─ order-shipped.lv.html / .en.html        → key order_shipped
├─ subjects.json                 ← subject + preheader per template/lang ({{orderNumber}} allowed)
├─ public-email/                 ← copy to frontend/public/email/  (served at https://yerbatea.lv/email/…)
│  ├─ yerbatea-wordmark.png      (cream mark+wordmark, transparent, 2x)
│  ├─ email-warm-pour.jpg        (from Figma, cropped, black edge removed)
│  └─ email-roots.jpg            (real site photo `roots-anna-park.jpg` cropped)
├─ reference/email-order-items.ts← renderEmailItemRows() / renderDiscountRow(): builds {{orderItems}}, {{cartItems}}, {{discountRow}}
├─ tools/preview.mjs, render.sh  ← fill sample data + headless-Chrome renders (see §7)
├─ assets/                       ← working assets; figma-originals/ = raw Figma exports (RAÍZ-branded, DO NOT ship)
├─ figma-screenshots/            ← Figma reference renders (640px)
├─ rendered/                     ← our renders: <template>.<lv|en>-<desktop 600|mobile 375>.png (+ dark-mode sample)
└─ compare/                      ← Figma (left) vs our LV desktop render (right)
```

## 4. Placeholders (all `{{camelCase}}`, same style as `buildOrderEmailVariables`)

**Already provided by the repo:** `orderNumber`, `total` (formatted, e.g. €28.79), `customerName`, `siteUrl`, `trackingNumber`, `trackingUrl`, `cartTotal`, `cartUrl`.

**New — must be added by the developer (otherwise the template silently falls back to the old HTML):**

| Placeholder | Used in | Value |
|---|---|---|
| `orderItems` | confirmation, shipped | `renderEmailItemRows(items,{currency,siteOrigin,locale})` (pre-rendered HTML table: thumb, name, "Daudzums: n", line total) — this is the "{{items}} loop"; the repo has no loop syntax so it is a pre-rendered block like `orderDetails` |
| `cartItems` | cart reminder | same renderer, cart items |
| `cartItemCount` | cart reminder | number of items (string) |
| `subtotal`, `shippingTotal`, `taxTotal` | confirmation | `formatMoney(Number(order.subtotal)…)` etc. |
| `discountRow` | confirmation | `renderDiscountRow({amount: order.discountAmount, code: order.discountCode,…})`, **empty string** when no discount |
| `fulfillmentMethod` | confirmation | e.g. "DPD pakomāts" / "DPD pickup point" / "Local pickup" (from ShippingMethod) |
| `orderUrl` | confirmation | link to the order (e.g. `${siteUrl}/lv/account/orders`; guests: needs a token link or fall back to `siteUrl`) |
| `brewingGuideUrl` | confirmation, shipped | URL of the brewing-guide section/page (mate-guide image is /images/mate-guide-lv.png; **confirm the target URL**, sample uses `/lv#mate-guide`) |
| `unsubscribeUrl` | cart reminder | **no unsubscribe flow exists yet** for abandoned-cart mails. Either build one, or set it to `mailto:yerbatealatvia@gmail.com?subject=Atteikties` as an interim, or delete the line |

Notes: `customerName` can be empty (guest orders) → give it a fallback ("draugs"/"friend") or the greeting reads "…, !". `trackingUrl` is `""` until a DPD number exists → only send the shipped mail after the label is created (already the case in ship-order-service). Keep any `{{…}}` text out of HTML comments: the unreplaced-placeholder check is a plain regex over the whole document.

## 5. Where to integrate (minimal diff)

1. **Assets:** copy `public-email/*` → `frontend/public/email/`. Templates reference `https://yerbatea.lv/email/<file>` (absolute URLs; nothing hot-links Figma).
2. **`lib/email-order-blocks.ts` → `buildOrderEmailVariables`:** add the new variables above (needs `items[].product.slug/images` and `variant` in the Prisma `include` of the callers; today `OrderItemForEmail` has only `product.name`). Add the same keys to `buildSampleOrderEmailVariables` so the admin "send test" works.
3. **`lib/email.ts` → `resolveTemplateOverride`:** the `appendOrderDetailsIfMissing` branch appends `orderDetails` after `</html>` when a full-HTML template omits `{{orderDetails}}`. Change to `if (options.appendOrderDetailsIfMissing && !isFullHtmlDocument(rawTemplate) && !rawTemplate.includes("{{orderDetails}}") …` (same in the POST test handler in `api/admin/email-templates/route.ts`).
4. **Abandoned cart:** `sendAbandonedCartTemplateEmail` passes only cartTotal/currency/cartUrl/siteUrl. Pass `customerName` (user.name), `cartItems`, `cartItemCount`, `unsubscribeUrl`; `abandoned-cart-email.ts` already has the items (add product images to its query). Also note the 3 stage subjects (`SUBJECT_BY_STAGE` / admin settings) are only logged — the sent subject comes from the template; pass the stage subject in if you want it used.
5. **Language:** orders/carts do not store a locale (checkout routes read `locale` from the form but drop it). Store `locale` on Order and Cart (or default to LV), then pick `*.lv.html` / `*.en.html` and `subjects.json`. The DB `EmailTemplate` has one `html` per key, so either add keys like `order_confirmation_en` or keep the files in the repo (`lib/email-templates/*.html`) and treat the DB value as an optional override. The admin "Languages" (Translation table) keys are not used by emails today; copy is baked into the HTML.
6. **Seeding:** insert the LV html + subject into `EmailTemplate` (admin → Email) or load from files. Heads-up: the admin editor is Unlayer; a hand-written HTML row has no `designJson`, and pressing Save in that editor would overwrite it with Unlayer output. Prefer file-based templates.
7. **Not wired:** nothing in this folder touches the repo. `order_confirmation` keeps attaching the invoice PDF (the template says so under the payment breakdown — remove that line for mails without the attachment).

## 6. Design decisions / gaps

- Colours per brief: cream #f6f3ea, forest #233d32, **terracotta button #ba492e** (Figma file uses #af422b), sage #e7e9dd, muted #667065 (Figma #546357), panel #fffcf4, rules #c7cdbf. Square corners, no shadows.
- Fonts: Cormorant Garamond (headings) + Inter (body) via Google Fonts link (Apple Mail, iOS, some Android); Gmail/Outlook fall back to Georgia / Arial as specified.
- Figma is 640px; built at **600px** (side padding 36→32, heading 49→48 px). Mobile ≤480px: 20px padding, 36px H1, full-width buttons, tagline hidden.
- Brand: "RAÍZ" wordmark → YerbaTea leaf mark (from /images/yerbatea-logo.png, recoloured cream) + Cormorant wordmark as one PNG (alt "YerbaTea", header bg is solid green so alt text stays readable with images off). Tagline "SOUTH AMERICAN ROOTS" → "YERBA MATE LATVIJĀ" / "YERBA MATE IN LATVIA".
- **Imagery:** Figma's packaging thumbnail and the cart-reminder hero contain the placeholder RAÍZ pack, so they were NOT used. Line-item thumbs are the real product images (cutouts, 82×88 on #efe9db). Cart-reminder hero = real site photo (Anna Park pack + gourd), slot is 568×312 instead of 568×172 so the pack is not cropped. The "warm pour" photo is brand-neutral and kept (note: it is an AI/Figma stock image, swap for a real shot if wanted).
- Copy: Figma "$24 / Tax / Total paid" → EUR, PVN/VAT, "Apmaksāts kopā"; "Delivery method" and "Return to your bag" → LV/EN; added the brand sign-off "Labas lapas. Silts ūdens. Brīdis tev." and the legal footer (SIA YerbaTea, Reg. Nr. 50203504501, Ieriķu iela 66 - 112, Rīga, LV-1084, yerbatealatvia@gmail.com, +37127552577, Instagram @yerbatealatvia). Footer "Contact RAÍZ support" became the support e-mail/phone line.
- Carrier is hard-coded "DPD" in the shipped mail (matches ship-order-service, which only creates DPD labels).
- Currency strings follow the repo's existing `formatMoney` (en-US → "€8.80"); Latvian style "8,80 €" would need a locale change there.
- Email-client QA: only headless Chrome (light + forced-dark) was run. Not tested in real Gmail/Outlook/Apple Mail — send a Resend test to those before launch. Outlook desktop gets VML bulletproof buttons and a 600px ghost table; images are not width-clamped there. Template sizes ≈11–12 KB (Gmail clip limit is 102 KB).
- Dark mode: `color-scheme` meta + `prefers-color-scheme`/`[data-ogsc]` overrides (dark green panels, light text); brand header/footer stay green; product thumbs keep their light tile.

## 7. Re-render

```bash
cd email-templates
(cd public-email && python3 -m http.server 8765 &)   # serves the assets locally instead of yerbatea.lv/email
node tools/preview.mjs        # fills sample data (LV+EN) → build/preview/*.html   (DISCOUNT=1 shows the discount row)
tools/render.sh               # → rendered/*.png at 600px and 375px
```
Product thumbnails in previews load live from yerbatea.lv/uploads (sample: Canarias Traditional 500g €8.80, Baldo Traditional 500g, 2×).
