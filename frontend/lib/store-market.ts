/**
 * Country and language choice for shoppers outside the Baltics.
 *
 * Pure helpers only — safe in the browser, in tests, and in proxy.ts.
 * IP lookup lives in detect-visitor.ts.
 *
 * How a country is decided (self-hosted, no Vercel geo headers):
 * 1. `X-Country-Code` or `X-GeoIP-Country`, when nginx overwrites them.
 * 2. Otherwise an offline lookup of the visitor IP (geoip-lite).
 * Accept-Language only suggests a language. It never picks the country
 * and never redirects. See frontend/README.md.
 */
import { EU_COUNTRIES, type CountryCode } from "./locale-data";
import { LOCALES, isValidLocale, type Locale } from "./locale";

export const MARKET_COUNTRY_COOKIE = "yt_market_country";
export const MARKET_DISMISSED_COOKIE = "yt_market_dismissed";

/** Home market. These visitors keep the store exactly as it is. */
export const BALTIC_COUNTRIES = ["LV", "EE", "LT"] as const;

const SHIP_TO = new Set<string>(EU_COUNTRIES.map((country) => country.value));
const BALTIC = new Set<string>(BALTIC_COUNTRIES);

/**
 * Languages the picker knows how to label.
 * LV and EN are live (`LOCALES`). FI, ET/EE, PL and DE are listed so adding
 * one later is a locale JSON file plus an entry in `LOCALES` — the picker
 * reads `LOCALES`, not this whole catalog.
 * Estonian's language code is `et`; `ee` is accepted as an alias because
 * the country code is EE.
 */
export const STORE_LANGUAGE_CATALOG: Record<string, { code: string; nativeName: string; short: string }> = {
  lv: { code: "lv", nativeName: "Latviešu", short: "LV" },
  en: { code: "en", nativeName: "English", short: "EN" },
  fi: { code: "fi", nativeName: "Suomi", short: "FI" },
  et: { code: "et", nativeName: "Eesti", short: "ET" },
  ee: { code: "ee", nativeName: "Eesti", short: "EE" },
  pl: { code: "pl", nativeName: "Polski", short: "PL" },
  de: { code: "de", nativeName: "Deutsch", short: "DE" },
};

export type StoreLanguage = (typeof STORE_LANGUAGE_CATALOG)[string];

export function enabledStoreLanguages(enabled: readonly string[] = LOCALES): StoreLanguage[] {
  return enabled.flatMap((code) => {
    const language = STORE_LANGUAGE_CATALOG[code];
    return language ? [language] : [];
  });
}

/** Latvian accusative for "Mēs piegādājam uz {country}". */
const LV_ACCUSATIVE: Record<string, string> = {
  AT: "Austriju",
  BE: "Beļģiju",
  BG: "Bulgāriju",
  HR: "Horvātiju",
  CY: "Kipru",
  CZ: "Čehiju",
  DK: "Dāniju",
  EE: "Igauniju",
  FI: "Somiju",
  FR: "Franciju",
  DE: "Vāciju",
  GR: "Grieķiju",
  HU: "Ungāriju",
  IE: "Īriju",
  IT: "Itāliju",
  LV: "Latviju",
  LT: "Lietuvu",
  LU: "Luksemburgu",
  MT: "Maltu",
  NL: "Nīderlandi",
  PL: "Poliju",
  PT: "Portugāli",
  RO: "Rumāniju",
  SK: "Slovākiju",
  SI: "Slovēniju",
  ES: "Spāniju",
  SE: "Zviedriju",
  GB: "Apvienoto Karalisti",
  NO: "Norvēģiju",
  CH: "Šveici",
};

export function isShipToCountry(value: string | null | undefined): value is CountryCode {
  return typeof value === "string" && SHIP_TO.has(value);
}

export function lvShipToName(code: string): string {
  return LV_ACCUSATIVE[code] ?? countryLabel(code, "lv");
}

export function countryLabel(code: string, locale: string): string {
  try {
    const names = new Intl.DisplayNames([locale], { type: "region" });
    return names.of(code) ?? code;
  } catch {
    return code;
  }
}

/** Country name used in the "We ship to {country}" headline. */
export function headlineCountryName(code: string, locale: string): string {
  if (locale === "lv") return lvShipToName(code);
  return countryLabel(code, locale);
}

export type VisitorMarket = {
  /** ISO-3166 alpha-2, or null when the country is unknown or the visitor is a crawler. */
  country: string | null;
  /** Open the picker on this response. False for LV, EE, LT, unknown, crawlers, and a saved dismissal. */
  prompt: boolean;
  /** Header/footer control that reopens the picker. Same audience as the prompt, including after dismissal. */
  switcher: boolean;
  /** Detected country is one the checkout can ship to. */
  shipsToDetected: boolean;
  /** Enabled locale suggested by Accept-Language, if any. */
  suggestedLocale: Locale | null;
  /** Ship-to country already saved on this browser. */
  savedCountry: CountryCode | null;
};

export type VisitorSignals = {
  country: string | null;
  acceptLanguage: string | null;
  userAgent: string | null;
  dismissed: boolean;
  savedCountry: string | null;
};

const CRAWLER_UA =
  /googlebot|bingbot|duckduckbot|baiduspider|yandexbot|yandex\.com\/bots|slurp|facebookexternalhit|twitterbot|linkedinbot|embedly|whatsapp|telegrambot|applebot|semrushbot|ahrefsbot|mj12bot|petalbot|gptbot|claudebot|bytespider|amazonbot|storebot|adsbot-google|mediapartners-google|google-inspectiontool|pingdom|uptimerobot/i;

