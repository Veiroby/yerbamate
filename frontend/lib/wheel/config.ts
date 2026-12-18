/**
 * Owner-approved defaults for the spin-to-win wheel.
 * Change these in one place; checkout, emails, and the rules block read them.
 */

/** Wheel discount and free-shipping codes expire this many days after the spin. */
export const WHEEL_CODE_VALID_DAYS = 14;

/**
 * When false, every checkout discount prices only regular in-stock lines.
 * A cart that contains only pre-order items cannot use the code.
 * Free shipping is withheld on a pre-order-only cart. On a mixed cart it
 * still covers the whole shipment, because shipping is not split per line.
 */
export const WHEEL_CODES_APPLY_TO_PREORDER = false;

/** A wheel code can be redeemed only with the email address that spun. */
export const WHEEL_BIND_CODE_TO_EMAIL = true;

/**
 * Empty physical prize pools.
 * A gourd win with no in-stock gourd becomes a free tea.
 * If the tea pool is empty as well, the win becomes 20% off.
 * A tea win with an empty tea pool becomes 20% off (it is not upgraded to a gourd).
 */
export const WHEEL_EMPTY_POOL_FALLBACK = "tea-then-off20" as const;

/** Shop inbox for prize replies (name, phone, parcel locker). */
export const WHEEL_PRIZE_REPLY_TO = "yerbatealatvia@gmail.com";

export const WHEEL_SPIN_RATE_LIMIT = 10;
export const WHEEL_SPIN_RATE_WINDOW_MS = 10 * 60 * 1000;
