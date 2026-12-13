/** Default lookback. Older REQUIRES_PAYMENT orders were fulfilled by hand. */
export const MAKSEKESKUS_RECONCILE_DEFAULT_HOURS = 48;
/** Hard cap so a query param cannot scan (and email) more than a week. */
export const MAKSEKESKUS_RECONCILE_MAX_HOURS = 7 * 24;

/**
 * `hours` query param. Missing or invalid values use 48 hours.
 * Values above 7 days are clamped.
 */
export function resolveMaksekeskusReconcileHours(
  raw: string | null | undefined,
): number {
  if (raw == null || raw.trim() === "") return MAKSEKESKUS_RECONCILE_DEFAULT_HOURS;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return MAKSEKESKUS_RECONCILE_DEFAULT_HOURS;
  }
  return Math.min(parsed, MAKSEKESKUS_RECONCILE_MAX_HOURS);
}

export function maksekeskusReconcileCutoff(now: Date, hours: number): Date {
  return new Date(now.getTime() - hours * 60 * 60 * 1000);
}

/**
 * Only unpaid Maksekeskus orders inside the window.
 * Any other status is excluded so a hand-updated order is never emailed.
 */
export function maksekeskusReconcileWhere(cutoff: Date) {
  return {
    status: "REQUIRES_PAYMENT" as const,
    paymentMethod: "MAKSEKESKUS" as const,
    createdAt: { gte: cutoff },
    maksekeskusTransactionId: { not: null },
  };
}
