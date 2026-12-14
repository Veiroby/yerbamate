import { readFileSync } from "node:fs";
import path from "node:path";
import subjectsFile from "@/lib/email-templates/subjects.json";
import { applyTemplateVariables, isFullHtmlDocument } from "@/lib/email-order-blocks";

export type CustomerEmailTemplateId =
  | "order-confirmation"
  | "order-shipped"
  | "cart-reminder";

type SubjectEntry = { subject: string; preheader: string };

const subjects = subjectsFile as Record<
  CustomerEmailTemplateId,
  Record<"lv" | "en", SubjectEntry>
>;

const DIR = path.join(process.cwd(), "lib/email-templates");

function readTemplate(name: string): string {
  return readFileSync(path.join(DIR, name), "utf8");
}

const FILES: Record<string, string> = {
  "order-confirmation.lv": readTemplate("order-confirmation.lv.html"),
  "order-confirmation.en": readTemplate("order-confirmation.en.html"),
  "order-shipped.lv": readTemplate("order-shipped.lv.html"),
  "order-shipped.en": readTemplate("order-shipped.en.html"),
  "cart-reminder.lv": readTemplate("cart-reminder.lv.html"),
  "cart-reminder.en": readTemplate("cart-reminder.en.html"),
};

export function fileCustomerEmail(
  template: CustomerEmailTemplateId,
  locale: "lv" | "en",
): { html: string; subject: string; preheader: string } {
  const copy = subjects[template][locale];
  return {
    html: FILES[`${template}.${locale}`],
    subject: copy.subject,
    preheader: copy.preheader,
  };
}

function escapeText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function injectPreheader(html: string, preheader: string): string {
  const hidden =
    `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escapeText(preheader)}` +
    "&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>";
  const match = /<body\b[^>]*>/i.exec(html);
  if (!match) return hidden + html;
  const insertAt = match.index + match[0].length;
  return html.slice(0, insertAt) + hidden + html.slice(insertAt);
}

/**
 * Append {{orderDetails}} only to a fragment. A full HTML document is left unchanged
 * so the block is never written after </html>.
 */
export function shouldAppendOrderDetails(
  rawTemplate: string,
  appendOrderDetailsIfMissing: boolean | undefined,
): boolean {
  return Boolean(
    appendOrderDetailsIfMissing &&
      !isFullHtmlDocument(rawTemplate) &&
      !rawTemplate.includes("{{orderDetails}}"),
  );
}

export function renderFileCustomerEmail(
  template: CustomerEmailTemplateId,
  locale: "lv" | "en",
  variables: Record<string, string>,
): { subject: string; html: string; unreplaced: string[] } {
  const file = fileCustomerEmail(template, locale);
  const subject = applyTemplateVariables(file.subject, variables);
  const preheader = applyTemplateVariables(file.preheader, variables);
  const body = applyTemplateVariables(file.html, variables);
  const html = injectPreheader(body, preheader);
  const unreplaced = [...new Set(
    [...subject.matchAll(/\{\{[a-zA-Z][a-zA-Z0-9_]*\}\}/g), ...html.matchAll(/\{\{[a-zA-Z][a-zA-Z0-9_]*\}\}/g)].map(
      (match) => match[0],
    ),
  )];
  return { subject, html, unreplaced };
}
