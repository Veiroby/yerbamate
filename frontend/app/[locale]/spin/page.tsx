import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";
import { Footer } from "@/app/components/landing/Footer";
import SpinToWinGame from "@/components/spin-to-win/SpinToWinGame";
import { getCurrentUser } from "@/lib/auth";
import { hasAdminAccess } from "@/lib/admin-access";
import { isValidLocale, getTranslations, createT } from "@/lib/i18n";
import {
  WHEEL_BIND_CODE_TO_EMAIL,
  WHEEL_CODE_VALID_DAYS,
  WHEEL_CODES_APPLY_TO_PREORDER,
} from "@/lib/wheel/config";
import { loadInStockPools } from "@/lib/wheel/pools";

export const dynamic = "force-dynamic";

const baseUrl = "https://www.yerbatea.lv";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: localeParam } = await params;
  if (!isValidLocale(localeParam)) return {};
  const locale = localeParam;
  const title = locale === "lv" ? "Laimes rats | YerbaTea" : "Spin to win | YerbaTea";
  const description =
    locale === "lv"
      ? "Griez YerbaTea laimes ratu un laimē atlaidi, bezmaksas piegādi, yerba tēju vai mate trauku."
      : "Spin the YerbaTea wheel and win a discount, free shipping, yerba tea or a mate gourd.";
  const canonical = `${baseUrl}/${locale}/spin`;
  return {
    title,
    description,
    alternates: {
      canonical,
      languages: { lv: `${baseUrl}/lv/spin`, en: `${baseUrl}/en/spin` },
    },
    openGraph: { title, description, url: canonical, type: "website" },
  };
}

export default async function SpinPage({ params }: Props) {
  const { locale } = await params;
  if (!isValidLocale(locale)) return null;
  const [user, translations, pools] = await Promise.all([
    getCurrentUser(),
    getTranslations(locale),
    loadInStockPools(locale),
  ]);
  const t = createT(translations);
  const prefix = `/${locale}`;
  const lv = locale === "lv";

  const rules = lv
    ? [
        "Viens grieziens katrai e-pasta adresei.",
        `Atlaides un bezmaksas piegādes kodi ir vienreizēji un derīgi ${WHEEL_CODE_VALID_DAYS} dienas.`,
        WHEEL_BIND_CODE_TO_EMAIL
          ? "Kods der tikai pasūtījumam ar to pašu e-pastu, ar kuru griezi ratu."
          : "Kodu var izmantot viens pasūtījums.",
        WHEEL_CODES_APPLY_TO_PREORDER
          ? "Kods attiecas arī uz priekšpasūtījuma precēm."
          : "Kods attiecas uz noliktavā esošām precēm, nevis tikai uz priekšpasūtījumu.",
        "Bezmaksas mate trauku vai tēju saņemsi, atbildot uz e-pastu ar vārdu, uzvārdu, tālruni un pakomāta adresi.",
        "Ja izvēlētā balva vairs nav noliktavā, tās vietā piešķiram bezmaksas tēju vai 20% atlaidi.",
      ]
    : [
        "One spin per email address.",
        `Discount and free-shipping codes are single-use and valid for ${WHEEL_CODE_VALID_DAYS} days.`,
        WHEEL_BIND_CODE_TO_EMAIL
          ? "A code works only on an order that uses the same email address that spun the wheel."
          : "One order can use the code.",
        WHEEL_CODES_APPLY_TO_PREORDER
          ? "The code also applies to pre-order items."
          : "The code applies to in-stock items, not to a pre-order-only basket.",
        "To receive a free gourd or tea, reply to the prize email with your full name, phone number and parcel locker address.",
        "If the drawn prize is no longer in stock, it becomes a free tea or 20% off.",
      ];

  return (
    <div className="min-h-screen bg-cream text-forest">
      <SiteHeader user={user ? { isAdmin: hasAdminAccess(user) } : null} locale={locale} />
      <main className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-16 lg:py-12">
        <nav className="mb-6 text-[12px] text-muted" aria-label="Breadcrumb">
          <Link href={prefix} className="store-link">{t("nav.home")}</Link>
          <span>{"  /  "}</span>
          <span>{t("nav.spin")}</span>
        </nav>
        {/* Shareable page. The rounded popup lives in the locale layout and does not auto-open here. */}
        <SpinToWinGame
          lang={locale}
          variant="page"
          pools={pools}
          shopHref={`${prefix}/products`}
          privacyHref={`${prefix}/privacy`}
          rulesHref={`${prefix}/spin#spin-rules`}
        />
        <section id="spin-rules" className="stw-rules" aria-labelledby="spin-rules-title">
          <h2 id="spin-rules-title">{lv ? "Spēles noteikumi" : "Game rules"}</h2>
          <ul>
            {rules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      </main>
      <Footer locale={locale} />
    </div>
  );
}
