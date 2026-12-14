"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  GA_CONSENT_EVENT,
  gaMeasurementId,
  readAnalyticsGranted,
  trackPageView,
} from "@/lib/ga4";

/**
 * Sends one page_view per URL. Client-side locale changes do not reload the
 * document, so the initial gtag config (send_page_view: false) is not enough.
 * After the shopper accepts cookies, the same URL is sent again so the hit is
 * not left on a cookieless consent-denied ping.
 */
export function GoogleAnalytics() {
  const pathname = usePathname() || "/";
  const search = useSearchParams();
  const searchKey = search?.toString() ?? "";
  const lastKey = useRef("");

  useEffect(() => {
    if (!gaMeasurementId()) return;

    const send = () => {
      const granted = readAnalyticsGranted(window.location.pathname);
      const key = `${window.location.pathname}${window.location.search}|${granted ? "granted" : "denied"}`;
      if (lastKey.current === key) return;
      lastKey.current = key;
      trackPageView();
    };

    send();
    window.addEventListener(GA_CONSENT_EVENT, send);
    return () => window.removeEventListener(GA_CONSENT_EVENT, send);
  }, [pathname, searchKey]);

  return null;
}
