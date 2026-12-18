import Image from "next/image";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { hasAdminAccess } from "@/lib/admin-access";
import { SiteHeader } from "@/app/components/site-header";
import { Footer } from "@/app/components/landing/Footer";
import { InstagramGridSection } from "@/app/components/landing/InstagramGridSection";
import { ProductCard, type ProductCardData } from "@/app/components/product-card";
import { HomeProductDeck, type CarouselProduct, type CarouselTone } from "@/app/components/home/StackedCarousel";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { BrewingGuide } from "@/app/components/storefront/brewing-guide";
import { NewsletterBand } from "@/app/components/storefront/newsletter-band";
import { getInstagramUsername } from "@/lib/instagram";
import { HashScroll } from "@/app/components/storefront/hash-scroll";
import { HomeHero } from "@/app/components/storefront/home-hero";
import { readCachedInstagramFeed } from "@/lib/instagram-feed";
import type { Metadata } from "next";
import type { Locale } from "@/lib/i18n";
import { getTranslations, createT, isValidLocale } from "@/lib/i18n";
import { contentAttrs } from "@/lib/content-attrs";
import { contentHref } from "@/lib/content-href";
import { productListingImageAlt } from "@/lib/seo-yerba";
import { getHomeDeckProducts, type HomeCarouselProduct } from "@/lib/home-carousel-products";
import { PreorderCarousel } from "@/app/components/preorder/PreorderCarousel";
import { campaignHasEnded } from "@/lib/preorder-pricing";
import { campaignIsVisible, getPreorderCampaign, listStorefrontPreorderProducts, preorderCopy } from "@/lib/preorder";
import { getInventoryStockBySlug, storefrontOnHand } from "@/lib/shelf-stock";

export const dynamic = "force-dynamic";

function mediaSrc(value: string, fallback: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith("/") || trimmed.startsWith("https://") || trimmed.startsWith("http://")) return trimmed;
  return fallback;
}

/** Local public files can use the image optimizer. Admin URLs stay unoptimized so an unknown host does not break the page. */
function isLocalImage(src: string): boolean {
  return src.startsWith("/") && !src.startsWith("//");
}

function productQuantityLeft(p: HomeCarouselProduct, stockBySlug: Map<string, number>): number {
  const local = p.variants.reduce(
    (sum, v) => sum + v.inventoryItems.reduce((s, i) => s + i.quantity, 0),
    0,
  );
  return storefrontOnHand(stockBySlug, p.slug, p.stockLocation, local);
}

const CARD_TONES: CarouselTone[] = ["warm", "sun", "sand", "rose", "citrus", "leaf", "deep", "amber"];

