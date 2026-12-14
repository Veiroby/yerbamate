import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { EU_COUNTRIES } from "./locale-data";
import { LOCALES } from "./locale";
import {
  clientIp,
  countryFromDevPreview,
  countryLabel,
  decideVisitorMarket,
  enabledStoreLanguages,
  headlineCountryName,
  isCrawler,
  lvShipToName,
  normalizeCountry,
  STORE_LANGUAGE_CATALOG,
  suggestEnabledLocale,
  swapLocalePath,
} from "./store-market";

const require = createRequire(import.meta.url);

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";
const GOOGLEBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";

describe("visitor country", () => {
  it("normalizes a country header and rejects unknown codes", () => {
    expect(normalizeCountry("de")).toBe("DE");
    expect(normalizeCountry("DE, US")).toBe("DE");
    expect(normalizeCountry("XX")).toBeNull();
    expect(normalizeCountry("T1")).toBeNull();
    expect(normalizeCountry("Germany")).toBeNull();
    expect(normalizeCountry(null)).toBeNull();
  });

  it("prefers a public X-Real-IP over X-Forwarded-For", () => {
    expect(clientIp("85.214.132.117", "8.8.8.8")).toBe("85.214.132.117");
    expect(clientIp("127.0.0.1", "10.0.0.8, 85.214.132.117")).toBe("85.214.132.117");
    expect(clientIp("::ffff:85.214.132.117", null)).toBe("85.214.132.117");
    expect(clientIp("192.168.1.4", "10.1.1.1")).toBeNull();
  });

  it("shows the picker only outside Latvia, Estonia and Lithuania", () => {
    const base = { acceptLanguage: "de-DE,de;q=0.9,en;q=0.8", userAgent: CHROME, dismissed: false, savedCountry: null };
    expect(decideVisitorMarket({ ...base, country: "DE" })).toMatchObject({
      country: "DE",
      prompt: true,
      switcher: true,
      shipsToDetected: true,
      suggestedLocale: "en",
    });
    for (const country of ["LV", "EE", "LT", null]) {
      expect(decideVisitorMarket({ ...base, country })).toMatchObject({ prompt: false, switcher: false });
    }
  });

  it("keeps a dismissed visitor on the switcher without opening the modal", () => {
    expect(
      decideVisitorMarket({
        country: "DE",
        acceptLanguage: "en",
        userAgent: CHROME,
        dismissed: true,
        savedCountry: "DE",
      }),
    ).toMatchObject({ prompt: false, switcher: true, savedCountry: "DE", country: "DE" });
  });

  it("does not prompt crawlers and does not put a country in their result", () => {
    expect(isCrawler(GOOGLEBOT)).toBe(true);
    expect(isCrawler(CHROME)).toBe(false);
    expect(isCrawler(null)).toBe(false);
    expect(
      decideVisitorMarket({
        country: "DE",
        acceptLanguage: "en",
        userAgent: GOOGLEBOT,
        dismissed: false,
        savedCountry: "FR",
      }),
    ).toEqual({
      country: null,
      prompt: false,
      switcher: false,
      shipsToDetected: false,
      suggestedLocale: null,
      savedCountry: null,
    });
  });

  it("names a country we do not ship to without treating it as a delivery country", () => {
    expect(
      decideVisitorMarket({
        country: "US",
        acceptLanguage: "en-US,en;q=0.9",
        userAgent: CHROME,
        dismissed: false,
        savedCountry: null,
      }),
    ).toMatchObject({ prompt: true, switcher: true, shipsToDetected: false, country: "US" });
  });

  it("suggests a live language from Accept-Language and ignores ones we have not added", () => {
    expect(suggestEnabledLocale("de-DE,de;q=0.9,en-US;q=0.8")).toBe("en");
    expect(suggestEnabledLocale("lv-LV,lv;q=0.9,en;q=0.5")).toBe("lv");
    expect(suggestEnabledLocale("fi,sv;q=0.8,de;q=0.5")).toBeNull();
    expect(suggestEnabledLocale(null)).toBeNull();
  });

  it("ignores the dev country query in production", () => {
    expect(countryFromDevPreview("de", "development")).toBe("DE");
    expect(countryFromDevPreview("de", "production")).toBeNull();
    expect(countryFromDevPreview("XX", "development")).toBeNull();
  });

  it("localizes Germany for the headline", () => {
    expect(countryLabel("DE", "en")).toBe("Germany");
    expect(headlineCountryName("DE", "en")).toBe("Germany");
    expect(headlineCountryName("DE", "lv")).toBe("Vāciju");
    expect(lvShipToName("FR")).toBe("Franciju");
    for (const country of EU_COUNTRIES) {
      expect(lvShipToName(country.value)).not.toBe(country.value);
    }
  });

  it("lists only live languages and keeps future ones in the catalog", () => {
    expect(enabledStoreLanguages().map((language) => language.code)).toEqual(["lv", "en"]);
    expect(LOCALES).toEqual(["lv", "en"]);
    for (const code of ["fi", "et", "ee", "pl", "de"]) {
      expect(STORE_LANGUAGE_CATALOG[code]?.nativeName).toBeTruthy();
    }
  });

  it("swaps the locale prefix and leaves the rest of the path", () => {
    expect(swapLocalePath("/en/products/yerba", "en", "lv")).toBe("/lv/products/yerba");
    expect(swapLocalePath("/en", "en", "lv")).toBe("/lv");
    expect(swapLocalePath("/en/", "en", "lv")).toBe("/lv/");
  });
});

describe("geoip-lite", () => {
  it("resolves a Berlin address offline and ignores loopback", () => {
    const geoip = require("geoip-lite") as { lookup: (ip: string) => { country?: string } | null };
    expect(geoip.lookup("85.214.132.117")?.country).toBe("DE");
    expect(geoip.lookup("127.0.0.1")).toBeNull();
  });
});