export function isCrawler(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  return CRAWLER_UA.test(userAgent);
}

export function normalizeCountry(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const token = raw.split(",")[0]?.trim().toUpperCase() ?? "";
  if (!/^[A-Z]{2}$/.test(token)) return null;
  if (token === "XX" || token === "T1") return null;
  return token;
}

export function savedCountryFromCookie(value: string | null | undefined): CountryCode | null {
  if (!value) return null;
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return null;
  }
  return isShipToCountry(decoded) ? decoded : null;
}

/**
 * Dev-only country override (`?yt_country=DE` on `next dev`).
 * Production always returns null so the query cannot change HTML or caching.
 */
export function countryFromDevPreview(param: string | null | undefined, nodeEnv: string | undefined): string | null {
  if (nodeEnv === "production") return null;
  return normalizeCountry(param);
}

export function suggestEnabledLocale(header: string | null | undefined, enabled: readonly string[] = LOCALES): Locale | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part) => {
      const [tagRaw, ...params] = part.trim().split(";");
      let q = 1;
      for (const param of params) {
        const [key, value] = param.trim().split("=");
        if (key === "q") {
          const parsed = Number(value);
          if (Number.isFinite(parsed)) q = parsed;
        }
      }
      return { tag: (tagRaw ?? "").trim().toLowerCase(), q };
    })
    .filter((item) => item.tag && item.tag !== "*")
    .sort((a, b) => b.q - a.q);

  const enabledSet = new Set(enabled);
  for (const item of ranked) {
    const primary = item.tag.split("-")[0] ?? "";
    const candidates = primary === "ee" ? ["et", "ee"] : [primary];
    for (const code of candidates) {
      if (enabledSet.has(code) && isValidLocale(code)) return code;
    }
  }
  return null;
}

export function isPublicIp(raw: string): boolean {
  const ip = raw.trim().toLowerCase();
  if (!ip) return false;
  if (ip === "::1" || ip === "0.0.0.0") return false;
  if (ip.startsWith("127.") || ip.startsWith("10.") || ip.startsWith("192.168.") || ip.startsWith("169.254.")) {
    return false;
  }
  const v4 = /^172\.(\d+)\./.exec(ip);
  if (v4) {
    const second = Number(v4[1]);
    if (second >= 16 && second <= 31) return false;
  }
  if (ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80:") || ip.startsWith("::ffff:127.") || ip.startsWith("::ffff:10.")) {
    return false;
  }
  return true;
}

function stripIpToken(value: string): string {
  let ip = value.trim().replace(/^"|"$/g, "");
  if (ip.startsWith("[")) {
    const end = ip.indexOf("]");
    ip = end > 0 ? ip.slice(1, end) : ip;
  }
  if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(ip)) {
    ip = ip.slice(0, ip.lastIndexOf(":"));
  }
  if (ip.toLowerCase().startsWith("::ffff:")) ip = ip.slice(7);
  return ip;
}

/** First public address in a header. Private and empty tokens are skipped. */
export function firstPublicIp(header: string | null | undefined): string | null {
  if (!header) return null;
  for (const part of header.split(",")) {
    const ip = stripIpToken(part);
    if (ip && isPublicIp(ip)) return ip;
  }
  return null;
}

/**
 * Prefer nginx `X-Real-IP` ($remote_addr). Fall back to the first public
 * address in `X-Forwarded-For` only when the real-ip header is missing or private.
 */
export function clientIp(realIp: string | null | undefined, forwardedFor: string | null | undefined): string | null {
  return firstPublicIp(realIp) ?? firstPublicIp(forwardedFor);
}

export function decideVisitorMarket(signals: VisitorSignals): VisitorMarket {
  const savedCountry = savedCountryFromCookie(signals.savedCountry);
  if (isCrawler(signals.userAgent)) {
    return {
      country: null,
      prompt: false,
      switcher: false,
      shipsToDetected: false,
      suggestedLocale: null,
      savedCountry: null,
    };
  }

  const country = normalizeCountry(signals.country);
  const suggestedLocale = suggestEnabledLocale(signals.acceptLanguage);
  const hidden = !country || BALTIC.has(country);
  return {
    country,
    prompt: !hidden && !signals.dismissed,
    switcher: !hidden,
    shipsToDetected: Boolean(country && isShipToCountry(country)),
    suggestedLocale,
    savedCountry,
  };
}

export function swapLocalePath(pathname: string, current: string, next: string): string {
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const parts = path.split("/");
  if (parts[1] === current) {
    parts[1] = next;
    const joined = parts.join("/");
    return joined === "" ? `/${next}` : joined;
  }
  return `/${next}${path === "/" ? "" : path}`;
}

function writeCookie(name: string, value: string) {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
}

export function writeMarketCountry(country: CountryCode) {
  writeCookie(MARKET_COUNTRY_COOKIE, country);
}

export function writeMarketDismissed() {
  writeCookie(MARKET_DISMISSED_COOKIE, "1");
}

const EMPTY_MARKET: VisitorMarket = {
  country: null,
  prompt: false,
  switcher: false,
  shipsToDetected: false,
  suggestedLocale: null,
  savedCountry: null,
};

export function hiddenMarket(): VisitorMarket {
  return EMPTY_MARKET;
}
