import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getTranslations } from "@/lib/i18n";
import { TranslationProvider } from "@/lib/translation-context";
import { NewsletterPopup } from "@/app/components/newsletter-popup";
import { PageMotion } from "@/app/components/storefront/page-motion";
import { CategoryNavProvider } from "@/app/components/storefront/category-nav";
import { StoreRegionDialog, StoreRegionProvider } from "@/app/components/store-region/store-region";
import { getInstagramUsername } from "@/lib/instagram";
import { PreorderNavProvider } from "@/app/components/preorder-nav";
import { SpinToWinPopup } from "@/components/spin-to-win/SpinToWinPopup";
import { campaignIsVisible, getPreorderCampaign } from "@/lib/preorder";
import { detectVisitorMarket } from "@/lib/detect-visitor";
import type { Locale } from "@/lib/i18n";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function LocaleLayout({ children, params }: Props) {
  const { locale: localeParam } = await params;
  const locale = (localeParam === "lv" || localeParam === "en" ? localeParam : null) as Locale | null;
  if (!locale) notFound();

  const [translations, categories, market, preorderCampaign] = await Promise.all([
    getTranslations(locale),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { name: true, slug: true },
    }),
    detectVisitorMarket(),
    getPreorderCampaign(),
  ]);

  return (
    <StoreRegionProvider market={market}>
      <TranslationProvider locale={locale} translations={translations}>
        <CategoryNavProvider categories={categories} instagramUsername={getInstagramUsername()}>
          <PreorderNavProvider visible={campaignIsVisible(preorderCampaign)}>
          <SpinToWinPopup>
          <div className="min-h-screen bg-cream font-sans text-forest">{children}</div>
          <PageMotion />
          <NewsletterPopup />
          <StoreRegionDialog />
          </SpinToWinPopup>
          </PreorderNavProvider>
        </CategoryNavProvider>
      </TranslationProvider>
    </StoreRegionProvider>
  );
}
