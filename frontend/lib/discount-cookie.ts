/** Browser cookie that carries a code this visitor just won or was issued. */
export const DISCOUNT_COOKIE = "yt_discount";

export const REMEMBERED_DISCOUNT_KEY = "yerbatea.discountCode";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export function normaliseDiscountCode(value: string | null | undefined): string | null {
  const code = value?.trim().toUpperCase() ?? "";
  return code || null;
}

/** Readable cookie so cart and checkout can apply the code without asking again. */
export function rememberDiscountCode(code: string) {
  const normalised = normaliseDiscountCode(code);
  if (!normalised || typeof window === "undefined") return;
  try {
    localStorage.setItem(REMEMBERED_DISCOUNT_KEY, normalised);
  } catch {
    /* private mode */
  }
  document.cookie = `${DISCOUNT_COOKIE}=${encodeURIComponent(normalised)}; Path=/; Max-Age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax`;
}

export function readRememberedDiscountCode(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return normaliseDiscountCode(localStorage.getItem(REMEMBERED_DISCOUNT_KEY));
  } catch {
    return null;
  }
}

export function forgetRememberedDiscountCode() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(REMEMBERED_DISCOUNT_KEY);
  } catch {
    /* private mode */
  }
  document.cookie = `${DISCOUNT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}
