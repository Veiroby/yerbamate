import Link from "next/link";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/db";
import { SiteHeader } from "@/app/components/site-header";
import { Footer } from "@/app/components/landing/Footer";
import { CheckoutSuccessConfirmation } from "@/app/components/checkout/CheckoutSuccessConfirmation";
import { Ga4PurchaseTracker } from "@/app/components/ga4-events";
import { getCurrentUser } from "@/lib/auth";
import { hasAdminAccess } from "@/lib/admin-access";
import { isValidLocale, getTranslations, createT } from "@/lib/i18n";
import { verifyAndCompleteMaksekeskusOrderByNumber } from "@/lib/maksekeskus-order";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    session_id?: string;
    provider?: string;
    orderNumber?: string;
    pt?: string;
    tx?: string;
  }>;
};

export const dynamic = "force-dynamic";

export default async function CheckoutSuccessPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isValidLocale(locale)) return null;
  const user = await getCurrentUser();
  const {
    session_id: sessionId,
    provider,
    orderNumber: orderNumberParam,
    pt: purchaseToken,
    tx: transactionId,
  } = await searchParams;

  const translations = await getTranslations(locale);
  const t = createT(translations);

  let orderNumber: string | null = null;
  let message = t("checkout.thanksMessage");

  if (provider === "maksekeskus" && orderNumberParam) {
    orderNumber = orderNumberParam;
    const paymentState = await verifyAndCompleteMaksekeskusOrderByNumber(orderNumberParam);
    if (paymentState === "paid") {
      message = t("checkout.paymentConfirmedOrder", { orderNumber: orderNumberParam });
    } else {
      message = t("checkout.orderReceivedMessage", { orderNumber: orderNumberParam });
    }
  }

  if (provider !== "maksekeskus" && sessionId && process.env.STRIPE_SECRET_KEY) {
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      const orderId = (session.metadata?.orderId as string | undefined) ?? null;

      if (orderId && session.payment_status === "paid") {
        await prisma.order.updateMany({
          where: { id: orderId, status: "REQUIRES_PAYMENT" },
          data: {
            status: "PAID",
            stripePaymentIntentId:
              (session.payment_intent as string | null) ?? null,
          },
        });

        const order = await prisma.order.findUnique({
          where: { id: orderId },
          select: { orderNumber: true },
        });
        orderNumber = order?.orderNumber ?? null;
        message = orderNumber
          ? t("checkout.paymentConfirmedOrder", { orderNumber })
          : t("checkout.paymentConfirmed");
      }
    } catch {
      // Ignore and show generic success message.
    }
  }

  const prefix = `/${locale}`;
  const trackMaksekeskus = provider === "maksekeskus" && Boolean(orderNumber);
  const trackStripe = provider !== "maksekeskus" && Boolean(sessionId);

  return (
    <div className="min-h-screen bg-cream text-forest">
      {trackMaksekeskus || trackStripe ? (
        <Ga4PurchaseTracker
          orderNumber={orderNumber}
          stripeSessionId={trackStripe ? sessionId : null}
          purchaseToken={trackMaksekeskus ? purchaseToken : null}
          transactionId={trackMaksekeskus ? transactionId : null}
        />
      ) : null}
      <CheckoutSuccessConfirmation
        title={t("checkout.successModalTitle")}
        message={message}
        continueLabel={t("checkout.continueShopping")}
        homeLabel={t("common.home")}
        continueHref={`${prefix}/products`}
        homeHref={prefix}
        closeAriaLabel={t("common.close")}
      />
      <SiteHeader user={user ? { isAdmin: hasAdminAccess(user) } : null} locale={locale} />
      <main className="mx-auto w-full max-w-3xl px-3 py-12 max-lg:max-w-none sm:px-4">
        <div className="rounded-2xl border border-[#606C38]/20 bg-[#FEFAE0] p-6 shadow-sm">
          <h1 className="heading-page">{t("checkout.complete")}</h1>
          <p className="mt-2 text-sm text-black">{message}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={`${prefix}/products`}
              className="rounded-full bg-[#283618] px-5 py-2.5 text-sm font-medium uppercase tracking-wide text-[#FEFAE0] hover:bg-[#283618]/90"
            >
              {t("checkout.continueShopping")}
            </Link>
            <Link
              href={prefix}
              className="rounded-full border border-[#606C38]/40 px-5 py-2.5 text-sm font-medium uppercase tracking-wide text-[#283618] hover:bg-[#606C38]/10"
            >
              {t("common.home")}
            </Link>
          </div>
        </div>
      </main>
      <Footer locale={locale} />
    </div>
  );
}
