import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { chargedUnitPrice } from "@/lib/product-price";
import { getInventoryStockBySlug, onHandFromVariants } from "@/lib/shelf-stock";
import {
  campaignHasEnded,
  preorderDescriptionLead,
  publishedPreorderPrice,
  withPreorderStorefrontCopy,
} from "@/lib/preorder-pricing";
import { getPreorderCampaign, localizedProductName } from "@/lib/preorder";
import { getCurrentUser } from "@/lib/auth";
import { hasAdminAccess } from "@/lib/admin-access";
import { SiteHeader } from "@/app/components/site-header";
import { Footer } from "@/app/components/landing/Footer";
import { AddToCartForm } from "@/app/products/[slug]/add-to-cart-form";
import { Ga4ViewItem } from "@/app/components/ga4-events";
import { ProductReviewsSection } from "@/app/products/[slug]/product-reviews-section";
import { ProductGallery } from "@/app/components/storefront/product-gallery";
import { BrewingGuide } from "@/app/components/storefront/brewing-guide";
import { PeopleAlsoBought } from "@/app/components/storefront/people-also-bought";
import { NewsletterBand } from "@/app/components/storefront/newsletter-band";
import type { ProductCardData } from "@/app/components/product-card";
import { formatMoney } from "@/lib/money";
import { isValidLocale, getTranslations, createT } from "@/lib/i18n";
import type { Metadata } from "next";
import {
  isYerbaMateCategory,
  lvYerbaImageAlt,
  enYerbaImageAlt,
  productSeoDescription,
  productSeoTitle,
  lvYerbaDescriptionLead,
} from "@/lib/seo-yerba";

export const dynamic = "force-dynamic";

type ProductPageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

