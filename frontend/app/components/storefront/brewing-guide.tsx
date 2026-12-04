"use client";

import Link from "next/link";
import { useTranslation } from "@/lib/translation-context";

type Props = {
  locale: string;
  tone?: "cream" | "sage";
};

export function BrewingGuide({ locale, tone = "cream" }: Props) {
  const { t } = useTranslation();
  const steps = [
    { n: "01", title: t("design.brew1Title"), body: t("design.brew1Body") },
    { n: "02", title: t("design.brew2Title"), body: t("design.brew2Body") },
    { n: "03", title: t("design.brew3Title"), body: t("design.brew3Body") },
  ];

  return (
    <section id="brewing" className={tone === "sage" ? "bg-sage" : "bg-cream"}>
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-6 py-12 lg:gap-[42px] lg:px-16 lg:py-[85px]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-[30px]">
          <div className="flex flex-col gap-2.5">
            <p className="eyebrow text-forest">{t("design.brewEyebrow")}</p>
            <h2 className="font-display text-[42px] font-medium leading-[1.03] text-forest lg:text-[58px]">
              {t("design.brewTitle")}
            </h2>
          </div>
          <Link href={`/${locale}/about`} className="store-link text-[14px] leading-[1.5] text-forest">
            {t("design.brewLink")}  ↗
          </Link>
        </div>
        <ol className="flex flex-col gap-[30px] lg:flex-row lg:gap-[50px]">
          {steps.map((step) => (
            <li key={step.n} className="flex flex-1 flex-col gap-3">
              <div className="border-b border-border-divider pb-4">
                <span className="font-display text-[35px] font-medium leading-[1.03] text-terracotta">{step.n}</span>
              </div>
              <h3 className="font-display text-[31px] font-medium leading-[1.03] text-forest lg:text-[32px]">{step.title}</h3>
              <p className="text-[15px] leading-[1.6] text-muted lg:text-[14px]">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
