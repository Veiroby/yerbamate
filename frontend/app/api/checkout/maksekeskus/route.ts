import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { commitCheckoutOrder, decideCheckoutDiscount } from "@/lib/discount-redemption";
import { checkoutLineName, isPreorderOrderingOpen, unitPriceForCheckout } from "@/lib/preorder-checkout";
import { exceedsShelfStock } from "@/lib/shelf-stock";
import { recordEvent } from "@/lib/analytics";
import { calculateShippingForOrder } from "@/lib/shipping/service";
import {
  DPD_PARCEL_MACHINE_METHOD_ID,
  resolveDpdPickupPointById,
} from "@/lib/shipping/dpd";
import {
  LOCAL_PICKUP_METHOD_ID,
  storedLocalPickupAddress,
} from "@/lib/shipping/local-pickup";
import { getShippingSettings } from "@/lib/shipping/settings";
import {
  isSmartPostiMethodId,
  isSmartPostiPostalMethodId,
} from "@/lib/shipping/smartposti-constants";
import { buildSmartPostiCheckoutAddress } from "@/lib/shipping/smartposti-checkout";
import { allocateNextInvoiceOrderNumber } from "@/lib/invoice-number";
import { withGa4PurchaseToken } from "@/lib/ga4-purchase-token";
import {
  isMaksekeskusConfigured,
  createTransaction,
  getRedirectUrl,
} from "@/lib/maksekeskus";
import { calculateBundleSavings } from "@/lib/pricing/bundles";
import { getRequestOrigin } from "@/lib/request-origin";
import { makseCustomerLocaleForCountry } from "@/lib/maksekeskus-baltic";
import { getCurrentUser } from "@/lib/auth";
import {
  markRecoveryForOrderConversion,
  syncRecoveryIdentityFromCart,
} from "@/lib/abandoned-cart";
import { fireTelegramOrderNotify } from "@/lib/telegram-order-notify-fire";
import { syncOrderToAdmin } from "@/lib/sync-admin-order";

function getSiteOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_ORIGIN?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return getRequestOrigin(request);
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? "127.0.0.1";
  return request.headers.get("x-real-ip") ?? "127.0.0.1";
}

