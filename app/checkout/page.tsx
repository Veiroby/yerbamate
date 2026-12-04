import Link from "next/link";
import Image from "next/image";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { calculateShippingForOrder } from "@/lib/shipping/service";
import { SiteHeader } from "@/app/components/site-header";
import { SiteFooter } from "@/app/components/site-footer";
import { CheckoutForm } from "./checkout-form";
import {
  CheckoutShippingTotal,
  ShippingSelectionProvider,
} from "./shipping-selection";

async function getCartWithItems() {
  const sessionId = (await cookies()).get("cart_session_id")?.value;
  if (!sessionId) return null;

  return prisma.cart.findUnique({
    where: { sessionId },
    include: {
      items: {
        include: {
          product: {
            include: {
              images: { orderBy: { position: "asc" }, take: 1 },
            },
          },
          variant: true,
        },
      },
    },
  });
}

type CheckoutPageProps = {
  searchParams: Promise<{ discountCode?: string }>;
};

export default async function CheckoutPage({ searchParams }: CheckoutPageProps) {
  const { discountCode } = await searchParams;
  const [cart, user] = await Promise.all([getCartWithItems(), getCurrentUser()]);
  const items = cart?.items ?? [];

  const subtotal = items.reduce((sum, item) => {
    const price = item.unitPrice as unknown as number;
    return sum + price * item.quantity;
  }, 0);

  const destination = { country: "LV" };
  const shipping = await calculateShippingForOrder(
    destination,
    cart,
    null,
    subtotal,
  );

  let discountAmount = 0;
  let appliedDiscountCode: string | null = null;

  if (discountCode) {
    const discount = await prisma.discountCode.findUnique({
      where: { code: discountCode.toUpperCase() },
    });

    if (discount && discount.active) {
      const isExpired = discount.expiresAt && new Date(discount.expiresAt) < new Date();
      const isMaxUsed = discount.maxUses && discount.usedCount >= discount.maxUses;
      const meetsMinOrder = !discount.minOrderValue || subtotal >= Number(discount.minOrderValue);

      if (!isExpired && !isMaxUsed && meetsMinOrder) {
        appliedDiscountCode = discount.code;
        if (discount.type === "PERCENTAGE") {
          discountAmount = Math.round((subtotal * Number(discount.value)) / 100 * 100) / 100;
        } else {
          discountAmount = Math.min(Number(discount.value), subtotal);
        }
      }
    }
  }

  const currency = items[0]?.product?.currency ?? "EUR";

  return (
    <div className="min-h-screen bg-zinc-50">
      <SiteHeader user={user ? { isAdmin: user.isAdmin } : null} />
      <main className="mx-auto max-w-4xl px-4 py-10">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Checkout
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Guest checkout is supported. You can create an account later.
            </p>
          </div>
          <Link
            href="/cart"
            className="text-sm font-medium text-zinc-600 hover:text-emerald-700"
          >
            Back to cart
          </Link>
        </header>

        {items.length === 0 ? (
          <div className="rounded-2xl border bg-white p-8 text-center text-sm text-zinc-500">
            Your cart is empty. Add items from the{" "}
            <Link href="/products" className="text-emerald-700 underline">
              shop
            </Link>{" "}
            before checking out.
          </div>
        ) : (
          <ShippingSelectionProvider initialAmount={shipping.amount ?? 0}>
          <div className="grid gap-8 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1.1fr)]">
            <CheckoutForm
              currency={currency}
              subtotal={subtotal}
              discountCode={appliedDiscountCode}
            />

            <section className="space-y-3 rounded-2xl border bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-zinc-900">
                Order summary
              </h2>
              <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="flex flex-1 items-center gap-3">
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-zinc-100 aspect-square">
                        {item.product?.images?.[0] ? (
                          <Image
                            src={item.product.images[0].url}
                            alt={item.product.images[0].altText ?? item.product.name}
                            fill
                            className="object-cover"
                            sizes="40px"
                          />
                        ) : null}
                      </div>
                      <div>
                        <p className="text-xs font-medium text-zinc-900">
                          {item.product?.name ?? "Product"}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          Qty {item.quantity}
                        </p>
                      </div>
                    </div>
                    <div className="text-xs font-medium text-zinc-900">
                      {(item.unitPrice as unknown as number).toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
              <CheckoutShippingTotal
                currency={currency}
                subtotal={subtotal}
                discountAmount={discountAmount}
                discountCode={appliedDiscountCode}
              />
            </section>
          </div>
          </ShippingSelectionProvider>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

