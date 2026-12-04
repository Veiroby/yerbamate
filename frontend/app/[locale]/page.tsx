import Image from "next/image";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { hasAdminAccess } from "@/lib/admin-access";
import { SiteHeader } from "@/app/components/site-header";
import { Footer } from "@/app/components/landing/Footer";
import { InstagramGridSection } from "@/app/components/landing/InstagramGridSection";
import { ProductCard, type ProductCardData } from "@/app/components/product-card";
import { StackedProductCarousel } from "@/app/components/storefront/stacked-product-carousel";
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
import { getHomeDeckProducts, type HomeCarouselProduct } from "@/lib/home-carousel-products";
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

  const [user, translations, decks, stockBySlug, instagramFeed] = await Promise.all([
    getCurrentUser(),
    getTranslations(locale),
    getHomeDeckProducts(),
    getInventoryStockBySlug(),
    readCachedInstagramFeed(),
  ]);
  const t = createT(translations);
  const prefix = `/${locale}`;
  const sections = [
    {
      key: "yerba",
      eyebrow: t("home.sections.yerba.eyebrow"),
      title: t("home.sections.yerba.title"),
      href: `${prefix}/yerba-mate`,
      products: decks.yerba.map((product) => toCard(product, locale, stockBySlug)),
    },
    {
      key: "gourds",
      eyebrow: t("home.sections.gourds.eyebrow"),
      title: t("home.sections.gourds.title"),
      href: `${prefix}/mate-gourds`,
      products: decks.gourds.map((product) => toCard(product, locale, stockBySlug)),
    },
    {
      key: "more",
      eyebrow: t("home.sections.more.eyebrow"),
      title: t("home.sections.more.title"),
      href: `${prefix}/products`,
      products: decks.more.map((product) => toCard(product, locale, stockBySlug)),
    },
  ].filter((section) => section.products.length > 0);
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

        {sections.map((section) => (
          <section key={section.key} id={section.key === "yerba" ? "shop" : undefined} className="bg-cream">
            <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-6 py-12 md:gap-12 md:py-16 lg:px-16 lg:py-[85px]">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div className="flex flex-col gap-3">
                  <p className="eyebrow text-forest">{section.eyebrow}</p>
                  <h2 className="font-display text-[42px] font-medium leading-[1.05] text-forest lg:text-[58px]">{section.title}</h2>
                </div>
                <Link href={section.href} className="store-link text-[14px] text-forest">
                  {t("home.sections.viewAll")}  ↗
                </Link>
              </div>
              <div className="md:hidden">
                <StackedProductCarousel
                  products={section.products}
                  previousLabel={t("home.sections.previous")}
                  nextLabel={t("home.sections.next")}
                />
              </div>
              <div className="hidden md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-12 lg:grid-cols-3 lg:gap-x-8">
                {section.products.map((product) => (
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
