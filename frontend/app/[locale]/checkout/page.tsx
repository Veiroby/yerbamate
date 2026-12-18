import Link from "next/link";
import Image from "next/image";
import { PreorderBadge } from "@/app/components/preorder/PreorderBadge";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { hasAdminAccess } from "@/lib/admin-access";
import { calculateShippingForOrder } from "@/lib/shipping/service";
import { SiteHeader } from "@/app/components/site-header";
import { Footer } from "@/app/components/landing/Footer";
import { CheckoutForm } from "@/app/checkout/checkout-form";
import { Ga4BeginCheckout } from "@/app/components/ga4-events";
import { isMaksekeskusConfigured } from "@/lib/maksekeskus";
import { isValidLocale, getTranslations, createT } from "@/lib/i18n";
import { calculateBundleSavings } from "@/lib/pricing/bundles";
import { DISCOUNT_COOKIE } from "@/lib/discount-cookie";
import { resolveCheckoutDiscount } from "@/lib/discount-redemption";

async function getCartWithItems() {
  const sessionId = (await cookies()).get("cart_session_id")?.value;
  if (!sessionId) return null;

  return prisma.cart.findUnique({
    where: { sessionId },
    include: {
      items: {
        orderBy: { id: "asc" },
        include: {
          product: {
            include: {
              images: { orderBy: { position: "asc" }, take: 1 },
              bundleOffers: { where: { active: true } },
            },
          },
          variant: true,
        },
      },
    },
  });
}

async function getGlobalBundleOffers() {
  return prisma.bundleOffer.findMany({
    where: { active: true, productId: null },
    orderBy: { discountPercent: "desc" },
    select: { minQuantity: true, discountPercent: true },
  });
}

type CheckoutPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ discountCode?: string }>;
};

