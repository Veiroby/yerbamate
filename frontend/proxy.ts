import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { DEFAULT_LOCALE, isValidLocale } from "./lib/locale";
import { countryFromDevPreview } from "./lib/store-market";

/**
 * Locale prefix only. Country is never used to redirect — including crawlers.
 * `?yt_country=DE` is a next-dev preview and is ignored when NODE_ENV is production.
 */
function nextWithCountryPreview(request: NextRequest) {
  const preview = countryFromDevPreview(request.nextUrl.searchParams.get("yt_country"), process.env.NODE_ENV);
  if (!preview) return NextResponse.next();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-country-code", preview);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

function redirectToLocale(request: NextRequest, pathname: string) {
  const url = new URL(pathname, request.url);
  const preview = countryFromDevPreview(request.nextUrl.searchParams.get("yt_country"), process.env.NODE_ENV);
  if (preview) url.searchParams.set("yt_country", preview);
  return NextResponse.redirect(url, 302);
}

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Skip API, admin, Telegram Mini App, and static
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/tg") ||
    pathname.startsWith("/_next") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const segments = pathname.split("/").filter(Boolean);
  const first = segments[0];

  if (pathname === "/") {
    return redirectToLocale(request, `/${DEFAULT_LOCALE}`);
  }

  if (isValidLocale(first)) {
    const res = nextWithCountryPreview(request);
    res.cookies.set("NEXT_LOCALE", first, { path: "/", maxAge: 60 * 60 * 24 * 365 });
    return res;
  }

  // e.g. /products -> /lv/products
  return redirectToLocale(request, `/${DEFAULT_LOCALE}${pathname}`);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
