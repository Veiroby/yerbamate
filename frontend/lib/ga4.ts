/**
 * Client-safe GA4 helpers. Consent Mode v2 is applied in the bootstrap
 * snippet before any hit, using the same localStorage key as the cookie banner.
 */

export const GA_CONSENT_STORAGE_KEY = "yerbatea_cookie_consent";
export const GA_CONSENT_EVENT = "yerbatea-ga-consent";
export const GA_READY_EVENT = "ga-configured";

export const GA4_PURCHASE_PAID_STATUSES = ["PAID", "PROCESSING", "SHIPPED"] as const;

const MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]+$/;

export type Ga4Item = {
  item_id: string;
  item_name: string;
  price: number;
  quantity: number;
  index: number;
  item_category?: string;
};

export type Ga4EcommerceEvent = {
  currency: string;
  value: number;
  items: Ga4Item[];
  coupon?: string;
};

export type Ga4PurchaseEvent = Ga4EcommerceEvent & {
  transaction_id: string;
  tax: number;
  shipping: number;
};

export type Ga4PurchaseItemInput = {
  productId?: string | null;
  name?: string | null;
  unitPrice: number;
  quantity: number;
  category?: string | null;
};

export type Ga4PurchaseInput = {
  orderNumber: string;
  total: number;
  currency?: string | null;
  tax?: number | null;
  shipping?: number | null;
  coupon?: string | null;
  items: Ga4PurchaseItemInput[];
};

type ConsentState = "granted" | "denied";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    __gaConfigured?: boolean;
  }
}

export function gaMeasurementId(): string | null {
  const raw = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? "";
  return MEASUREMENT_ID_PATTERN.test(raw) ? raw : null;
}

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

export function ga4Currency(currency: string | null | undefined): string {
  const code = currency?.trim().toUpperCase() ?? "";
  return /^[A-Z]{3}$/.test(code) ? code : "EUR";
}

/** Storefront shows the banner. /tg and /admin hide it, so an unset choice must not block hits there. */
export function isConsentBannerHidden(pathname: string): boolean {
  return pathname === "/tg" || pathname.startsWith("/tg/") || pathname === "/admin" || pathname.startsWith("/admin/");
}

export function analyticsStorageGranted(stored: string | null, pathname: string): boolean {
  if (stored === "accepted") return true;
  if (stored === "rejected") return false;
  return isConsentBannerHidden(pathname);
}

export function ga4PurchaseDecision(input: {
  status: string;
  stripePaid?: boolean;
}): "send" | "pending" | "skip" {
  if (input.status === "CANCELLED" || input.status === "REFUNDED") return "skip";
  if (
    (GA4_PURCHASE_PAID_STATUSES as readonly string[]).includes(input.status) ||
    input.stripePaid === true
  ) {
    return "send";
  }
  if (input.status === "REQUIRES_PAYMENT" || input.status === "PENDING") return "pending";
  return "skip";
}

/** Stable primary key so a paid order can claim the GA4 purchase hit once. */
export function ga4PurchaseClaimId(orderId: string): string {
  return `ga4purchase_${orderId}`;
}

function toItem(
  item: {
    id: string;
    name: string;
    price: number;
    quantity: number;
    category?: string | null;
  },
  index: number,
): Ga4Item {
  const gaItem: Ga4Item = {
    item_id: item.id,
    item_name: item.name,
    price: roundMoney(item.price),
    quantity: item.quantity > 0 ? Math.round(item.quantity) : 1,
    index,
  };
  if (item.category) gaItem.item_category = item.category;
  return gaItem;
}

export function buildViewItemEvent(input: {
  itemId: string;
  itemName: string;
  price: number;
  currency?: string | null;
  category?: string | null;
}): Ga4EcommerceEvent {
  const price = roundMoney(input.price);
  return {
    currency: ga4Currency(input.currency),
    value: price,
    items: [
      toItem(
        {
          id: input.itemId,
          name: input.itemName,
          price,
          quantity: 1,
          category: input.category,
        },
        0,
      ),
    ],
  };
}

export function buildAddToCartEvent(input: {
  itemId: string;
  itemName: string;
  unitPrice: number;
  quantity: number;
  currency?: string | null;
}): Ga4EcommerceEvent {
  const quantity = input.quantity > 0 ? Math.round(input.quantity) : 1;
  const unitPrice = roundMoney(input.unitPrice);
  return {
    currency: ga4Currency(input.currency),
    value: roundMoney(unitPrice * quantity),
    items: [toItem({ id: input.itemId, name: input.itemName, price: unitPrice, quantity }, 0)],
  };
}

