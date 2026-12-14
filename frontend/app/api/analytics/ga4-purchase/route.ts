import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  buildPurchaseEvent,
  ga4PurchaseClaimId,
  ga4PurchaseDecision,
  type Ga4PurchaseEvent,
} from "@/lib/ga4";
import { ga4PurchaseTokenMatches } from "@/lib/ga4-purchase-token";
import { checkRateLimit, getRateLimitKey } from "@/lib/rate-limit";
import { stripe } from "@/lib/stripe";

export const dynamic = "force-dynamic";

type OrderWithItems = NonNullable<Awaited<ReturnType<typeof loadOrder>>>;

async function loadOrder(where: { id: string } | { orderNumber: string }) {
  return prisma.order.findUnique({
    where,
    include: {
      items: {
        orderBy: { id: "asc" },
        include: { product: { select: { name: true } } },
      },
    },
  });
}

function purchaseEvent(order: OrderWithItems): Ga4PurchaseEvent {
  return buildPurchaseEvent({
    orderNumber: order.orderNumber,
    total: Number(order.total),
    currency: order.currency,
    tax: Number(order.tax),
    shipping: Number(order.shippingCost),
    coupon: order.discountCode,
    items: order.items.map((item) => ({
      productId: item.productId,
      name: item.product?.name,
      unitPrice: Number(item.unitPrice),
      quantity: item.quantity,
    })),
  });
}

function isUniqueConstraint(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "P2002"
  );
}

async function claimPurchase(order: OrderWithItems): Promise<
  | { event: Ga4PurchaseEvent }
  | { alreadySent: true }
  | { error: "failed" }
> {
  const event = purchaseEvent(order);
  try {
    await prisma.analyticsEvent.create({
      data: {
        id: ga4PurchaseClaimId(order.id),
        eventName: "ga4_purchase",
        sessionId: order.sessionId,
        userId: order.userId,
        payload: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          transaction_id: event.transaction_id,
          value: event.value,
          currency: event.currency,
        },
      },
    });
  } catch (err) {
    if (isUniqueConstraint(err)) return { alreadySent: true };
    console.error("[ga4] purchase claim failed", err);
    return { error: "failed" };
  }
  return { event };
}

export async function POST(request: Request) {
  const { allowed, retryAfterMs } = checkRateLimit(
    getRateLimitKey(request, "ga4-purchase"),
    30,
    60 * 1000,
  );
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(Math.ceil(retryAfterMs / 1000)) } },
    );
  }

  const body = await request.json().catch(() => null);
  const orderNumber = typeof body?.orderNumber === "string" ? body.orderNumber.trim() : "";
  const stripeSessionId =
    typeof body?.stripeSessionId === "string" ? body.stripeSessionId.trim() : "";
  const purchaseToken = typeof body?.purchaseToken === "string" ? body.purchaseToken.trim() : "";
  const transactionId =
    typeof body?.transactionId === "string" ? body.transactionId.trim() : "";

  if (orderNumber.length > 64 || stripeSessionId.length > 255 || purchaseToken.length > 200) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (stripeSessionId) {
    if (!stripeSessionId.startsWith("cs_") || !process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    try {
      const session = await stripe.checkout.sessions.retrieve(stripeSessionId);
      const orderId = session.metadata?.orderId;
      if (!orderId) return NextResponse.json({ error: "Not found" }, { status: 404 });
      const order = await loadOrder({ id: orderId });
      if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
      if (orderNumber && order.orderNumber !== orderNumber) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      const decision = ga4PurchaseDecision({
        status: order.status,
        stripePaid: session.payment_status === "paid",
      });
      if (decision === "pending") return NextResponse.json({ pending: true });
      if (decision === "skip") return NextResponse.json({ skipped: true });
      const claimed = await claimPurchase(order);
      if ("error" in claimed) {
        return NextResponse.json({ error: "Failed" }, { status: 500 });
      }
      return NextResponse.json(claimed);
    } catch (err) {
      console.error("[ga4] stripe session lookup failed", err);
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
  }

  if (!orderNumber) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const order = await loadOrder({ orderNumber });
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const tokenOk = ga4PurchaseTokenMatches(order.orderNumber, purchaseToken);
  const transactionOk = Boolean(
    transactionId &&
      order.maksekeskusTransactionId &&
      transactionId === order.maksekeskusTransactionId,
  );
  if (!tokenOk && !transactionOk) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const decision = ga4PurchaseDecision({ status: order.status });
  if (decision === "pending") return NextResponse.json({ pending: true });
  if (decision === "skip") return NextResponse.json({ skipped: true });

  const claimed = await claimPurchase(order);
  if ("error" in claimed) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
  return NextResponse.json(claimed);
}
