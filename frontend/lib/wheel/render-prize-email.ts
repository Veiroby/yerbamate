import { readFileSync } from "node:fs";
import path from "node:path";
import subjectsFile from "@/lib/email-templates/wheel-subjects.json";
import type { Lang, Outcome } from "@/components/spin-to-win/prizes";

const subjects = subjectsFile as {
  wheel_prize_discount: Record<Lang, { subject: string; preheader: string }>;
  wheel_prize_claim: Record<Lang, { subject: string; preheader: string }>;
};

const DIR = path.join(process.cwd(), "lib/email-templates");

function readTemplate(name: string): string {
  return readFileSync(path.join(DIR, name), "utf8");
}

const FILES: Record<string, string> = {
  "discount.lv": readTemplate("prize-discount-lv.html"),
  "discount.en": readTemplate("prize-discount-en.html"),
  "claim.lv": readTemplate("prize-claim-lv.html"),
  "claim.en": readTemplate("prize-claim-en.html"),
};

const NAME_FALLBACK: Record<Lang, string> = { lv: "draugs", en: "friend" };

export function wheelSiteOrigin(): string {
  return (process.env.NEXT_PUBLIC_APP_ORIGIN ?? "https://www.yerbatea.lv").replace(/\/$/, "");
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

export function absoluteAssetUrl(url: string | null | undefined): string {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  const origin = wheelSiteOrigin();
  return origin + (url.startsWith("/") ? url : `/${url}`);
}

export function formatPrizeExpiry(date: Date, lang: Lang): string {
  return date.toLocaleDateString(lang === "lv" ? "lv-LV" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Riga",
  });
}

function fill(template: string, vars: Record<string, string>): { html: string; unreplaced: string[] } {
  let html = template;
  for (const [key, value] of Object.entries(vars)) {
    html = html.split(`{{${key}}}`).join(value);
  }
  const unreplaced = Array.from(new Set(html.match(/\{\{\w+\}\}/g) ?? []));
  return { html, unreplaced };
}

export interface WheelPrizeEmailInput {
  name: string;
  outcome: Outcome;
  locale: Lang;
  discountCode?: string | null;
  expiresAt?: Date | null;
  product?: { name: string; image: string | null } | null;
}

export function renderWheelPrizeEmail(
  input: WheelPrizeEmailInput,
): { subject: string; html: string } | { error: string } {
  if (input.outcome.type === "none") return { error: "No email for prize type 'none'" };
  const lang: Lang = input.locale === "en" ? "en" : "lv";
  const kind = input.outcome.type;
  const template = FILES[`${kind}.${lang}`];
  if (!template) return { error: `Missing ${kind} template` };

  const prizeLabel = input.outcome.label[lang];
  const siteUrl = `${wheelSiteOrigin()}/${lang}`;
  const vars: Record<string, string> = {
    name: escapeHtml(input.name.trim() || NAME_FALLBACK[lang]),
    prizeLabel: escapeHtml(prizeLabel),
    siteUrl,
  };

  const subjectTemplate =
    kind === "discount" ? subjects.wheel_prize_discount[lang].subject : subjects.wheel_prize_claim[lang].subject;
  let subjectValue = prizeLabel;

  if (kind === "discount") {
    if (!input.discountCode) return { error: "Missing discountCode for discount outcome" };
    vars.discountCode = escapeHtml(input.discountCode);
    vars.expiresAt = input.expiresAt ? formatPrizeExpiry(input.expiresAt, lang) : "";
  } else {
    if (!input.product?.name) return { error: "Missing product for claim outcome" };
    vars.productName = escapeHtml(input.product.name);
    vars.productImage = escapeHtml(absoluteAssetUrl(input.product.image));
    subjectValue = input.product.name;
  }

  const { html, unreplaced } = fill(template, vars);
  if (unreplaced.length) return { error: `Unreplaced placeholders: ${unreplaced.join(", ")}` };
  const subject = subjectTemplate
    .split(kind === "claim" ? "{{productName}}" : "{{prizeLabel}}")
    .join(subjectValue);
  return { subject, html };
}