export function buildBeginCheckoutEvent(input: {
  currency?: string | null;
  value: number;
  coupon?: string | null;
  items: Array<{
    itemId: string;
    itemName: string;
    price: number;
    quantity: number;
  }>;
}): Ga4EcommerceEvent {
  const event: Ga4EcommerceEvent = {
    currency: ga4Currency(input.currency),
    value: roundMoney(input.value),
    items: input.items.map((item, index) =>
      toItem(
        {
          id: item.itemId,
          name: item.itemName,
          price: item.price,
          quantity: item.quantity,
        },
        index,
      ),
    ),
  };
  const coupon = input.coupon?.trim();
  if (coupon) event.coupon = coupon;
  return event;
}

export function buildPurchaseEvent(input: Ga4PurchaseInput): Ga4PurchaseEvent {
  const event: Ga4PurchaseEvent = {
    transaction_id: input.orderNumber,
    currency: ga4Currency(input.currency),
    value: roundMoney(input.total),
    tax: roundMoney(input.tax ?? 0),
    shipping: roundMoney(input.shipping ?? 0),
    items: input.items.map((item, index) =>
      toItem(
        {
          id: item.productId?.trim() || `item-${index + 1}`,
          name: item.name?.trim() || "Item",
          price: item.unitPrice,
          quantity: item.quantity,
          category: item.category,
        },
        index,
      ),
    ),
  };
  const coupon = input.coupon?.trim();
  if (coupon) event.coupon = coupon;
  return event;
}

export function ga4BootstrapSource(measurementId: string): string {
  const id = JSON.stringify(measurementId);
  const storageKey = JSON.stringify(GA_CONSENT_STORAGE_KEY);
  const readyEvent = JSON.stringify(GA_READY_EVENT);
  return `
window.dataLayer = window.dataLayer || [];
window.gtag = window.gtag || function gtag(){window.dataLayer.push(arguments);};
(function () {
  var stored = null;
  try { stored = localStorage.getItem(${storageKey}); } catch (e) {}
  var path = location.pathname || "";
  var bannerHidden = path === "/tg" || path.indexOf("/tg/") === 0 || path === "/admin" || path.indexOf("/admin/") === 0;
  var granted = stored === "accepted" || (stored !== "rejected" && bannerHidden);
  var state = granted ? "granted" : "denied";
  window.gtag("consent", "default", {
    ad_storage: state,
    ad_user_data: state,
    ad_personalization: state,
    analytics_storage: state,
    wait_for_update: 500
  });
  window.gtag("js", new Date());
  window.gtag("config", ${id}, { send_page_view: false });
  window.__gaConfigured = true;
  window.dispatchEvent(new Event(${readyEvent}));
})();
`.trim();
}

function onGaReady(send: () => void) {
  if (typeof window === "undefined") return;
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    window.removeEventListener(GA_READY_EVENT, run);
    send();
  };
  window.addEventListener(GA_READY_EVENT, run);
  if (window.__gaConfigured) run();
}

export function readAnalyticsGranted(pathname: string): boolean {
  if (typeof window === "undefined") return false;
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(GA_CONSENT_STORAGE_KEY);
  } catch {
    stored = null;
  }
  return analyticsStorageGranted(stored, pathname);
}

export function updateAnalyticsConsent(granted: boolean) {
  if (typeof window === "undefined") return;
  const state: ConsentState = granted ? "granted" : "denied";
  const apply = () => {
    window.gtag?.("consent", "update", {
      ad_storage: state,
      ad_user_data: state,
      ad_personalization: state,
      analytics_storage: state,
    });
    window.dispatchEvent(new Event(GA_CONSENT_EVENT));
  };
  onGaReady(apply);
}

export function trackGaEvent(name: string, params: Record<string, unknown>) {
  const id = gaMeasurementId();
  if (!id || typeof window === "undefined") return;
  onGaReady(() => {
    window.gtag?.("event", name, { ...params, send_to: id });
  });
}

export function trackPageView() {
  if (typeof window === "undefined") return;
  trackGaEvent("page_view", {
    page_location: window.location.href,
    page_path: `${window.location.pathname}${window.location.search}`,
    page_title: document.title,
  });
}
