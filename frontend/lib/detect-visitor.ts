/**
 * Server-side visitor country for the storefront.
 *
 * Self-hosted behind nginx. There is no Vercel `x-vercel-ip-country` header.
 *
 * 1. Country header, when nginx sets it (preferred — a fresh GeoIP2 database):
 *
 *    geoip2 /var/lib/GeoIP/GeoLite2-Country.mmdb {
 *      auto_reload 60m;
 *      $geoip2_country_code country iso_code;
 *    }
 *
 *    proxy_set_header X-Country-Code $geoip2_country_code;
 *    proxy_set_header X-Real-IP $remote_addr;
 *    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
 *    proxy_set_header Host $host;
 *    proxy_set_header X-Forwarded-Proto $scheme;
 *
 *    `proxy_set_header` overwrites any client-supplied value. No env var is required.
 *    `X-GeoIP-Country` is also accepted.
 *
 * 2. If those headers are missing, geoip-lite looks up X-Real-IP (then the first
 *    public address in X-Forwarded-For). The package ships an offline GeoLite
 *    snapshot, so this works with no MaxMind key. It is older than a nginx
 *    GeoIP2 database. Refresh it on the server, from frontend/, with a free
 *    MaxMind license key:
 *
 *    npx --prefix node_modules/geoip-lite npm run updatedb -- license_key=YOUR_KEY
 *
 * Accept-Language is only a language suggestion. Crawlers get no prompt and no
 * redirect. LV, EE, LT, and an unknown country get nothing new.
 * `?yt_country=DE` is honoured only by `next dev` (see proxy.ts), never in production.
 */
import "server-only";
import { cookies, headers } from "next/headers";
import {
  clientIp,
  decideVisitorMarket,
  hiddenMarket,
  MARKET_COUNTRY_COOKIE,
  MARKET_DISMISSED_COOKIE,
  normalizeCountry,
  type VisitorMarket,
} from "./store-market";

type GeoModule = {
  lookup: (ip: string) => { country?: string } | null;
};

let lookupFn: ((ip: string) => string | null) | null | undefined;

async function lookupCountry(ip: string): Promise<string | null> {
  try {
    if (lookupFn === undefined) {
      const mod = (await import("geoip-lite")) as GeoModule;
      lookupFn = (value) => normalizeCountry(mod.lookup(value)?.country ?? null);
    }
    return lookupFn ? lookupFn(ip) : null;
  } catch (error) {
    lookupFn = null;
    console.error("[visitor-geo] geoip-lite unavailable", error);
    return null;
  }
}

function countryFromRequestHeaders(source: { get(name: string): string | null }): string | null {
  return normalizeCountry(source.get("x-country-code")) ?? normalizeCountry(source.get("x-geoip-country"));
}

export async function detectVisitorMarket(): Promise<VisitorMarket> {
  try {
    const headerList = await headers();
    const cookieStore = await cookies();
    const fromHeader = countryFromRequestHeaders(headerList);
    const ip = clientIp(headerList.get("x-real-ip"), headerList.get("x-forwarded-for"));
    const fromIp = fromHeader || !ip ? null : await lookupCountry(ip);
    return decideVisitorMarket({
      country: fromHeader ?? fromIp,
      acceptLanguage: headerList.get("accept-language"),
      userAgent: headerList.get("user-agent"),
      dismissed: cookieStore.get(MARKET_DISMISSED_COOKIE)?.value === "1",
      savedCountry: cookieStore.get(MARKET_COUNTRY_COOKIE)?.value ?? null,
    });
  } catch (error) {
    console.error("[visitor-geo]", error);
    return hiddenMarket();
  }
}
