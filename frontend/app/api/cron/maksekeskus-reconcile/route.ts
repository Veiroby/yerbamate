import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyAndCompleteMaksekeskusOrder } from "@/lib/maksekeskus-order";
import {
  maksekeskusReconcileCutoff,
  maksekeskusReconcileWhere,
  resolveMaksekeskusReconcileHours,
} from "@/lib/maksekeskus-reconcile";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Safety net for missed Makecommerce callbacks.
 *
 * GET /api/cron/maksekeskus-reconcile
 * Auth: `Authorization: Bearer $CRON_SECRET` or `?secret=$CRON_SECRET`
 * Optional: `hours` (default 48, max 168). Only REQUIRES_PAYMENT Maksekeskus
 * orders created inside that window are checked. Completed payments are marked
 * PAID via verifyAndCompleteMaksekeskusOrder (confirmation email included).
 * Already-paid or hand-updated orders are not modified. Skips entirely when
 * CRON_SECRET is unset.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    console.error("[cron/maksekeskus-reconcile] CRON_SECRET not set — skipping");
    return NextResponse.json({
      ok: true,
      skipped: true,
      reason: "CRON_SECRET not set",
    });
  }

  if (!cronSecretMatches(request, secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const hours = resolveMaksekeskusReconcileHours(url.searchParams.get("hours"));
  const cutoff = maksekeskusReconcileCutoff(new Date(), hours);

  const orders = await prisma.order.findMany({
    where: maksekeskusReconcileWhere(cutoff),
    select: { id: true, status: true },
    orderBy: { createdAt: "asc" },
  });

  let paid = 0;
  let pending = 0;
  let skipped = 0;

  for (const order of orders) {
    if (order.status !== "REQUIRES_PAYMENT") {
      skipped++;
      continue;
    }

    const result = await verifyAndCompleteMaksekeskusOrder(order.id);
    if (result === "paid") paid++;
    else if (result === "pending") pending++;
    else skipped++;
  }

  return NextResponse.json({
    ok: true,
    windowHours: hours,
    checked: orders.length,
    paid,
    pending,
    skipped,
  });
}

function cronSecretMatches(request: Request, secret: string): boolean {
  const header = request.headers.get("authorization");
  const bearer = header?.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
  const querySecret = new URL(request.url).searchParams.get("secret")?.trim() ?? "";
  return timingSafeStringEqual(bearer, secret) || timingSafeStringEqual(querySecret, secret);
}

function timingSafeStringEqual(left: string, right: string): boolean {
  if (!left || !right) return false;
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