export async function POST(request: Request) {
  if (!isMaksekeskusConfigured()) {
    return NextResponse.json(
      { error: "Maksekeskus is not configured" },
      { status: 500 }
    );
  }

  const sessionId = (await cookies()).get("cart_session_id")?.value;
  if (!sessionId) {
    return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  }

  const cart = await prisma.cart.findUnique({
    where: { sessionId },
    include: {
      items: {
        include: {
          product: true,
          variant: true,
        },
      },
    },
  });

  if (!cart || cart.items.length === 0) {
    return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  }

  const formData = await request.formData();
  const currentUser = await getCurrentUser();

  const email = formData.get("email")?.toString();
  const name = formData.get("name")?.toString();
  const addressLine1 = formData.get("addressLine1")?.toString();
  const addressLine2 = formData.get("addressLine2")?.toString();
  const city = formData.get("city")?.toString();
  const postalCode = formData.get("postalCode")?.toString();
  const country = (formData.get("country")?.toString() ?? "LV").toUpperCase();
  const shippingOptionId =
    formData.get("shippingOptionId")?.toString().trim() || "standard-flat";
  const dpdPickupPointId = formData.get("dpdPickupPointId")?.toString();
  const dpdPickupPointName = formData.get("dpdPickupPointName")?.toString();
  const smartpostiPickupPointId = formData.get("smartpostiPickupPointId")?.toString();
  const smartpostiPickupPointName = formData.get("smartpostiPickupPointName")?.toString();

  const customerTypeRaw = formData.get("customerType")?.toString();
  const customerType: "INDIVIDUAL" | "BUSINESS" =
    customerTypeRaw === "BUSINESS" ? "BUSINESS" : "INDIVIDUAL";
  const companyName = formData.get("companyName")?.toString() || null;
  const companyAddress = formData.get("companyAddress")?.toString() || null;
  const vatNumber = formData.get("vatNumber")?.toString() || null;
  const phone = formData.get("phone")?.toString() || null;
  const discountCodeInput = formData.get("discountCode")?.toString() || null;
  const maksekeskusMethodUrl = formData.get("maksekeskusMethodUrl")?.toString() || "";
  const localeRaw = formData.get("locale")?.toString();
  const locale = localeRaw === "lv" || localeRaw === "en" ? localeRaw : "";
  const pathPrefix = locale ? `/${locale}` : "";
  const isLv = locale === "lv";

  const isDpdParcelMachine = shippingOptionId === DPD_PARCEL_MACHINE_METHOD_ID;
  const isLocalPickup = shippingOptionId === LOCAL_PICKUP_METHOD_ID;
  const isSmartPosti = isSmartPostiMethodId(shippingOptionId);
  const isSmartPostiLocker = isSmartPostiPostalMethodId(shippingOptionId);

  if (isDpdParcelMachine && !dpdPickupPointId) {
    return NextResponse.json(
      { error: isLv ? "Lūdzu, izvēlieties DPD pakomātu" : "Please select a DPD parcel machine" },
      { status: 400 }
    );
  }

  if (isSmartPostiLocker && !smartpostiPickupPointId) {
    return NextResponse.json(
      {
        error: isLv
          ? "Lūdzu, izvēlieties SmartPosti pakomātu"
          : "Please select a SmartPosti parcel locker",
      },
      { status: 400 },
    );
  }

  if (!email || !name) {
    return NextResponse.json(
      { error: isLv ? "Trūkst obligāto lauku" : "Missing required fields" },
      { status: 400 }
    );
  }

  await prisma.cart.update({
    where: { id: cart.id },
    data: {
      email: email.trim().toLowerCase(),
      locale: locale === "en" ? "en" : "lv",
      userId: cart.userId ?? currentUser?.id ?? undefined,
    },
  });
  await syncRecoveryIdentityFromCart(cart.id);

  if (customerType === "BUSINESS") {
    if (!companyName || !companyAddress || !vatNumber || !phone) {
      return NextResponse.json(
        {
          error: isLv
            ? "Trūkst obligāto biznesa (uzņēmuma) lauku"
            : "Missing required business fields",
        },
        { status: 400 }
      );
    }
  }

  if (!isDpdParcelMachine && !isSmartPostiLocker && !isLocalPickup && (!addressLine1 || !city || !postalCode)) {
    return NextResponse.json(
      { error: isLv ? "Trūkst obligāto adreses lauku" : "Missing required address fields" },
      { status: 400 }
    );
  }

  const destination = { country };

  const preorderOpen = await isPreorderOrderingOpen();

  const validatedItems = await Promise.all(
    cart.items.map(async (item) => {
      const product = item.productId
        ? await prisma.product.findUnique({
            where: { id: item.productId },
            include: {
              bundleOffers: { where: { active: true } },
              variants: { include: { inventoryItems: true } },
            },
          })
        : null;

      if (!product || !product.active || product.archived) {
        throw new Error("Product no longer available");
      }
      const unitPrice = unitPriceForCheckout(product);
      if (product.isPreorder) {
        if (unitPrice == null || !preorderOpen) throw new Error("Product no longer available");
      } else if (await exceedsShelfStock(product, item.quantity)) {
        throw new Error("Product no longer available");
      }

      return {
        id: item.id,
        productId: product.id,
        name: checkoutLineName(product.name, product.isPreorder, isLv ? "lv" : "en"),
        currency: product.currency,
        unitPrice: unitPrice ?? 0,
        isPreorder: product.isPreorder,
        quantity: item.quantity,
        variantId: item.variantId,
        bundleOffers: product.bundleOffers.map((b) => ({
          minQuantity: b.minQuantity,
          discountPercent: b.discountPercent,
        })),
      };
    })
  );

  const subtotal = validatedItems.reduce((sum, item) => {
    return sum + item.unitPrice * item.quantity;
  }, 0);

  const discountDecision = await decideCheckoutDiscount({
    code: discountCodeInput,
    lines: validatedItems.map((item) => ({
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      isPreorder: item.isPreorder,
    })),
    subtotal,
    orderEmail: email,
    locale,
  });
  if (discountDecision.action === "reject") {
    return NextResponse.json(
      { error: discountDecision.error },
      { status: discountDecision.status },
    );
  }
  const discountCode = discountDecision.action === "apply" ? discountDecision.code : null;
  const discountAmount = discountDecision.action === "apply" ? discountDecision.discountAmount : null;
  const freeShipping = discountDecision.action === "apply" && discountDecision.freeShipping;
  const discountClaim = discountDecision.action === "apply" ? discountDecision.claim : null;

  const globalBundles = await prisma.bundleOffer.findMany({
    where: { active: true, productId: null },
    orderBy: { discountPercent: "desc" },
    select: { minQuantity: true, discountPercent: true },
  });

  const bundleSavings = calculateBundleSavings(
    validatedItems.map((item) => ({
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      isPreorder: item.isPreorder,
      product: { bundleOffers: item.bundleOffers, isPreorder: item.isPreorder },
    })),
    globalBundles,
  );

  const discountedSubtotalForShipping = Math.max(
    0,
    subtotal - bundleSavings - (discountAmount ?? 0),
  );

  const shipping = await calculateShippingForOrder(
    destination,
    { id: cart.id },
    shippingOptionId,
    discountedSubtotalForShipping,
    locale === "lv" || locale === "en" ? locale : undefined,
  );

  if (!shipping.option) {
    if (shipping.invalidSelection) {
      return NextResponse.json(
        {
          error: isLv
            ? "Nederīga piegādes izvēle. Lūdzu, atsvaidziniet lapu un mēģiniet vēlreiz."
            : "Invalid shipping selection. Please refresh the page and try again.",
        },
        { status: 400 },
      );
    }
    return NextResponse.json(
      {
        error: isLv
          ? "Diemžēl mēs nepiegādājam uz jūsu valsti."
          : "Unfortunately we don't ship to your country.",
      },
      { status: 400 },
    );
  }

  const shippingAmount = freeShipping ? 0 : (shipping.amount ?? 0);
  const tax = 0;

  const total =
    Math.max(0, subtotal - bundleSavings - (discountAmount ?? 0)) +
    shippingAmount +
    tax;

  const currency = validatedItems[0]?.currency ?? "EUR";

  let shippingAddress: {
    name: string;
    line1: string;
    line2?: string;
    city: string;
    postalCode: string;
    country: string;
    dpdPickupPointId?: string;
    dpdPickupPointName?: string;
    smartpostiPickupPointId?: string;
    smartpostiPickupPointName?: string;
    smartpostiPickupPointAddress?: string;
    smartpostiPickupPointCity?: string;
    smartpostiPickupPointPostalCode?: string;
    smartpostiService?: string;
    smartpostiWeightKg?: number;
    smartpostiParcelCount?: number;
    shippingMethodId?: string;
    shippingMethodName?: string;
  };

  if (isDpdParcelMachine && dpdPickupPointId) {
    const point = await resolveDpdPickupPointById(country, dpdPickupPointId);
    if (!point) {
      return NextResponse.json(
        {
          error: isLv ? "Nederīgs DPD piegādes punkts" : "Invalid DPD pickup point",
        },
        { status: 400 }
      );
    }
    shippingAddress = {
      name,
      line1: `${point.name} — ${point.address}`,
      line2: undefined,
      city: point.city,
      postalCode: point.postalCode,
      country: point.country,
      dpdPickupPointId: point.id,
      dpdPickupPointName: dpdPickupPointName ?? point.name,
    };
  } else if (isSmartPosti) {
    const built = await buildSmartPostiCheckoutAddress({
      shippingOptionId,
      shippingMethodName: shipping.option?.name,
      country,
      cartId: cart.id,
      name,
      addressLine1,
      addressLine2,
      city,
      postalCode,
      pickupPointId: smartpostiPickupPointId,
      pickupPointName: smartpostiPickupPointName,
      fuelSurcharge: (await getShippingSettings()).smartpostiFuelSurcharge,
      locale: isLv ? "lv" : "en",
    });
    if (!built.ok) {
      return NextResponse.json({ error: built.error }, { status: 400 });
    }
    shippingAddress = built.address;
  } else if (isLocalPickup) {
    const stored = storedLocalPickupAddress(
      name,
      (await getShippingSettings()).localPickup,
      isLv ? "lv" : "en",
    );
    if (!stored) {
      return NextResponse.json(
        {
          error: isLv
            ? "Saņemšana uz vietas nav pieejama"
            : "Local pickup is not available",
        },
        { status: 400 },
      );
    }
    shippingAddress = stored;
  } else {
    shippingAddress = {
      name,
      line1: addressLine1!,
      line2: addressLine2 ?? undefined,
      city: city!,
      postalCode: postalCode!,
      country,
    };
  }

  shippingAddress = {
    ...shippingAddress,
    shippingMethodId: shippingOptionId,
    shippingMethodName: isLocalPickup ? "Local pickup" : shipping.option?.name,
  };

  const orderNumber = await allocateNextInvoiceOrderNumber();
  const committed = await commitCheckoutOrder(discountClaim, locale, (tx) =>
    tx.order.create({
    data: {
      orderNumber,
      email,
      locale: locale === "en" ? "en" : "lv",
      sessionId,
      status: "REQUIRES_PAYMENT",
      customerType,
      paymentMethod: "MAKSEKESKUS",
      companyName,
      companyAddress,
      vatNumber,
      phone,
      subtotal,
      discountCode,
      discountAmount:
        (discountAmount ?? 0) + (bundleSavings > 0 ? bundleSavings : 0) || null,
      shippingCost: shippingAmount,
      tax,
      total,
      currency,
      shippingAddress,
      items: {
        create: validatedItems.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          total: item.unitPrice * item.quantity,
          isPreorder: item.isPreorder,
        })),
      },
    },
    include: {
      items: { include: { product: true } },
    },
  }),
  );
  if (!committed.ok) {
    return NextResponse.json({ error: committed.error }, { status: committed.status });
  }
  const order = committed.order;
  fireTelegramOrderNotify(order);
  void syncOrderToAdmin(order.id);
  await markRecoveryForOrderConversion(sessionId, email.trim().toLowerCase());

  await recordEvent("begin_checkout", {
    sessionId,
    payload: {
      orderId: order.id,
      value: total,
      currency,
      itemCount: validatedItems.length,
      paymentMethod: "MAKSEKESKUS",
    },
  });

  const origin = getSiteOrigin(request);
  const result = await createTransaction({
    amount: total,
    currency,
    ip: getClientIp(request),
    return_url: withGa4PurchaseToken(
      `${origin}/api/checkout/maksekeskus/return?orderNumber=${encodeURIComponent(order.orderNumber)}&locale=${encodeURIComponent(locale || "en")}`,
      order.orderNumber,
    ),
    cancel_url: `${origin}${pathPrefix}/cart`,
    notification_url: `${origin}/api/checkout/maksekeskus/notify`,
    reference: order.orderNumber,
    merchant_data: order.id,
    customer: {
      country: country.toUpperCase(),
      locale: makseCustomerLocaleForCountry(country.toUpperCase(), locale || "en"),
    },
  });

  if (!result.ok) {
    console.error("[maksekeskus] createTransaction failed:", result.error);
    return NextResponse.json(
      { error: result.error ?? "Payment provider error" },
      { status: 500 }
    );
  }

  const buildDirectMethodUrl = (template: string, transactionId: string): string | null => {
    const raw = (template ?? "").trim();
    if (!raw) return null;
    try {
      const u = new URL(raw);
      u.searchParams.set("trx", transactionId);
      return u.toString();
    } catch {
      // If template isn't a full URL, don't risk a bad redirect.
      return null;
    }
  };

  const redirectUrl =
    maksekeskusMethodUrl
      ? buildDirectMethodUrl(maksekeskusMethodUrl, result.transaction.id)
      : null;

  const finalRedirectUrl = redirectUrl ?? getRedirectUrl(result.transaction);
  if (!finalRedirectUrl) {
    console.error("[maksekeskus] No redirect URL in response");
    return NextResponse.json(
      { error: "Invalid response from payment provider" },
      { status: 500 }
    );
  }

  await prisma.order.update({
    where: { id: order.id },
    data: { maksekeskusTransactionId: result.transaction.id },
  });

  if (request.headers.get("accept")?.includes("application/json")) {
    return NextResponse.json({ url: finalRedirectUrl });
  }
  return NextResponse.redirect(finalRedirectUrl, { status: 303 });
}
