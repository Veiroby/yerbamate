"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "@/lib/translation-context";
import type { Locale } from "@/lib/locale";
import { BrandLockup } from "@/app/components/storefront/brand-lockup";
import { categoryHref, categoryLabel, useCategoryNav, useInstagramUsername } from "@/app/components/storefront/category-nav";
import { contentAttrs } from "@/lib/content-attrs";
import { contentHref } from "@/lib/content-href";
import { RegionSwitcher } from "@/app/components/store-region/store-region";

const discoverLinks = [
  { id: "footer.roots", labelKey: "design.navRoots", hrefKey: "design.navRootsHref" },
  { id: "footer.brew", labelKey: "design.howToBrew", hrefKey: "design.howToBrewHref" },
  { id: "footer.journal", labelKey: "design.journal", hrefKey: "design.journalHref" },
] as const;

const helpLinks = [
  { id: "footer.contact", labelKey: "footer.contact", hrefKey: "footer.contactHref" },
  { id: "footer.shipping", labelKey: "footer.shippingPolicy", hrefKey: "footer.shippingPolicyHref" },
] as const;

type FooterLink = {
  href: string;
  label: string;
  contentId?: string;
  labelKey?: string;
  hrefKey?: string;
  hrefValue?: string;
};

export function Footer({ locale }: { locale: Locale }) {
  const { t, translations } = useTranslation();
  const categories = useCategoryNav();
  const instagramUsername = useInstagramUsername();
  const pathname = usePathname();
  const year = new Date().getFullYear();
  const prefix = `/${locale}`;
  const isCheckout = /\/checkout\/?$/.test(pathname ?? "");
  const otherLocale: Locale = locale === "lv" ? "en" : "lv";
  const switchLocalePath = (pathname ?? prefix).replace(new RegExp(`^/${locale}(/|$)`), `/${otherLocale}$1`);

  if (isCheckout) {
    return (
      <footer className="bg-forest text-on-dark">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-6 py-7 text-[12px] leading-[1.5] lg:flex-row lg:items-center lg:gap-10 lg:px-16 lg:py-7">
          <p className="flex-1 text-[11px]">{t("footer.copyrightLine", { year })}</p>
          <nav className="flex gap-6 lg:gap-8">
            <Link href={`${prefix}/privacy`} className="store-link text-cream">{t("footer.privacy")}</Link>
            <Link href={`${prefix}/terms`} className="store-link text-cream">{t("footer.termsOfService")}</Link>
            <Link href={`${prefix}/contact`} className="store-link text-cream">{t("footer.contact")}</Link>
            <RegionSwitcher variant="text" tone="cream" />
          </nav>
        </div>
      </footer>
    );
  }

  const shopLinks = categories.map((category) => ({
    href: categoryHref(locale, category.slug),
    label: categoryLabel(category, t),
  }));
  const columns = [
    {
      titleId: "footer.shopTitle",
      titleKey: "design.footerShop",
      title: t("design.footerShop"),
      links: shopLinks.map((link): FooterLink => ({ href: link.href, label: link.label })),
    },
    {
      titleId: "footer.discoverTitle",
      titleKey: "design.footerDiscover",
      title: t("design.footerDiscover"),
      links: discoverLinks.map((link): FooterLink => ({
        href: contentHref(locale, t(link.hrefKey)),
        label: t(link.labelKey),
        labelKey: link.labelKey,
        hrefKey: link.hrefKey,
        hrefValue: t(link.hrefKey),
        contentId: link.id,
      })),
    },
    {
      titleId: "footer.helpTitle",
      titleKey: "design.footerHelp",
      title: t("design.footerHelp"),
      links: helpLinks.map((link): FooterLink => ({
        href: contentHref(locale, t(link.hrefKey)),
        label: t(link.labelKey),
        labelKey: link.labelKey,
        hrefKey: link.hrefKey,
        hrefValue: t(link.hrefKey),
        contentId: link.id,
      })),
    },
  ];
  const tagline = t("footer.tagline")
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <footer className="bg-forest text-cream">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-9 px-6 py-10 lg:gap-[55px] lg:px-16 lg:pb-7 lg:pt-16">
        <div className="flex flex-col gap-9 lg:flex-row lg:gap-20">
          <div className="flex flex-1 flex-col gap-4">
            <BrandLockup href={prefix} size="footer" tone="cream" label={t("footer.brandName")} contentId="header.brand" />
            <p
              className="max-w-xs text-[16px] leading-[1.5] text-on-dark"
              {...contentAttrs("footer.tagline", "footer.tagline", translations["footer.tagline"] ?? t("footer.tagline"), { multiline: true })}
            >
              {tagline.map((line, index) => (
                <span key={line}>
                  {index > 0 ? <br /> : null}
                  {line}
                </span>
              ))}
            </p>
          </div>
          <div className="flex flex-wrap gap-x-7 gap-y-6 lg:flex-nowrap lg:gap-20">
            {columns.map((column) => (
              <div key={column.title} className="w-[159px] lg:w-[178px]">
                <h2
                  className="text-[10px] leading-[1.5] tracking-[1.5px] text-eyebrow-dark uppercase"
                  {...contentAttrs(column.titleId, column.titleKey, column.title)}
                >
                  {column.title}
                </h2>
                <ul className="mt-[15px] flex flex-col gap-4">
                  {column.links.map((link) => (
                    <li key={`${link.href}-${link.label}`}>
                      {link.contentId && link.labelKey && link.hrefKey ? (
                        <Link
                          href={link.href}
                          className="store-link text-[14px] leading-[1.5] text-cream lg:text-[13px]"
                          {...contentAttrs(link.contentId, link.labelKey, link.label, {
                            type: "link",
                            hrefKey: link.hrefKey,
                            hrefValue: link.hrefValue,
                          })}
                        >
                          <span data-content-label>{link.label}</span>
                        </Link>
                      ) : (
                        <Link href={link.href} className="store-link text-[14px] leading-[1.5] text-cream lg:text-[13px]">
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-5 border-t border-[#586b58] pt-6 text-[11px] leading-[1.5] text-on-dark lg:flex-row lg:items-center lg:gap-[25px]">
          <p
            className="flex-1"
            {...contentAttrs("footer.copyright", "footer.copyrightLine", translations["footer.copyrightLine"] ?? "", { template: true })}
          >
            {t("footer.copyrightLine", { year })}
          </p>
          <nav className="flex flex-wrap gap-6 text-[12px] text-cream">
            <Link
              href={contentHref(locale, t("footer.privacyHref"))}
              className="store-link"
              {...contentAttrs("footer.privacy", "footer.privacy", t("footer.privacy"), {
                type: "link",
                hrefKey: "footer.privacyHref",
                hrefValue: t("footer.privacyHref"),
              })}
            >
              <span data-content-label>{t("footer.privacy")}</span>
            </Link>
            <Link
              href={contentHref(locale, t("footer.termsHref"))}
              className="store-link"
              {...contentAttrs("footer.terms", "footer.termsOfService", t("footer.termsOfService"), {
                type: "link",
                hrefKey: "footer.termsHref",
                hrefValue: t("footer.termsHref"),
              })}
            >
              <span data-content-label>{t("footer.termsOfService")}</span>
            </Link>
            <a href={`https://www.instagram.com/${encodeURIComponent(instagramUsername)}/`} target="_blank" rel="noopener noreferrer" className="store-link">
              <span {...contentAttrs("footer.instagram", "design.instagram", t("design.instagram"))}>{t("design.instagram")}</span>
              {" ↗"}
            </a>
            <Link href={switchLocalePath} className="store-link">
              {locale.toUpperCase()}
            </Link>
            <RegionSwitcher variant="text" tone="cream" />
          </nav>
          <p className="text-[12px]" {...contentAttrs("footer.region", "design.region", t("design.region"))}>
            {t("design.region")}
          </p>
        </div>
        <p
          className="max-w-xl text-[11px] leading-[1.55] text-on-dark"
          {...contentAttrs("footer.company", "footer.companyBaseInfo", t("footer.companyBaseInfo"), { multiline: true })}
        >
          {t("footer.companyBaseInfo")}
        </p>
      </div>
    </footer>
  );
}
