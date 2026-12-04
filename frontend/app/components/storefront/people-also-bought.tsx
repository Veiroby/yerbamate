import Link from "next/link";
import { ProductCard, type ProductCardData } from "@/app/components/product-card";
import { createT, getTranslations, type Locale } from "@/lib/i18n";

type Props = {
  locale: Locale;
  products: ProductCardData[];
};

export async function PeopleAlsoBought({ locale, products }: Props) {
  if (products.length === 0) return null;
  const t = createT(await getTranslations(locale));

  return (
    <section className="border-t border-border-section bg-cream">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[30px] px-6 py-12 lg:flex-row lg:gap-12 lg:px-16 lg:py-20">
        <div className="flex w-full flex-col gap-[18px] lg:w-[310px] lg:shrink-0">
          <p className="text-[10px] leading-[1.5] tracking-[1.7px] text-forest uppercase">{t("design.alsoEyebrow")}</p>
          <h2 className="font-display text-[42px] font-medium leading-[1.05] text-forest lg:text-[58px]">
            {t("design.alsoTitle")}
          </h2>
          <p className="text-[14px] leading-[1.55] text-muted">{t("design.alsoBody")}</p>
          <Link href={`/${locale}/products`} className="store-link text-[13px] leading-[1.5] text-forest">
            {t("design.shopAll")}  ↗
          </Link>
        </div>
        <div className="grid flex-1 grid-cols-1 gap-[34px] md:grid-cols-2 md:gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} image="recommend" />
          ))}
        </div>
      </div>
    </section>
  );
}
