import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/app/components/site-header";
import { Footer } from "@/app/components/landing/Footer";
import { PreorderPageClient, type PreorderFilter } from "@/app/components/preorder/PreorderPageClient";
import { getCurrentUser } from "@/lib/auth";
import { hasAdminAccess } from "@/lib/admin-access";
import { createT, getTranslations, isValidLocale } from "@/lib/i18n";
import type { Locale } from "@/lib/locale";
import { getPreorderCampaign, listStorefrontPreorderProducts, preorderCopy } from "@/lib/preorder";
import { campaignHasEnded } from "@/lib/preorder-pricing";

export const dynamic = "force-dynamic";

const baseUrl = "https://www.yerbatea.lv";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<{ type?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: localeParam } = await params;
  if (!isValidLocale(localeParam)) return {};
  const locale = localeParam as Locale;
  const translations = await getTranslations(locale);
  const t = createT(translations);
  const canonical = `${baseUrl}/${locale}/preorder`;
  return {
    title: t("preorder.metaTitle"),
    description: t("preorder.metaDescription"),
    alternates: {
      canonical,
      languages: {
        lv: `${baseUrl}/lv/preorder`,
        en: `${baseUrl}/en/preorder`,
      },
    },
  };
}

export default async function PreorderRoute({ params, searchParams }: Props) {
  const { locale: localeParam } = await params;
  if (!isValidLocale(localeParam)) notFound();
  const locale = localeParam as Locale;
  const sp = (await searchParams) ?? {};
  const initialFilter: PreorderFilter = sp.type === "gourd" || sp.type === "bombilla" ? sp.type : "all";

  const [user, translations, campaign, products] = await Promise.all([
    getCurrentUser(),
    getTranslations(locale),
    getPreorderCampaign(),
    listStorefrontPreorderProducts(locale),
  ]);
  const t = createT(translations);
  const endsAtMs = campaign.endsAt.getTime();

  return (
    <div className="min-h-screen bg-cream text-forest">
      <SiteHeader user={user ? { isAdmin: hasAdminAccess(user) } : null} locale={locale} />
      <main>
        <PreorderPageClient
          locale={locale}
          copy={preorderCopy(
            t,
            locale,
            endsAtMs,
            locale === "en" ? campaign.shippingEstimateEn : campaign.shippingEstimateLv,
          )}
          products={products}
          endsAtMs={endsAtMs}
          initialEnded={campaignHasEnded(endsAtMs)}
          initialFilter={initialFilter}
        />
      </main>
      <Footer locale={locale} />
    </div>
  );
}
