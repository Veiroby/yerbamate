import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { DISCOUNT_COOKIE } from "@/lib/discount-cookie";
import { quoteCartDiscount } from "@/lib/discount-redemption";
import type { CheckoutLine } from "@/lib/discount-quote";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { code, subtotal, locale } = body as {
      code?: string;
      subtotal?: number;
      locale?: string;
    };

    if (!code?.trim()) {
      return NextResponse.json({ error: "Discount code is required" }, { status: 400 });
    }

    const sessionId = (await cookies()).get("cart_session_id")?.value;
    let lines: CheckoutLine[] = [];
    let cartSubtotal = typeof subtotal === "number" && Number.isFinite(subtotal) ? subtotal : 0;

    if (sessionId) {
      const cart = await prisma.cart.findUnique({
        where: { sessionId },
        include: {
          items: { include: { product: { select: { isPreorder: true } } } },
        },
      });
      if (cart && cart.items.length > 0) {
        lines = cart.items.map((item) => ({
          unitPrice: Number(item.unitPrice),
          quantity: item.quantity,
          isPreorder: Boolean(item.product?.isPreorder),
        }));
        cartSubtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
      }
    }

    const quote = await quoteCartDiscount({
      code,
      lines,
      subtotal: cartSubtotal,
      locale: locale === "lv" || locale === "en" ? locale : "en",
    });
    if ("error" in quote) {
      return NextResponse.json({ error: quote.error }, { status: 400 });
    }

    return NextResponse.json({
      valid: true,
      code: quote.code,
      type: quote.type,
      value: quote.value,
      discountAmount: quote.discountAmount,
      freeShipping: quote.freeShipping,
    });
  } catch (error) {
    console.error("Error validating discount code:", error);
    return NextResponse.json({ error: "Failed to validate discount code" }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(DISCOUNT_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}
