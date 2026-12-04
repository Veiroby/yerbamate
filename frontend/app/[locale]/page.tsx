import Image from "next/image";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { hasAdminAccess } from "@/lib/admin-access";
import { SiteHeader } from "@/app/components/site-header";
import { Footer } from "@/app/components/landing/Footer";
import { InstagramGridSection } from "@/app/components/landing/InstagramGridSection";
import { ProductCard, type ProductCardData } from "@/app/components/product-card";
import { BrewingGuide } from "@/app/components/storefront/brewing-guide";
import { NewsletterBand } from "@/app/components/storefront/newsletter-band";
import { getInstagramUsername } from "@/lib/instagram";
import { HashScroll } from "@/app/components/storefront/hash-scroll";
import { HomeHero } from "@/app/components/storefront/home-hero";
import { readCachedInstagramFeed } from "@/lib/instagram-feed";
import type { Metadata } from "next";
import type { Locale } from "@/lib/i18n";
import { getTranslations, createT, isValidLocale } from "@/lib/i18n";
import { productListingImageAlt } from "@/lib/seo-yerba";
import { getHomeEssentialsProducts, type HomeCarouselProduct } from "@/lib/home-carousel-products";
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

  const [user, translations, products, stockBySlug, instagramFeed] = await Promise.all([
    getCurrentUser(),
    getTranslations(locale),
    getHomeEssentialsProducts(4),
    getInventoryStockBySlug(),
    readCachedInstagramFeed(),
  ]);
  const t = createT(translations);
  const cards = products.map((p) => toCard(p, locale, stockBySlug));
  const prefix = `/${locale}`;
  const heroImage = mediaSrc(t("design.heroImage"), "/images/hero-roberts-lifestyle.jpg");
  const heroImageMobile = mediaSrc(t("design.heroImageMobile"), heroImage);
  const rootLines = `${t("design.rootsLine1")}\n${t("design.rootsLine2")}`
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean);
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
          shopHref={`${prefix}/products`}
          imageAlt={t("hero.imageAlt")}
          imageSrc={heroImage}
          mobileImageSrc={heroImageMobile}
          socialProof={t("hero.socialProof")}
          followersTemplate={t("hero.followersLine")}
          profile={instagramFeed.profile}
          posts={instagramFeed.posts}
          instagramUsername={getInstagramUsername()}
        />

        <section id="shop" className="bg-cream">
          <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-7 px-6 py-12 lg:gap-9 lg:px-16 lg:pb-[88px] lg:pt-[86px]">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex flex-col gap-2.5">
                <p className="eyebrow text-forest">{t("design.essentialsEyebrow")}</p>
                <h2 className="font-display text-[42px] font-medium leading-[1.1] text-forest lg:text-[58px]">
                  {t("design.essentialsTitle")}
                </h2>
              </div>
              <Link href={`${prefix}/products`} className="store-link text-[14px] text-forest">
                {t("design.shopAll")}  ↗
              </Link>
            </div>
            {cards.length > 0 ? (
              <div className="grid grid-cols-1 gap-9 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
                {cards.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : null}
          </div>
        </section>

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
            />
          </div>
          <div className="flex flex-col gap-6 bg-forest px-6 py-11 text-cream lg:w-1/2 lg:justify-center lg:gap-[27px] lg:px-[76px] lg:py-[60px]">
            <p className="text-[11px] leading-[1.6] tracking-[2px] text-eyebrow-dark uppercase">{t("design.rootsEyebrow")}</p>
            <h2 className="font-display text-[42px] font-medium leading-[1.03] text-cream lg:text-[64px]">
              {rootLines.map((line, index) => (
                <span key={line}>
                  {index > 0 ? <br /> : null}
                  {line}
                </span>
              ))}
            </h2>
            <p className="whitespace-pre-line text-[16px] leading-[1.6] text-on-dark">{t("about.intro")}</p>
            <Link
              href={`${prefix}/about`}
              className="store-link inline-flex items-center justify-between gap-[30px] border-b border-[#aab69d] py-2.5 text-[14px] text-cream lg:justify-start"
            >
              <span>{t("design.rootsLink")}</span>
              <span className="text-[20px]" aria-hidden>↗</span>
            </Link>
          </div>
        </section>

        <BrewingGuide locale={locale} />

        <InstagramGridSection username={getInstagramUsername()} title="Instagram" locale={locale} />

        <NewsletterBand locale={locale} />
      </main>

      <Footer locale={locale} />
    </div>
  );
}
