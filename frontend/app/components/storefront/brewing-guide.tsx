"use client";

import Link from "next/link";
import { useTranslation } from "@/lib/translation-context";
import { contentAttrs } from "@/lib/content-attrs";
import { contentHref } from "@/lib/content-href";

type Props = {
  locale: string;
  tone?: "cream" | "sage";
};

export function BrewingGuide({ locale, tone = "cream" }: Props) {
  const { t } = useTranslation();
  const steps = [
    { n: "01", titleId: "brew.1.title", titleKey: "design.brew1Title", bodyId: "brew.1.body", bodyKey: "mateGuide.step1", title: t("design.brew1Title"), body: t("mateGuide.step1") },
    { n: "02", titleId: "brew.2.title", titleKey: "design.brew2Title", bodyId: "brew.2.body", bodyKey: "mateGuide.step3", title: t("design.brew2Title"), body: t("mateGuide.step3") },
    { n: "03", titleId: "brew.3.title", titleKey: "design.brew3Title", bodyId: "brew.3.body", bodyKey: "mateGuide.step6", title: t("design.brew3Title"), body: t("mateGuide.step6") },
  ];

  return (
    <section id="brewing" className={tone === "sage" ? "bg-sage" : "bg-cream"}>
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-6 py-12 lg:gap-[42px] lg:px-16 lg:py-[85px]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-[30px]">
          <div className="flex flex-col gap-2.5">
            <p className="eyebrow text-forest" {...contentAttrs("brew.eyebrow", "design.brewEyebrow", t("design.brewEyebrow"))}>
              {t("design.brewEyebrow")}
            </p>
            <h2
              className="font-display text-[42px] font-medium leading-[1.03] text-forest lg:text-[58px]"
              {...contentAttrs("brew.title", "design.brewTitle", t("design.brewTitle"))}
            >
              {t("design.brewTitle")}
            </h2>
          </div>
          <Link
            href={contentHref(locale, t("design.brewHref"))}
            className="store-link text-[14px] leading-[1.5] text-forest"
            {...contentAttrs("brew.link", "design.brewLink", t("design.brewLink"), {
              type: "link",
              hrefKey: "design.brewHref",
              hrefValue: t("design.brewHref"),
            })}
          >
            <span data-content-label>{t("design.brewLink")}</span>
            {"  ↗"}
          </Link>
        </div>
        <ol className="flex flex-col gap-[30px] lg:flex-row lg:gap-[50px]">
          {steps.map((step) => (
            <li key={step.n} className="flex flex-1 flex-col gap-3">
              <div className="border-b border-border-divider pb-4">
                <span className="font-display text-[35px] font-medium leading-[1.03] text-terracotta">{step.n}</span>
              </div>
              <h3
                className="font-display text-[31px] font-medium leading-[1.03] text-forest lg:text-[32px]"
                {...contentAttrs(step.titleId, step.titleKey, step.title)}
              >
                {step.title}
              </h3>
              <p
                className="text-[15px] leading-[1.6] text-muted lg:text-[14px]"
                {...contentAttrs(step.bodyId, step.bodyKey, step.body, { multiline: true })}
              >
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
