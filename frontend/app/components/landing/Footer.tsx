"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "@/lib/translation-context";
import type { Locale } from "@/lib/locale";
import { BrandLockup } from "@/app/components/storefront/brand-lockup";
import { categoryHref, useCategoryNav, useInstagramUsername } from "@/app/components/storefront/category-nav";

const discoverLinks = [
  { path: "about", labelKey: "design.navRoots" },
  { path: "#brewing", labelKey: "design.howToBrew", hash: true },
  { path: "blog", labelKey: "design.journal" },
] as const;

const helpLinks = [
  { path: "contact", labelKey: "footer.contact" },
  { path: "shipping-policy", labelKey: "footer.shippingPolicy" },
  { path: "account/orders", labelKey: "footer.orders" },
] as const;

export function Footer({ locale }: { locale: Locale }) {
  const { t } = useTranslation();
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
          </nav>
        </div>
      </footer>
    );
  }

  const shopLinks = categories.map((category) => ({
    href: categoryHref(locale, category.slug),
    label: category.name,
  }));
  const columns = [
    { title: t("design.footerShop"), links: shopLinks },
    {
      title: t("design.footerDiscover"),
      links: discoverLinks.map((link) => ({
        href: "hash" in link && link.hash ? `${prefix}${link.path}` : `${prefix}/${link.path}`,
        label: t(link.labelKey),
      })),
    },
    {
      title: t("design.footerHelp"),
      links: helpLinks.map((link) => ({
        href: `${prefix}/${link.path}`,
        label: t(link.labelKey),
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
            <BrandLockup href={prefix} size="footer" tone="cream" label={t("footer.brandName")} />
            <p className="max-w-xs text-[16px] leading-[1.5] text-on-dark">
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
                <h2 className="text-[10px] leading-[1.5] tracking-[1.5px] text-eyebrow-dark uppercase">
                  {column.title}
                </h2>
                <ul className="mt-[15px] flex flex-col gap-4">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="store-link text-[14px] leading-[1.5] text-cream lg:text-[13px]">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-5 border-t border-[#586b58] pt-6 text-[11px] leading-[1.5] text-on-dark lg:flex-row lg:items-center lg:gap-[25px]">
          <p className="flex-1">{t("footer.copyrightLine", { year })}</p>
          <nav className="flex flex-wrap gap-6 text-[12px] text-cream">
            <Link href={`${prefix}/privacy`} className="store-link">{t("footer.privacy")}</Link>
            <Link href={`${prefix}/terms`} className="store-link">{t("footer.termsOfService")}</Link>
            <a href={`https://www.instagram.com/${encodeURIComponent(instagramUsername)}/`} target="_blank" rel="noopener noreferrer" className="store-link">
              {t("design.instagram")} ↗
            </a>
            <Link href={switchLocalePath} className="store-link">
              {locale.toUpperCase()}
            </Link>
          </nav>
          <p className="text-[12px]">{t("design.region")}</p>
        </div>
        <p className="max-w-xl text-[11px] leading-[1.55] text-on-dark">{t("footer.companyBaseInfo")}</p>
      </div>
    </footer>
  );
}