function plainText(value: string | null | undefined): string {
  return (value ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function toCarousel(
  p: HomeCarouselProduct,
  locale: Locale,
  stockBySlug: Map<string, number>,
  prefix: string,
  index: number,
  badgeLabel: string,
  featuredIds: Set<string>,
): CarouselProduct {
  const loc: "lv" | "en" = locale === "en" ? "en" : "lv";
  const description = plainText(
    loc === "lv" ? p.descriptionLv ?? p.descriptionEn ?? p.description : p.descriptionEn ?? p.descriptionLv ?? p.description,
  );
  const meta = [p.weight?.trim(), (p.origin || p.category?.name || "").trim()].filter(Boolean).join(" · ");
  return {
    id: p.id,
    name: p.name,
    meta: meta || undefined,
    description,
    price: formatMoney(Number(p.price), p.currency),
    image: p.images[0]?.url ?? "",
    imageAlt: productListingImageAlt(loc, p.category?.slug ?? null, p.name, p.images[0]?.altText ?? null),
    badge: p.isBestseller || featuredIds.has(p.id) ? badgeLabel : undefined,
    tone: CARD_TONES[index % CARD_TONES.length],
    href: `${prefix}/products/${encodeURIComponent(p.slug)}`,
    purchasable: productQuantityLeft(p, stockBySlug) > 0,
  };
}

function toCard(p: HomeCarouselProduct, locale: Locale, stockBySlug: Map<string, number>): ProductCardData {
  const loc: "lv" | "en" = locale === "en" ? "en" : "lv";
  const description =
    loc === "lv"
      ? p.descriptionLv ?? p.descriptionEn ?? p.description
      : p.descriptionEn ?? p.descriptionLv ?? p.description;
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    price: Number(p.price),
    bottleDeposit: p.bottleDeposit != null ? Number(p.bottleDeposit) : 0,
    currency: p.currency,
    imageUrl: p.images[0]?.url ?? null,
    imageAlt: productListingImageAlt(loc, p.category?.slug ?? null, p.name, p.images[0]?.altText ?? null),
    categorySlug: p.category?.slug ?? null,
    weight: p.weight ?? null,
    quantityLeft: productQuantityLeft(p, stockBySlug),
    stockLocation: p.stockLocation ?? null,
    description,
    brand: p.brand,
    origin: p.origin,
  };
}

type Props = { params: Promise<{ locale: string }> };

const baseUrl = "https://www.yerbatea.lv";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: localeParam } = await params;
  if (!isValidLocale(localeParam)) return {};
  const locale = localeParam as Locale;

  const title =
    locale === "lv"
      ? "YerbaTea – Premium Yerba Mate tēja un mate trauciņi"
      : "YerbaTea – Premium Yerba Mate Tea & Gourds";

  const description =
    locale === "lv"
      ? "Premium Yerba Mate tēja, mate trauciņi un aksesuāri – ātra piegāde Latvijā. Iepērciet tiešsaistē YerbaTea."
      : "Premium yerba mate tea, gourds & accessories – fast shipping across Europe. Shop YerbaTea.";

  const canonical = `${baseUrl}/${locale}`;

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        lv: `${baseUrl}/lv`,
        en: `${baseUrl}/en`,
      },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function HomePage({ params }: Props) {
  const { locale: localeParam } = await params;
  const locale = (localeParam === "lv" || localeParam === "en" ? localeParam : "lv") as Locale;

  const [user, translations, decks, stockBySlug, instagramFeed, settings, preorderCampaign] = await Promise.all([
    getCurrentUser(),
    getTranslations(locale),
    getHomeDeckProducts(),
    getInventoryStockBySlug(),
    readCachedInstagramFeed(),
    prisma.siteSettings.findUnique({ where: { id: "default" }, select: { homePromoProductIds: true } }),
    getPreorderCampaign(),
  ]);
  const t = createT(translations);
  const prefix = `/${locale}`;
  const featuredIds = new Set((settings?.homePromoProductIds ?? []).filter(Boolean));
  const badgeLabel = t("home.carousel.bestseller");
  const carouselLabels = {
    previous: t("home.sections.previous"),
    next: t("home.sections.next"),
    addToCart: t("home.carousel.add"),
    added: t("home.carousel.added"),
    carousel: t("home.carousel.label"),
    slide: t("home.carousel.slide"),
    role: t("home.carousel.role"),
    position: t("home.carousel.position"),
    addedLive: t("home.carousel.addedLive"),
    soldOut: t("product.soldOut"),
  };
  const sections = [
    {
      key: "yerba",
      eyebrowId: "home.yerba.eyebrow",
      eyebrowKey: "home.sections.yerba.eyebrow",
      titleId: "home.yerba.title",
      titleKey: "home.sections.yerba.title",
      linkId: "home.yerba.viewAll",
      hrefKey: "home.sections.yerba.href",
      eyebrow: t("home.sections.yerba.eyebrow"),
      title: t("home.sections.yerba.title"),
      href: contentHref(locale, t("home.sections.yerba.href")),
      hrefValue: t("home.sections.yerba.href"),
      products: decks.yerba,
    },
    {
      key: "gourds",
      eyebrowId: "home.gourds.eyebrow",
      eyebrowKey: "home.sections.gourds.eyebrow",
      titleId: "home.gourds.title",
      titleKey: "home.sections.gourds.title",
      linkId: "home.gourds.viewAll",
      hrefKey: "home.sections.gourds.href",
      eyebrow: t("home.sections.gourds.eyebrow"),
      title: t("home.sections.gourds.title"),
      href: contentHref(locale, t("home.sections.gourds.href")),
      hrefValue: t("home.sections.gourds.href"),
      products: decks.gourds,
    },
    {
      key: "more",
      eyebrowId: "home.more.eyebrow",
      eyebrowKey: "home.sections.more.eyebrow",
      titleId: "home.more.title",
      titleKey: "home.sections.more.title",
      linkId: "home.more.viewAll",
      hrefKey: "home.sections.more.href",
      eyebrow: t("home.sections.more.eyebrow"),
      title: t("home.sections.more.title"),
      href: contentHref(locale, t("home.sections.more.href")),
      hrefValue: t("home.sections.more.href"),
      products: decks.more,
    },
  ]
    .filter((section) => section.products.length > 0)
    .map((section) => ({
      ...section,
      cards: section.products.map((product) => toCard(product, locale, stockBySlug)),
      slides: section.products.map((product, index) =>
        toCarousel(product, locale, stockBySlug, prefix, index, badgeLabel, featuredIds),
      ),
    }));
  const heroImageValue = t("design.heroImage");
  const heroImage = mediaSrc(heroImageValue, "/images/hero-roberts-lifestyle.jpg");
  const heroImageMobileValue = t("design.heroImageMobile");
  const heroImageMobile = mediaSrc(heroImageMobileValue, heroImage);
  const rootsImage = mediaSrc(t("design.rootsImage"), "/images/roots-anna-park.jpg");

  return (
    <div className="min-h-screen bg-cream text-forest">
      <HashScroll />
      <SiteHeader user={user ? { isAdmin: hasAdminAccess(user) } : null} locale={locale} />

      <main>
        <HomeHero
          locale={locale}
          heading={t("hero.heading")}
          eyebrow={t("hero.eyebrow")}
          subheading={t("hero.subheading")}
          shopLabel={t("hero.shopNow")}
          shopHref={contentHref(locale, t("hero.shopHref"))}
          shopHrefValue={t("hero.shopHref")}
          imageAlt={t("hero.imageAlt")}
          imageSrc={heroImage}
          imageValue={heroImageValue}
          mobileImageSrc={heroImageMobile}
          mobileImageValue={heroImageMobileValue}
          socialProof={t("hero.socialProof")}
          followersTemplate={t("hero.followersLine")}
          profile={instagramFeed.profile}
          posts={instagramFeed.posts}
          instagramUsername={getInstagramUsername()}
        />

        {campaignIsVisible(preorderCampaign) ? (
          <PreorderCarousel
            locale={locale}
            copy={preorderCopy(
              t,
              locale,
              preorderCampaign.endsAt.getTime(),
              locale === "en" ? preorderCampaign.shippingEstimateEn : preorderCampaign.shippingEstimateLv,
            )}
            products={await listStorefrontPreorderProducts(locale)}
            endsAtMs={preorderCampaign.endsAt.getTime()}
            initialEnded={campaignHasEnded(preorderCampaign.endsAt.getTime())}
          />
        ) : null}

        {sections.map((section) => (
          <section key={section.key} id={section.key === "yerba" ? "shop" : undefined} className="bg-cream">
            <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-6 py-12 md:gap-12 md:py-16 lg:px-16 lg:py-[85px]">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div className="flex flex-col gap-3">
                  <p className="eyebrow text-forest" {...contentAttrs(section.eyebrowId, section.eyebrowKey, section.eyebrow)}>
                    {section.eyebrow}
                  </p>
                  <h2
                    className="font-display text-[42px] font-medium leading-[1.05] text-forest lg:text-[58px]"
                    {...contentAttrs(section.titleId, section.titleKey, section.title)}
                  >
                    {section.title}
                  </h2>
                </div>
                <Link
                  href={section.href}
                  className="store-link text-[14px] text-forest"
                  {...contentAttrs(section.linkId, "home.sections.viewAll", t("home.sections.viewAll"), {
                    type: "link",
                    hrefKey: section.hrefKey,
                    hrefValue: section.hrefValue,
                  })}
                >
                  <span data-content-label>{t("home.sections.viewAll")}</span>
                  {"  ↗"}
                </Link>
              </div>
              <div className="md:hidden">
                <HomeProductDeck products={section.slides} labels={carouselLabels} />
              </div>
              <div className="hidden md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-12 lg:grid-cols-3 lg:gap-x-8">
                {section.cards.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          </section>
        ))}

        <section id="roots" className="lg:flex lg:min-h-[640px]">
          <div className="relative h-[350px] lg:h-auto lg:min-h-[640px] lg:w-1/2">
            <Image
              src={rootsImage}
              alt={t("design.rootsLine1")}
              fill
              quality={90}
              unoptimized={!isLocalImage(rootsImage)}
              className="object-cover object-center"
              sizes="(max-width: 1023px) 100vw, 50vw"
              {...contentAttrs("roots.image", "design.rootsImage", t("design.rootsImage"), { type: "image" })}
            />
          </div>
          <div className="flex flex-col gap-6 bg-forest px-6 py-11 text-cream lg:w-1/2 lg:justify-center lg:gap-[27px] lg:px-[76px] lg:py-[60px]">
            <p
              className="text-[11px] leading-[1.6] tracking-[2px] text-eyebrow-dark uppercase"
              {...contentAttrs("roots.eyebrow", "design.rootsEyebrow", t("design.rootsEyebrow"))}
            >
              {t("design.rootsEyebrow")}
            </p>
            <h2 className="font-display text-[42px] font-medium leading-[1.03] text-cream lg:text-[64px]">
              <span {...contentAttrs("roots.line1", "design.rootsLine1", t("design.rootsLine1"))}>{t("design.rootsLine1")}</span>
              <br />
              <span {...contentAttrs("roots.line2", "design.rootsLine2", t("design.rootsLine2"))}>{t("design.rootsLine2")}</span>
            </h2>
            <p
              className="whitespace-pre-line text-[16px] leading-[1.6] text-on-dark"
              {...contentAttrs("story.intro", "about.intro", t("about.intro"), { multiline: true })}
            >
              {t("about.intro")}
            </p>
            <Link
              href={contentHref(locale, t("design.rootsHref"))}
              className="store-link inline-flex items-center justify-between gap-[30px] border-b border-[#aab69d] py-2.5 text-[14px] text-cream lg:justify-start"
              {...contentAttrs("roots.link", "design.rootsLink", t("design.rootsLink"), {
                type: "link",
                hrefKey: "design.rootsHref",
                hrefValue: t("design.rootsHref"),
              })}
            >
              <span data-content-label>{t("design.rootsLink")}</span>
              <span className="text-[20px]" aria-hidden>↗</span>
            </Link>
          </div>
        </section>

        <BrewingGuide locale={locale} />

        <InstagramGridSection username={getInstagramUsername()} locale={locale} />

        <NewsletterBand locale={locale} />
      </main>

      <Footer locale={locale} />
    </div>
  );
}
