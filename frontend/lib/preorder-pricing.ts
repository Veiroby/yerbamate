/** Pure pre-order price, countdown, and campaign visibility helpers. Safe for client and tests. */

export type PreorderKind = "gourd" | "bombilla";
export type SoldAs = "item" | "piece";

export type PreorderCardModel = {
  id: string;
  slug: string;
  type: PreorderKind;
  name: string;
  description: string;
  priceEUR: number | null;
  soldAs: SoldAs;
  image: string;
};

export type PreorderCopy = {
  eyebrow: string;
  title: string;
  titleEm: string;
  edition: string;
  titleLine1: string;
  titleLine2: string;
  colKicker: string;
  colTitle: string;
  productsWord: string;
  scrollCue: string;
  footLeft: string;
  cdNote: string;
  paidNow: string;
  howKicker: string;
  copy: string;
  endsIn: string;
  ended: string;
  endsOn: string;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  seeAll: string;
  gourd: string;
  bombilla: string;
  priceSoon: string;
  perPiece: string;
  cta: string;
  ctaClosed: string;
  prev: string;
  next: string;
  carousel: string;
  heroEyebrow: string;
  heroTitle: string;
  heroEm: string;
  heroLead: string;
  all: string;
  gourds: string;
  bombillas: string;
  items: string;
  howTitle: string;
  filterLabel: string;
  badge: string;
  shipsHint: string;
  shippingNotice: string;
  steps: { title: string; text: string }[];
};

export const PREORDER_TIMEZONE = "Europe/Riga";
/** 2027-01-31 23:59:59 Europe/Riga (UTC+2). */
export const DEFAULT_PREORDER_ENDS_AT = "2027-01-31T21:59:59.000Z";

export const DEFAULT_SHIPPING_ESTIMATE = {
  lv: "Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.",
  en: "Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.",
} as const;

export const PREORDER_SHIPPING_NOTICE = DEFAULT_SHIPPING_ESTIMATE;

export const PREORDER_SHIPS_HINT = {
  lv: "Izsūtīšana 14. feb.",
  en: "Ships Feb 14",
} as const;

export const PREORDER_PRICE_PER_PIECE = {
  lv: "Cena par 1 gab.",
  en: "Price per piece",
} as const;

/** Product-specific copy without the shared shipping / per-piece notes. */
export function preorderDescriptionLead(description: string): string {
  return description.split(/\n\s*\n/)[0]?.trim() || description.trim();
}

/** Keep the item story, then the Argentina / 14 February notice (and per-piece price for bombillas). */
export function withPreorderStorefrontCopy(
  description: string,
  locale: "lv" | "en",
  soldAs: SoldAs = "item",
): string {
  const notice = PREORDER_SHIPPING_NOTICE[locale];
  const piece = PREORDER_PRICE_PER_PIECE[locale];
  let text = description.trim();
  if (!text.includes(notice)) {
    text = text ? `${text}\n\n${notice}` : notice;
  }
  if (soldAs === "piece" && !text.includes(piece)) {
    text = `${text}\n\n${piece}`;
  }
  return text;
}

export type CountdownParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

export function campaignHasEnded(endsAtMs: number): boolean {
  return Date.now() >= endsAtMs;
}

export function countdownRemaining(now: number, target: number): CountdownParts | null {
  const diff = target - now;
  if (!(diff > 0)) return null;
  const secondsTotal = Math.floor(diff / 1000);
  return {
    days: Math.floor(secondsTotal / 86400),
    hours: Math.floor(secondsTotal / 3600) % 24,
    minutes: Math.floor(secondsTotal / 60) % 60,
    seconds: secondsTotal % 60,
  };
}

function positiveMoney(value: unknown): number | null {
  if (value == null || value === "") return null;
  const amount = typeof value === "object" && value != null && "toString" in value
    ? Number((value as { toString(): string }).toString())
    : Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return Math.round(amount * 100) / 100;
}

/**
 * EUR price a shopper can pay. Null and 0 stay unpublished.
 * When `priceEUR` is unset, a positive shelf `price` still counts (admin product editor).
 */
export function publishedPreorderPrice(product: {
  priceEUR?: unknown;
  price?: unknown;
}): number | null {
  if (product.priceEUR != null && product.priceEUR !== "") {
    return positiveMoney(product.priceEUR);
  }
  return positiveMoney(product.price);
}

/** After the deadline the section and nav stay visible unless the owner hides them. */
export function preorderSurfaceVisible(hideAfterEnd: boolean, endsAtMs: number, now: number): boolean {
  if (!hideAfterEnd) return true;
  return now < endsAtMs;
}

function zoneOffsetMs(date: Date, timeZone: string): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = Object.fromEntries(dtf.formatToParts(date).map((part) => [part.type, part.value]));
  let hour = Number(parts.hour);
  if (hour === 24) hour = 0;
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    hour,
    Number(parts.minute),
    Number(parts.second),
  );
  return asUtc - date.getTime();
}

/** Interpret a datetime-local value as Europe/Riga wall time. */
export function rigaLocalToUtc(local: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(local.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6] ?? "0");
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) {
    return null;
  }
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);
  const offset = zoneOffsetMs(new Date(utcGuess), PREORDER_TIMEZONE);
  const corrected = zoneOffsetMs(new Date(utcGuess - offset), PREORDER_TIMEZONE);
  return new Date(utcGuess - corrected);
}

export function utcToRigaInput(date: Date): string {
  const dtf = new Intl.DateTimeFormat("en-GB", {
    timeZone: PREORDER_TIMEZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = Object.fromEntries(dtf.formatToParts(date).map((part) => [part.type, part.value]));
  const hour = parts.hour === "24" ? "00" : parts.hour;
  return `${parts.year}-${parts.month}-${parts.day}T${hour}:${parts.minute}:${parts.second}`;
}

export function formatPreorderEndsOn(endsAtMs: number, locale: "lv" | "en"): string {
  const formatted = new Intl.DateTimeFormat(locale === "lv" ? "lv-LV" : "en-GB", {
    timeZone: PREORDER_TIMEZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(endsAtMs));
  return locale === "lv" ? `Līdz ${formatted}` : `Until ${formatted}`;
}

export function formatEUR(value: number, locale: "lv" | "en"): string {
  return new Intl.NumberFormat(locale === "lv" ? "lv-LV" : "en-IE", {
    style: "currency",
    currency: "EUR",
  }).format(value);
}
