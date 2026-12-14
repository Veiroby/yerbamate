"use client";

import { useEffect, useRef } from "react";
import {
  buildBeginCheckoutEvent,
  buildViewItemEvent,
  GA_CONSENT_EVENT,
  gaMeasurementId,
  readAnalyticsGranted,
  trackGaEvent,
} from "@/lib/ga4";

export function Ga4ViewItem({
  itemId,
  itemName,
  price,
  currency,
  category,
}: {
  itemId: string;
  itemName: string;
  price: number;
  currency: string;
  category?: string | null;
}) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    trackGaEvent(
      "view_item",
      buildViewItemEvent({ itemId, itemName, price, currency, category }),
    );
  }, [itemId, itemName, price, currency, category]);

  return null;
}

export function Ga4BeginCheckout({
  currency,
  value,
  coupon,
  fingerprint,
  items,
}: {
  currency: string;
  value: number;
  coupon?: string | null;
  fingerprint: string;
  items: Array<{
    itemId: string;
    itemName: string;
    price: number;
    quantity: number;
  }>;
}) {
  const payload = JSON.stringify({ currency, value, coupon, items });

  useEffect(() => {
    const storageKey = `ga4_begin_checkout:${fingerprint}`;
    try {
      if (sessionStorage.getItem(storageKey) === "1") return;
      sessionStorage.setItem(storageKey, "1");
    } catch {
      // Private mode can reject sessionStorage. Still send the hit once per mount.
    }
    const parsed = JSON.parse(payload) as {
      currency: string;
      value: number;
      coupon?: string | null;
      items: Array<{ itemId: string; itemName: string; price: number; quantity: number }>;
    };
    trackGaEvent("begin_checkout", buildBeginCheckoutEvent(parsed));
  }, [fingerprint, payload]);

  return null;
}

type PurchaseProps = {
  orderNumber?: string | null;
  stripeSessionId?: string | null;
  purchaseToken?: string | null;
  transactionId?: string | null;
};

/**
 * Claims the purchase server-side (one row per order) and then sends GA4
 * purchase. Calling this twice, or refreshing the success URL, does not
 * send a second hit.
 */
export function Ga4PurchaseTracker(props: PurchaseProps) {
  const orderNumber = props.orderNumber?.trim() || "";
  const stripeSessionId = props.stripeSessionId?.trim() || "";
  const purchaseToken = props.purchaseToken?.trim() || "";
  const transactionId = props.transactionId?.trim() || "";
  const claimed = useRef(false);

  useEffect(() => {
    if (!gaMeasurementId()) return;
    if (!orderNumber && !stripeSessionId) return;

    let cancelled = false;
    let attempts = 0;
    let timer = 0;

    const send = async () => {
      if (cancelled || claimed.current) return;
      if (!readAnalyticsGranted(window.location.pathname)) return;

      let response: Response;
      try {
        response = await fetch("/api/analytics/ga4-purchase", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            orderNumber: orderNumber || undefined,
            stripeSessionId: stripeSessionId || undefined,
            purchaseToken: purchaseToken || undefined,
            transactionId: transactionId || undefined,
          }),
        });
      } catch {
        schedule();
        return;
      }

      const data = (await response.json().catch(() => ({}))) as {
        event?: Record<string, unknown>;
        pending?: boolean;
        alreadySent?: boolean;
      };
      if (data.event) {
        if (claimed.current) return;
        claimed.current = true;
        trackGaEvent("purchase", data.event);
        return;
      }
      if (cancelled) return;
      if (data.alreadySent) {
        claimed.current = true;
        return;
      }
      if (data.pending || response.status === 429 || response.status >= 500) schedule();
    };

    const schedule = () => {
      if (cancelled || attempts >= 6) return;
      attempts += 1;
      timer = window.setTimeout(() => {
        void send();
      }, attempts * 1000);
    };

    const onConsent = () => {
      void send();
    };

    void send();
    window.addEventListener(GA_CONSENT_EVENT, onConsent);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener(GA_CONSENT_EVENT, onConsent);
    };
  }, [orderNumber, stripeSessionId, purchaseToken, transactionId]);

  return null;
}
