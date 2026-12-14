/** Carts older than this are not emailed by the automatic cron. */
export const ABANDONED_CART_MAX_AGE_HOURS_DEFAULT = 72;

export function abandonedCartMaxAgeHours(
  env: Record<string, string | undefined> = process.env,
): number {
  const raw = Number(env.ABANDONED_CART_MAX_AGE_HOURS ?? String(ABANDONED_CART_MAX_AGE_HOURS_DEFAULT));
  if (!Number.isFinite(raw) || raw <= 0) return ABANDONED_CART_MAX_AGE_HOURS_DEFAULT;
  return raw;
}

/** Idle long enough to remind, and still inside the max-age window. */
export function isWithinAbandonedCartWindow(
  lastActivityAt: Date,
  now: Date,
  options: { minIdleMs: number; maxAgeHours: number },
): boolean {
  const ageMs = now.getTime() - lastActivityAt.getTime();
  const maxAgeMs = options.maxAgeHours * 60 * 60 * 1000;
  return ageMs >= options.minIdleMs && ageMs <= maxAgeMs;
}

/**
 * True when this address already placed an order after the cart was last updated.
 * Those carts are not reminders; the purchase already happened.
 */
export function orderFollowsCartUpdate(
  cartUpdatedAt: Date,
  email: string | null | undefined,
  orders: { email: string; createdAt: Date }[],
): boolean {
  const needle = email?.trim().toLowerCase();
  if (!needle) return false;
  const updated = cartUpdatedAt.getTime();
  return orders.some(
    (order) =>
      order.email.trim().toLowerCase() === needle && order.createdAt.getTime() > updated,
  );
}