const baseUrl = "https://www.yerbatea.lv";

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { locale: localeParam, slug: rawSlug } = await params;
  if (!isValidLocale(localeParam)) return {};
  const locale = localeParam as "lv" | "en";
  const slug = decodeURIComponent(rawSlug).trim();

  const product = await prisma.product.findUnique({
    where: { slug },
    select: {
      name: true,
      active: true,
      archived: true,
      isDraft: true,
      descriptionEn: true,
      descriptionLv: true,
      description: true,
      category: { select: { slug: true } },
      images: { orderBy: { position: "asc" }, take: 1, select: { url: true, altText: true } },
      currency: true,
      price: true,
    },
  });

  if (!product || !product.active || product.archived || product.isDraft) {
    return {
      title: "YerbaTea",
      description: "",
      alternates: {
        canonical: `${baseUrl}/${locale}/products/${encodeURIComponent(slug)}`,
        languages: {
          lv: `${baseUrl}/lv/products/${encodeURIComponent(slug)}`,
          en: `${baseUrl}/en/products/${encodeURIComponent(slug)}`,
        },
      },
    };
  }

  const localizedDescription =
    locale === "lv"
      ? product.descriptionLv ?? product.descriptionEn ?? product.description ?? null
      : product.descriptionEn ?? product.descriptionLv ?? product.description ?? null;

  const canonical = `${baseUrl}/${locale}/products/${encodeURIComponent(slug)}`;

  const primaryImage = product.images[0];
  const openGraphImageUrl =
    primaryImage?.url && primaryImage.url.startsWith("http")
      ? primaryImage.url
      : primaryImage?.url
        ? `${baseUrl}${primaryImage.url}`
        : undefined;

  const priceLabel =
    product.currency === "EUR"
      ? `€${Number(product.price).toFixed(2)}`
      : `${Number(product.price).toFixed(2)} ${product.currency}`;

  const title = productSeoTitle(locale, product.name, product.category?.slug);
  const description = productSeoDescription(
    locale,
    localizedDescription,
    product.name,
    product.category?.slug,
    priceLabel,
  );

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        lv: `${baseUrl}/lv/products/${encodeURIComponent(slug)}`,
        en: `${baseUrl}/en/products/${encodeURIComponent(slug)}`,
      },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      images: openGraphImageUrl ? [{ url: openGraphImageUrl }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { locale: localeParam, slug: rawSlug } = await params;
  if (!isValidLocale(localeParam)) return null;
  const locale = localeParam;
  const slug = decodeURIComponent(rawSlug).trim();
  const user = await getCurrentUser();

  const [product, bundleOffers, reviews, translations, stockBySlug] = await Promise.all([
    prisma.product.findUnique({
      where: { slug },
      include: {
        category: { select: { slug: true } },
        images: { orderBy: { position: "asc" } },
        variants: { include: { inventoryItems: true } },
      },
    }),
    prisma.bundleOffer.findMany({
      where: {
        active: true,
        OR: [{ productId: null }, { product: { slug } }],
      },
      orderBy: { discountPercent: "desc" },
    }),
    prisma.review.findMany({
      where: { product: { slug }, status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        authorName: true,
        rating: true,
        title: true,
        body: true,
        createdAt: true,
      },
    }),
    getTranslations(locale),
    getInventoryStockBySlug(),
  ]);

  const t = createT(translations);

  if (!product || !product.active || product.archived || product.isDraft) {
    notFound();
  }

  const quantityLeft = onHandFromVariants(stockBySlug, product);
  const stockLocation = product.stockLocation ?? "instock";
  const preorderCampaign = product.isPreorder ? await getPreorderCampaign() : null;
  const preorderEnded = preorderCampaign ? campaignHasEnded(preorderCampaign.endsAt.getTime()) : false;
  const preorderPrice = product.isPreorder ? publishedPreorderPrice(product) : null;
  const preorderPurchasable = product.isPreorder && preorderPrice != null && !preorderEnded;
  const soldOut = product.isPreorder ? false : quantityLeft <= 0;
  const stockLabel = soldOut
    ? "sold_out"
    : stockLocation === "warehouse"
      ? "get_in_5_7_days"
      : "in_stock";
  const primaryImage = product.images[0];
  const displayName = product.isPreorder ? localizedProductName(product, locale) : product.name;
  const price = product.isPreorder ? (preorderPrice ?? 0) : Number(product.price);
  const bottleDeposit = product.bottleDeposit != null ? Number(product.bottleDeposit) : 0;
  const payPrice = chargedUnitPrice(price, bottleDeposit);

  const rawDescription =
    locale === "lv"
      ? product.descriptionLv ?? product.descriptionEn ?? product.description ?? null
      : product.descriptionEn ?? product.descriptionLv ?? product.description ?? null;
  const localizedDescription = product.isPreorder
    ? withPreorderStorefrontCopy(rawDescription ?? "", locale, product.soldAs === "piece" ? "piece" : "item")
    : rawDescription;
  const descriptionPreview = product.isPreorder
    ? preorderDescriptionLead(localizedDescription ?? "")
    : localizedDescription;

  const yerbaLead =
    locale === "lv" && isYerbaMateCategory(product.category?.slug)
      ? lvYerbaDescriptionLead(product.name, localizedDescription)
      : null;

  const primaryImageAlt =
    locale === "lv" && isYerbaMateCategory(product.category?.slug)
      ? lvYerbaImageAlt(product.name, primaryImage?.altText)
      : locale === "en" && isYerbaMateCategory(product.category?.slug)
        ? enYerbaImageAlt(product.name, primaryImage?.altText)
        : primaryImage?.altText ?? displayName;

  const thumbAlt = (alt: string | null | undefined) =>
    locale === "lv" && isYerbaMateCategory(product.category?.slug)
      ? lvYerbaImageAlt(product.name, alt)
      : locale === "en" && isYerbaMateCategory(product.category?.slug)
        ? enYerbaImageAlt(product.name, alt)
        : alt ?? product.name;

  const productBundles = product.isPreorder
    ? []
    : bundleOffers.filter((b) => b.productId === product.id || b.productId === null);
  const currencySymbol = product.currency === "EUR" ? "€" : product.currency;
  const formatAmount = (amount: number) => (Math.round(amount * 100) / 100).toFixed(2);

  const reviewList = reviews.map((r) => ({
    id: r.id,
    authorName: r.authorName ?? "Anonymous",
    rating: r.rating,
    title: r.title,
    body: r.body,
    createdAt: r.createdAt.toISOString(),
  }));
  const reviewAverage =
    reviewList.length > 0
      ? Math.round((reviewList.reduce((s, r) => s + r.rating, 0) / reviewList.length) * 10) / 10
      : null;

  const prefix = `/${locale}`;

  const relatedRaw = await prisma.product.findMany({
    where: {
      active: true,
      archived: false,
      isDraft: false,
      isPreorder: false,
      id: { not: product.id },
    },
    take: 8,
    orderBy: [{ isBestseller: "desc" }, { name: "asc" }],
    include: {
      category: { select: { slug: true } },
      images: { orderBy: { position: "asc" }, take: 1 },
      variants: { include: { inventoryItems: true } },
    },
  });
  const sameCategory = relatedRaw.filter((item) => item.category?.slug === product.category?.slug);
  const relatedPool = [...sameCategory, ...relatedRaw.filter((item) => item.category?.slug !== product.category?.slug)].slice(0, 2);
  const relatedCards: ProductCardData[] = relatedPool.map((item) => {
    const description =
      locale === "lv"
        ? item.descriptionLv ?? item.descriptionEn ?? item.description
        : item.descriptionEn ?? item.descriptionLv ?? item.description;
    return {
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
      description,
      brand: item.brand,
      origin: item.origin,
    };
  });

  return (
    <div className="min-h-screen bg-cream text-forest">
      <Ga4ViewItem
        itemId={product.id}
        itemName={displayName}
        price={product.isPreorder ? (preorderPrice ?? 0) : payPrice}
        currency={product.currency}
        category={product.category?.slug}
      />
      <SiteHeader user={user ? { isAdmin: hasAdminAccess(user) } : null} locale={locale} />

      <section className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-6 py-6 lg:gap-8 lg:px-16 lg:py-10">
        <nav aria-label="Breadcrumb" className="text-[11px] text-muted lg:text-[12px]">
          <Link href={prefix} className="store-link">{t("common.home")}</Link>
          <span>{"  /  "}</span>
          <Link href={product.isPreorder ? `${prefix}/preorder` : `${prefix}/products`} className="store-link">
            {product.isPreorder ? t("preorder.nav") : t("product.shop")}
          </Link>
          <span>{"  /  "}</span>
          <span>{displayName}</span>
        </nav>

        <div className="flex flex-col gap-[30px] lg:flex-row lg:gap-[72px]">
          <div className="lg:w-[620px] lg:shrink-0">
            <ProductGallery
              images={product.images.map((image) => ({
                id: image.id,
                url: image.url,
                alt: image.id === primaryImage?.id ? primaryImageAlt : thumbAlt(image.altText),
                focalX: image.focalX,
                focalY: image.focalY,
                zoom: image.zoom,
              }))}
              emptyLabel={t("product.productImage")}
              soldOutLabel={product.isPreorder ? (preorderEnded ? t("preorder.ended") : null) : soldOut ? t("product.soldOut") : null}
              imageFit={product.isPreorder ? "contain" : "cover"}
            />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-[22px] lg:gap-[25px]">
            <p className="eyebrow text-forest">{(product.brand || product.category?.slug || t("landing.yerbaMate")).replace(/-/g, " ")}</p>
            <h1 className="font-display text-[50px] font-medium leading-[1.03] text-forest lg:text-[70px]">
              {displayName}
            </h1>
            {product.origin ? (
              <p className="text-[16px] text-forest lg:text-[18px]">{product.origin}</p>
            ) : null}
            <p className="text-[16px] leading-[1.55] text-muted">
              {yerbaLead
                ? yerbaLead
                : (descriptionPreview ?? t("product.noDescription")).slice(0, 220)}
            </p>
            <div className="flex items-baseline gap-[18px]">
              <p className="text-[28px] leading-[1.55] text-forest">
                {product.isPreorder && preorderPrice == null ? t("preorder.priceSoon") : formatMoney(price, product.currency)}
              </p>
              {product.isPreorder && product.soldAs === "piece" ? (
                <p className="text-[13px] text-muted">{t("preorder.perPiece")}</p>
              ) : product.weight ? (
                <p className="text-[13px] text-muted">{product.weight}</p>
              ) : null}
            </div>
            {bottleDeposit > 0 ? (
              <p className="text-[12px] text-muted">
                + {formatMoney(bottleDeposit, product.currency)} {t("product.bottleDeposit")}
              </p>
            ) : null}
            {product.isPreorder ? (
              <div className="border border-forest/15 bg-sage/50 px-4 py-3.5">
                <p className="text-[10px] uppercase tracking-[1.4px] text-forest">{t("preorder.badge")}</p>
                <p className="mt-1.5 text-[14px] leading-[1.55] text-forest">{t("preorder.shippingNotice")}</p>
                <p className="mt-1 text-[12px] text-muted">
                  {preorderEnded ? t("preorder.ended") : t("preorder.endsOn")}
                </p>
              </div>
            ) : !soldOut ? (
              <p className="text-[12px] text-muted">
                {stockLabel === "in_stock" ? t("product.inStock") : t("product.getIn57Days")}
                {stockLabel === "in_stock" && quantityLeft > 0 && quantityLeft <= 20
                  ? ` · ${t("product.onlyLeftInStock", { count: quantityLeft })}`
                  : ""}
              </p>
            ) : (
              <p className="text-[12px] text-muted">{t("product.soldOut")}</p>
            )}

            {product.weight ? (
              <div className="flex flex-col gap-2">
                <p className="text-[10px] tracking-[1.4px] text-forest uppercase">{t("design.chooseSize")}</p>
                <div className="flex items-center justify-between border border-forest px-[18px] py-3.5 text-[14px]">
                  <span>{product.weight}</span>
                  <span className="text-[12px] text-muted">{t("design.selected")}</span>
                </div>
              </div>
            ) : null}

            {productBundles.length > 0 ? (
              <div className="flex flex-col gap-2">
                <p className="text-[10px] tracking-[1.4px] text-forest uppercase">{t("product.offers")}</p>
                {productBundles.map((bundle) => {
                  const percent = Number(bundle.discountPercent);
                  const qty = bundle.minQuantity;
                  const savings = (price * qty * percent) / 100;
                  return (
                    <p key={bundle.id} className="text-[14px] text-forest">
                      {t("product.buySaveExact", { min: qty, currency: currencySymbol, amount: formatAmount(savings) })}
                    </p>
                  );
                })}
              </div>
            ) : null}

            {(product.isPreorder ? preorderPurchasable : !soldOut) ? (
              <AddToCartForm
                productId={product.id}
                productName={displayName}
                quantityLeft={product.isPreorder ? 99 : quantityLeft}
                price={product.isPreorder ? (preorderPrice ?? payPrice) : payPrice}
                currency={product.currency}
                addLabel={product.isPreorder ? t("preorder.cta") : undefined}
                hideStockHint={product.isPreorder}
              />
            ) : (
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="btn-sold-out h-[52px] min-h-[52px] text-[14px]"
              >
                {product.isPreorder
                  ? preorderEnded
                    ? t("preorder.ended")
                    : t("preorder.priceSoon")
                  : t("product.soldOut")}
              </button>
            )}

            <p className="text-[12px] text-muted">{t("design.shippingNote")}</p>
            <p className="text-[12px] text-muted">
              {product.isPreorder ? t("preorder.shippingNotice") : t("product.shipsIn12Days")}
            </p>

            <div className="border-b border-border-divider py-[18px]">
              <h2 className="font-display text-[25px] font-medium leading-[1.03] text-forest">{t("design.storyTitle")}</h2>
              <p className="mt-3 whitespace-pre-line text-[14px] leading-[1.6] text-muted">
                {localizedDescription ?? t("product.noDescription")}
              </p>
            </div>
            <Link href={`${prefix}/shipping-policy`} className="store-link flex items-center justify-between border-b border-border-divider py-3 text-[14px] text-forest">
              <span>{t("design.shippingReturns")}</span>
              <span className="text-[19px]" aria-hidden>↗</span>
            </Link>
          </div>
        </div>
      </section>

      <BrewingGuide locale={locale} tone="sage" />
      <PeopleAlsoBought locale={locale} products={relatedCards} />

      <section className="bg-cream">
        <div className="mx-auto w-full max-w-[1440px] px-6 py-12 lg:px-16">
          <ProductReviewsSection
            productId={product.id}
            productName={product.name}
            initialReviews={reviewList}
            initialAverage={reviewAverage}
            initialCount={reviewList.length}
            defaultAuthorEmail={user?.email}
            defaultAuthorName={user?.name}
          />
        </div>
      </section>

      <NewsletterBand locale={locale} />

      <Footer locale={locale} />
    </div>
  );
}
