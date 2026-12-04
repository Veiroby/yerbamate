import { prisma } from "@/lib/db";
import { createT, getTranslations, type Locale } from "@/lib/i18n";
import { NewsletterSignup } from "@/app/components/newsletter-signup";

const POPUP_TITLE_DEFAULT = "Join YerbaTea Community";
const POPUP_DESCRIPTION_DEFAULT =
  "Subscribe to our newsletter and get an exclusive discount on your first order!";

/** Terracotta newsletter band. Localized copy, overridden by Admin → Email popup title/description when customized. */
export async function NewsletterBand({ locale }: { locale: Locale }) {
  const [translations, settings] = await Promise.all([
    getTranslations(locale),
    prisma.siteSettings.findUnique({ where: { id: "default" } }),
  ]);
  const t = createT(translations);
  const customTitle = settings?.popupTitle?.trim();
  const customBody = settings?.popupDescription?.trim();
  const title = customTitle && customTitle !== POPUP_TITLE_DEFAULT ? customTitle : t("design.newsTitle");
  const body = customBody && customBody !== POPUP_DESCRIPTION_DEFAULT ? customBody : t("design.newsBody");

  return (
    <section className="bg-terracotta text-cream">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-6 py-11 lg:flex-row lg:items-center lg:gap-[90px] lg:px-16 lg:py-[62px]">
        <div className="flex flex-1 flex-col gap-4">
          <p className="text-[10px] leading-[1.5] tracking-[2px] uppercase">{t("design.newsEyebrow")}</p>
          <h2 className="font-display text-[40px] font-medium leading-[1.05] lg:text-[51px]">{title}</h2>
          <p className="text-[14px] leading-[1.55]">{body}</p>
        </div>
        <NewsletterSignup variant="band" />
      </div>
    </section>
  );
}
