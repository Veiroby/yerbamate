/** localStorage flags for the storefront spin-to-win popup. */
export const SPIN_POPUP_DISMISSED_KEY = "yerbatea.spinPopup.dismissed";
export const SPIN_POPUP_COMPLETED_KEY = "yerbatea.spinPopup.completed";

/** First-visit auto-open delay. Header clicks open immediately. */
export const SPIN_POPUP_OPEN_DELAY_MS = 2500;

const EXCLUDED_PAGES = new Set(["checkout", "cart", "spin"]);

/**
 * Auto-open is for storefront browsing only.
 * Skips checkout, cart, the shareable /spin page, admin, and the Telegram app.
 */
export function isSpinPopupExcludedPath(pathname: string): boolean {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) return false;
  if (parts[0] === "admin" || parts[0] === "tg") return true;
  const page = parts[0] === "lv" || parts[0] === "en" ? parts[1] : parts[0];
  return page != null && EXCLUDED_PAGES.has(page);
}