export default async function CheckoutPage({ params, searchParams }: CheckoutPageProps) {
  const { locale } = await params;
  if (!isValidLocale(locale)) return null;
  const { discountCode } = await searchParams;
  const rememberedCode = (await cookies()).get(DISCOUNT_COOKIE)?.value ?? null;
  const [cart, user, globalBundles] = await Promise.all([
    getCartWithItems(),
    getCurrentUser(),
    getGlobalBundleOffers(),
  ]);
  const items = cart?.items ?? [];

  const subtotal = items.reduce((sum, item) => {
    const price = item.unitPrice as unknown as number;
    return sum + price * item.quantity;
  }, 0);

  const bundleSavings = calculateBundleSavings(
    items.map((item) => ({
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      isPreorder: Boolean(item.product?.isPreorder),
      product: item.product
        ? {
            isPreorder: item.product.isPreorder,
            bundleOffers: item.product.bundleOffers.map((b) => ({
              minQuantity: b.minQuantity,
              discountPercent: b.discountPercent,
            })),
          }
        : null,
    })),
    globalBundles,
  );

  const cartFingerprint =
    items.length === 0
      ? ""
      : [...items]
          .map((item) => `${item.id}:${item.quantity}`)
          .sort()
          .join("|");

  const discountLines = items.map((item) => ({
    unitPrice: Number(item.unitPrice),
    quantity: item.quantity,
    isPreorder: Boolean(item.product?.isPreorder),
  }));
  const accountEmail = user?.email?.trim().toLowerCase() || null;
  const orderEmail = accountEmail;
  const discountDecision = await resolveCheckoutDiscount({
    explicitCode: discountCode,
    rememberedCode,
    accountEmail,
    lines: discountLines,
    subtotal,
    orderEmail,
    locale,
  });

  let discountAmount = 0;
  let appliedDiscountCode: string | null = null;
  let discountBoundEmail: string | null = null;
  let freeShipping = false;
  let discountNotice: string | null = null;
  if (discountDecision.action === "apply") {
    discountAmount = discountDecision.discountAmount;
    appliedDiscountCode = discountDecision.code;
    freeShipping = discountDecision.freeShipping;
    const bound = await prisma.discountCode.findUnique({
      where: { code: discountDecision.code },
      select: { boundEmail: true },
    });
    discountBoundEmail = bound?.boundEmail ?? null;
  } else if (discountDecision.action === "reject") {
    discountNotice = discountDecision.error;
  }

  const destination = { country: "LV" };
  const discountedSubtotalForShipping = Math.max(
    0,
    subtotal - bundleSavings - discountAmount,
  );
  const shipping = await calculateShippingForOrder(
    destination,
    cart,
    null,
    discountedSubtotalForShipping,
    locale,
  );

  const shippingAmount = freeShipping ? 0 : (shipping.amount ?? 0);
  const estimatedTotal = Math.max(0, subtotal - bundleSavings - discountAmount) + shippingAmount;
  const currency = items[0]?.product?.currency ?? "EUR";
  const prefix = `/${locale}`;
  const translations = await getTranslations(locale);
  const t = createT(translations);
  const makseEnabled = process.env.MAKSEKESKUS_ENABLED === "true";

  return (
    <div className="min-h-screen bg-cream text-forest">
      <SiteHeader user={user ? { isAdmin: hasAdminAccess(user) } : null} locale={locale} />
      <div className="mx-auto w-full max-w-[1440px] px-6 py-7 lg:px-16 lg:py-[42px]">
        <nav className="text-[12px] text-muted" aria-label="Breadcrumb">
          <Link href={`${prefix}/cart`} data-nav="back" className="store-link">{t("nav.cart")}</Link>
          <span>{"  /  "}</span>
          <span>{t("checkout.checkout")}</span>
          <span>{"  /  "}</span>
          <span>{t("design.review")}</span>
        </nav>
        <h1 className="mt-3 font-display text-[50px] font-medium leading-[1.15] text-forest lg:text-[72px]">
          {t("checkout.checkout")}
        </h1>
        <p className="mt-3 text-[15px] text-muted lg:text-[16px]">{t("design.checkoutSubtitle")}</p>
      </div>
      <main className="mx-auto w-full min-w-0 max-w-[1440px] px-6 pb-10 lg:px-16 lg:pb-16">

        {items.length === 0 ? (
          <div className="border border-border-divider px-6 py-12 text-center">
            <p className="text-sm text-gray-600">
              {t("checkout.cartEmpty")}{" "}
              <Link href={`${prefix}/products`} className="font-medium text-black underline hover:no-underline">
                {t("checkout.shop")}
              </Link>{" "}
              {t("checkout.beforeCheckingOut")}
            </p>
          </div>
        ) : (
          <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-20">
            <Ga4BeginCheckout
              currency={currency}
              value={estimatedTotal}
              coupon={appliedDiscountCode}
              fingerprint={cartFingerprint}
              items={items.map((item) => ({
                itemId: item.productId ?? item.id,
                itemName: item.product?.name ?? "Item",
                price: Number(item.unitPrice),
                quantity: item.quantity,
              }))}
            />
            <div className="min-w-0">
            {discountNotice ? (
              <p className="mb-4 border border-terracotta px-4 py-3 text-sm text-terracotta">{discountNotice}</p>
            ) : null}
            <CheckoutForm
              currency={currency}
              subtotal={subtotal}
              subtotalForShipping={discountedSubtotalForShipping}
              cartFingerprint={cartFingerprint}
              discountCode={appliedDiscountCode}
              bundleSavings={bundleSavings}
              discountAmount={discountAmount}
              freeShipping={freeShipping}
              initialShippingAmount={shippingAmount}
              maksekeskusAvailable={makseEnabled && isMaksekeskusConfigured()}
              locale={locale}
              defaultEmail={accountEmail ?? ""}
              discountBoundEmail={discountBoundEmail}
            />
            </div>

            <div className="min-w-0">
              <section className="flex w-full min-w-0 flex-col gap-6 bg-sage p-[22px] lg:p-[30px]">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-display text-[34px] font-medium leading-[1.15] text-forest lg:text-[38px]">{t("design.yourOrder")}</h2>
                  <p className="text-[12px] text-muted">{items.length === 1 ? t("design.itemOne", { count: items.length }) : t("design.items", { count: items.length })}</p>
                </div>
                <div className="max-h-[260px] space-y-3 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="flex flex-1 items-center gap-3 min-w-0">
                        <div className="relative h-[88px] w-[72px] shrink-0 overflow-hidden bg-cream lg:h-[106px] lg:w-[88px]">
                          {item.product?.images?.[0] ? (
                            <Image
                              src={item.product.images[0].url}
                              alt={item.product.images[0].altText ?? item.product.name}
                              fill
                              className="object-cover"
                              sizes="48px"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          {item.product?.isPreorder ? <PreorderBadge label={t("preorder.badge")} /> : null}
                          <p className="font-display text-[24px] font-medium leading-[1.15] text-forest lg:text-[26px]">
                            {item.product?.name ?? t("common.product")}
                          </p>
                          <p className="text-xs text-gray-500">
                            {t("checkout.qty")} {item.quantity}
                          </p>
                        </div>
                      </div>
                      <div className="text-sm font-medium text-black shrink-0">
                        {currency} {(item.unitPrice as unknown as number).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
                {appliedDiscountCode ? (
                  <p className="border border-forest bg-cream px-4 py-3 text-[14px] text-forest">
                    {freeShipping
                      ? t("checkout.freeShippingApplied", { code: appliedDiscountCode })
                      : t("checkout.discountApplied", {
                          code: appliedDiscountCode,
                          currency,
                          amount: discountAmount.toFixed(2),
                        })}
                  </p>
                ) : null}
                <dl className="space-y-4 text-[14px] text-forest">
                  <div className="flex justify-between">
                    <dt className="text-gray-500">{t("cart.subtotal")}</dt>
                    <dd className="font-medium text-black">
                      {currency} {subtotal.toFixed(2)}
                    </dd>
                  </div>
                  {bundleSavings > 0 && (
                    <div className="flex justify-between text-red-600">
                      <dt>Bundle savings</dt>
                      <dd className="font-medium">-{currency} {bundleSavings.toFixed(2)}</dd>
                    </div>
                  )}
                  {appliedDiscountCode && discountAmount > 0 && (
                    <div className="flex justify-between text-red-600">
                      <dt>{t("cart.discountCode", { code: appliedDiscountCode })}</dt>
                      <dd className="font-medium">
                        -{currency} {discountAmount.toFixed(2)}
                      </dd>
                    </div>
                  )}
                  {appliedDiscountCode && freeShipping && (
                    <div className="flex justify-between text-red-600">
                      <dt>{t("cart.freeShippingCode", { code: appliedDiscountCode })}</dt>
                      <dd className="font-medium">{currency} 0.00</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-gray-500">{t("checkout.shipping")}</dt>
                    <dd className="font-medium text-black">
                      {currency} {shippingAmount.toFixed(2)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-border-input pt-5 text-[20px]">
                    <dt>{t("checkout.estimatedTotal")}</dt>
                    <dd>
                      {currency} {estimatedTotal.toFixed(2)}
                    </dd>
                  </div>
                </dl>
              </section>
            </div>
          </div>
        )}
      </main>
      <Footer locale={locale} />
    </div>
  );
}
