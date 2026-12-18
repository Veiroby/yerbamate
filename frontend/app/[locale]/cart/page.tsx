import Link from "next/link";
import { prisma } from "@/lib/db";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { hasAdminAccess } from "@/lib/admin-access";
import { SiteHeader } from "@/app/components/site-header";
import { Footer } from "@/app/components/landing/Footer";
import { CartOrderSummary } from "@/app/cart/cart-order-summary";
import { CartItem } from "@/app/cart/cart-item";
import { PeopleAlsoBought } from "@/app/components/storefront/people-also-bought";
import type { ProductCardData } from "@/app/components/product-card";
import { isValidLocale, getTranslations, createT } from "@/lib/i18n";
import { contentAttrs } from "@/lib/content-attrs";
import { getInventoryStockBySlug, onHandFromVariants } from "@/lib/shelf-stock";
import { calculateBundleSavings, bestBundleForQty } from "@/lib/pricing/bundles";

async function getCart() {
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
              bundleOffers: {
                where: { active: true },
              },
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

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function CartPage({ params }: Props) {
  const { locale } = await params;
  if (!isValidLocale(locale)) return null;

  const [cart, user, globalBundles, translations] = await Promise.all([
    getCart(),
    getCurrentUser(),
    getGlobalBundleOffers(),
    getTranslations(locale),
  ]);
  const t = createT(translations);

  const items = cart?.items ?? [];
  const currency = items[0]?.product?.currency ?? "EUR";
  const currencySymbol = currency === "EUR" ? "€" : currency;
  const formatMoney = (amount: number) => (Math.round(amount * 100) / 100).toFixed(2);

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
            id: item.product.id,
            isPreorder: item.product.isPreorder,
            bundleOffers: item.product.bundleOffers.map((b) => ({
              minQuantity: b.minQuantity,
              discountPercent: b.discountPercent,
            })),
          }
        : null,
    })),
    globalBundles.map((b) => ({
      minQuantity: b.minQuantity,
      discountPercent: b.discountPercent,
    })),
  );

  const prefix = `/${locale}`;
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const stockBySlug = await getInventoryStockBySlug();
  const cartIds = items.flatMap((item) => (item.productId ? [item.productId] : []));
  const relatedRaw = await prisma.product.findMany({
    where: { active: true, archived: false, isDraft: false, id: { notIn: cartIds } },
    take: 2,
    orderBy: [{ isBestseller: "desc" }, { name: "asc" }],
    include: {
      category: { select: { slug: true } },
      images: { orderBy: { position: "asc" }, take: 1 },
      variants: { include: { inventoryItems: true } },
    },
  });
  const relatedCards: ProductCardData[] = relatedRaw.map((item) => ({
    id: item.id,
    slug: item.slug,
    name: item.name,
    price: Number(item.price),
    bottleDeposit: item.bottleDeposit != null ? Number(item.bottleDeposit) : 0,
    currency: item.currency,
    imageUrl: item.images[0]?.url ?? null,
    imageAlt: item.images[0]?.altText ?? item.name,
    categorySlug: item.category?.slug ?? null,
    weight: item.weight,
    quantityLeft: onHandFromVariants(stockBySlug, item),
    stockLocation: item.stockLocation,
    description: locale === "lv" ? item.descriptionLv ?? item.descriptionEn ?? item.description : item.descriptionEn ?? item.descriptionLv ?? item.description,
    brand: item.brand,
    origin: item.origin,
  }));

  return (
    <div className="min-h-screen bg-cream text-forest">
      <SiteHeader user={user ? { isAdmin: hasAdminAccess(user) } : null} locale={locale} />
      <main className="mx-auto w-full max-w-[1440px] px-6 py-7 lg:px-16 lg:py-12">
        <nav className="text-[12px] text-muted" aria-label="Breadcrumb">
          <Link href={prefix} className="store-link">{t("common.home")}</Link>
          <span>{"  /  "}</span>
          <span>{t("nav.cart")}</span>
        </nav>

        <header className="mt-3 flex flex-col gap-4 pb-3 pt-1 lg:flex-row lg:items-center lg:justify-between">
          <h1
            className="font-display text-[49px] font-medium leading-[1.05] text-forest lg:text-[72px]"
            {...contentAttrs("cart.heading", "design.yourBag", translations["design.yourBag"] ?? "", { template: true })}
          >
            {t("design.yourBag", { count: itemCount })}
          </h1>
          <Link href={`${prefix}/products`} data-nav="back" className="store-link hidden text-[14px] text-forest lg:inline">
            <span {...contentAttrs("cart.continue", "cart.continueShopping", t("cart.continueShopping"))}>{t("cart.continueShopping")}</span>
            {"  ↗"}
          </Link>
        </header>

        {items.length === 0 ? (
          <div className="border border-border-divider px-6 py-12 text-center">
            <p className="text-[16px] text-muted">
              <span {...contentAttrs("cart.empty", "cart.empty", t("cart.empty"), { multiline: true })}>{t("cart.empty")}</span>
              {" "}
              <Link href={`${prefix}/products`} className="store-link text-forest underline">
                <span {...contentAttrs("cart.shop", "cart.shop", t("cart.shop"))}>{t("cart.shop")}</span>
              </Link>
              .
            </p>
          </div>
        ) : (
          <div className="mt-6 flex flex-col gap-10 lg:flex-row lg:gap-16">
            <div className="flex min-w-0 flex-1 flex-col gap-6">
              <div className="hidden border-b border-border-divider pb-4 text-[10px] tracking-[1.4px] text-forest uppercase lg:flex">
                <span className="flex-1">{t("design.productCol")}</span>
                <span className="w-[124px]">{t("design.qtyCol")}</span>
                <span className="w-[70px] text-right">{t("design.totalCol")}</span>
                <span className="w-16" />
              </div>
              {items.map((item) => (
                <CartItem
                  key={item.id}
                  id={item.id}
                  quantity={item.quantity}
                  unitPrice={Number(item.unitPrice)}
                  currency={currency}
                  preorderLabel={item.product?.isPreorder ? t("preorder.badge") : null}
                  bundleLine={(() => {
                    const qty = item.quantity;
                    if (qty <= 1) return null;
                    const unitPrice = Number(item.unitPrice);
                    const lineTotal = unitPrice * qty;
                    const productBundles = item.product?.bundleOffers ?? [];
                    const allBundles = [...productBundles, ...globalBundles];
                    const best = bestBundleForQty(qty, allBundles);
                    if (!best) return null;
                    const saved = (lineTotal * Number(best.discountPercent)) / 100;
                    if (!(saved > 0)) return null;
                    return t("cart.bundleDealLine", {
                      min: best.minQuantity,
                      currency: currencySymbol,
                      amount: formatMoney(saved),
                    });
                  })()}
                  product={
                    item.product
                      ? {
                          name: item.product.name,
                          slug: item.product.slug,
                          weight: item.product.weight,
                          image: item.product.images?.[0] ?? null,
                        }
                      : null
                  }
                />
              ))}
              <Link href={`${prefix}/products`} data-nav="back" className="store-link text-[14px] text-forest lg:hidden">
                ←  {t("cart.continueShopping")}
              </Link>
              <aside className="bg-sage p-6">
                <h2 className="font-display text-[29px] font-medium leading-[1.05] text-forest">{t("design.newToMate")}</h2>
                <p className="mt-2.5 text-[14px] leading-[1.55] text-muted">{t("design.newToMateBody")}</p>
                <Link href={`${prefix}#brewing`} className="store-link mt-3 inline-block text-[13px] text-forest">
                  {t("design.readBrewing")}  ↗
                </Link>
              </aside>
            </div>

            <div className="w-full lg:w-[420px] lg:shrink-0">
              <CartOrderSummary
                subtotal={subtotal}
                currency={currency}
                showReminder={!user}
                bundleSavings={bundleSavings}
                itemCount={itemCount}
              />
            </div>
          </div>
        )}
      </main>
      <PeopleAlsoBought locale={locale} products={relatedCards} />
      <Footer locale={locale} />
    </div>
  );
}
