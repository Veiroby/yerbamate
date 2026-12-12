import { prisma } from "@/lib/db";
import { createT, getTranslations, type Locale } from "@/lib/i18n";
import { contentAttrs } from "@/lib/content-attrs";
import { newsFieldValue } from "@/lib/news-copy";
import { NewsletterSignup } from "@/app/components/newsletter-signup";

/** Terracotta newsletter band. A per-locale content override wins; otherwise a customized popup title still applies. */
export async function NewsletterBand({ locale }: { locale: Locale }) {
  const [translations, settings, overrides] = await Promise.all([
    getTranslations(locale),
    prisma.siteSettings.findUnique({ where: { id: "default" } }),
    prisma.translation.findMany({
      where: { locale, key: { in: ["design.newsTitle", "design.newsBody"] } },
      select: { key: true, value: true },
    }),
  ]);
  const t = createT(translations);
  const override = new Map(overrides.map((row) => [row.key, row.value]));
  const title = newsFieldValue({
    key: "design.newsTitle",
    translated: t("design.newsTitle"),
    override: override.has("design.newsTitle") ? override.get("design.newsTitle") : undefined,
    settingsValue: settings?.popupTitle,
  });
  const body = newsFieldValue({
    key: "design.newsBody",
    translated: t("design.newsBody"),
    override: override.has("design.newsBody") ? override.get("design.newsBody") : undefined,
    settingsValue: settings?.popupDescription,
  });

  return (
    <section className="bg-terracotta text-cream">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-6 py-11 lg:flex-row lg:items-center lg:gap-[90px] lg:px-16 lg:py-[62px]">
        <div className="flex flex-1 flex-col gap-4">
          <p
            className="text-[10px] leading-[1.5] tracking-[2px] uppercase"
            {...contentAttrs("news.eyebrow", "design.newsEyebrow", t("design.newsEyebrow"))}
          >
            {t("design.newsEyebrow")}
          </p>
          <h2
            className="font-display text-[40px] font-medium leading-[1.05] lg:text-[51px]"
            {...contentAttrs("news.title", "design.newsTitle", title)}
          >
            {title}
          </h2>
          <p className="text-[14px] leading-[1.55]" {...contentAttrs("news.body", "design.newsBody", body, { multiline: true })}>
            {body}
          </p>
        </div>
        <NewsletterSignup variant="band" />
      </div>
    </section>
  );
}
