import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getTranslations } from "@/lib/i18n";
import { TranslationProvider } from "@/lib/translation-context";
import { NewsletterPopup } from "@/app/components/newsletter-popup";
import { PageMotion } from "@/app/components/storefront/page-motion";
import { CategoryNavProvider } from "@/app/components/storefront/category-nav";
import { getInstagramUsername } from "@/lib/instagram";
import type { Locale } from "@/lib/i18n";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function LocaleLayout({ children, params }: Props) {
  const { locale: localeParam } = await params;
  const locale = (localeParam === "lv" || localeParam === "en" ? localeParam : null) as Locale | null;
  if (!locale) notFound();

  const [translations, categories] = await Promise.all([
    getTranslations(locale),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { name: true, slug: true },
    }),
  ]);

  return (
    <TranslationProvider locale={locale} translations={translations}>
      <CategoryNavProvider categories={categories} instagramUsername={getInstagramUsername()}>
        <div className="min-h-screen bg-cream font-sans text-forest">{children}</div>
        <PageMotion />
        <NewsletterPopup />
      </CategoryNavProvider>
    </TranslationProvider>
  );
}
