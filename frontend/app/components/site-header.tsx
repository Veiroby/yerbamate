"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart-context";
import { useTranslation } from "@/lib/translation-context";
import type { Locale } from "@/lib/locale";
import { scrollToId } from "@/lib/scroll-to";
import { BrandLockup } from "@/app/components/storefront/brand-lockup";
import { categoryHref, useCategoryNav } from "@/app/components/storefront/category-nav";

type SiteHeaderProps = {
  user: { isAdmin: boolean } | null;
  locale: Locale;
};

const menuLinks: { path: string; labelKey: string }[] = [
  { path: "products", labelKey: "nav.products" },
  { path: "about", labelKey: "nav.about" },
  { path: "blog", labelKey: "nav.blog" },
  { path: "contact", labelKey: "nav.contact" },
  { path: "account/orders", labelKey: "footer.orders" },
  { path: "search", labelKey: "nav.search" },
  { path: "account/profile", labelKey: "nav.account" },
];

export function SiteHeader({ user, locale }: SiteHeaderProps) {
  const pathname = usePathname();
  const { itemCount } = useCart();
  const { t } = useTranslation();
  const categories = useCategoryNav();
  const [menuOpen, setMenuOpen] = useState(false);

  const prefix = `/${locale}`;
  const isHome = pathname === prefix || pathname === `${prefix}/`;
  const isCheckout = /\/checkout\/?$/.test(pathname);
  const otherLocale: Locale = locale === "lv" ? "en" : "lv";
  const switchLocalePath = pathname.replace(new RegExp(`^/${locale}(/|$)`), `/${otherLocale}$1`);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const goToSection = (id: string) => (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!isHome) return;
    event.preventDefault();
    setMenuOpen(false);
    scrollToId(id, 400);
  };

  const bagLabel = t("design.bag", { count: itemCount });

  return (
    <header className="bg-cream text-forest">
      <div className="bg-forest px-4 py-[9px] text-center text-cream lg:py-2.5">
        <p className="text-[9px] leading-[1.5] tracking-[1.3px] lg:text-[10px] lg:tracking-[2px]">
          <Link href={`${prefix}/account/profile`} className="store-link text-cream">
            {t("promo.signUpText")} {t("promo.signUpNow")}
          </Link>
        </p>
      </div>

      {isCheckout ? (
        <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center gap-4 px-5 lg:h-[83px] lg:px-16">
          <Link
            href={`${prefix}/cart`}
            data-nav="back"
            className="store-link min-h-11 flex-1 text-[12px] leading-[1.5] lg:text-[13px]"
          >
            <span className="lg:hidden">← {t("design.backToBagShort")}</span>
            <span className="hidden lg:inline">← {t("design.backToBag")}</span>
          </Link>
          <BrandLockup href={prefix} navBack label={t("footer.brandName")} />
          <p className="flex-1 text-right text-[12px] leading-[1.5] lg:text-[13px]">{t("checkout.checkout")}</p>
        </div>
      ) : (
        <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center gap-4 px-5 lg:h-[83px] lg:px-16">
          <div className="flex min-h-11 flex-1 items-center lg:gap-[30px]">
            <button
              type="button"
              className="min-h-11 text-[14px] leading-[1.5] lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="store-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? t("design.close") : t("design.menu")}
            </button>
            <nav className="hidden items-center gap-[30px] text-[13px] leading-[1.5] lg:flex" aria-label={t("design.menu")}>
              <Link href={`${prefix}#shop`} onClick={goToSection("shop")} className="store-link">
                {t("design.navShop")}
              </Link>
              <Link href={`${prefix}#brewing`} onClick={goToSection("brewing")} className="store-link">
                {t("design.navRitual")}
              </Link>
              <Link href={`${prefix}#roots`} onClick={goToSection("roots")} className="store-link">
                {t("design.navRoots")}
              </Link>
            </nav>
          </div>

          <BrandLockup href={prefix} navBack={!isHome} label={t("footer.brandName")} />

          <div className="flex min-h-11 flex-1 items-center justify-end gap-[26px] text-[13px] leading-[1.5]">
            <Link href={`${prefix}/search`} className="store-link hidden lg:inline">
              {t("nav.search")}
            </Link>
            <Link href={`${prefix}/account/profile`} className="store-link hidden lg:inline">
              {t("nav.account")}
            </Link>
            {user?.isAdmin ? (
              <Link href="/admin" className="store-link hidden lg:inline">
                {t("nav.admin")}
              </Link>
            ) : null}
            <Link href={`${prefix}/cart`} className="store-link text-[14px] lg:text-[13px]">
              {bagLabel}
            </Link>
          </div>
        </div>
      )}

      {menuOpen && !isCheckout ? (
        <div id="store-menu" className="fixed inset-x-0 bottom-0 top-[96px] z-50 overflow-y-auto bg-cream px-6 py-6 lg:hidden">
          <nav className="flex flex-col" aria-label={t("design.menu")}>
            <Link href={`${prefix}#shop`} onClick={goToSection("shop")} className="store-link min-h-11 py-2 text-[16px]">
              {t("design.navShop")}
            </Link>
            <Link href={`${prefix}#brewing`} onClick={goToSection("brewing")} className="store-link min-h-11 py-2 text-[16px]">
              {t("design.navRitual")}
            </Link>
            <Link href={`${prefix}#roots`} onClick={goToSection("roots")} className="store-link min-h-11 py-2 text-[16px]">
              {t("design.navRoots")}
            </Link>
            <div className="my-4 h-px bg-border-divider" />
            {categories.map((category) => (
              <Link key={category.slug} href={categoryHref(locale, category.slug)} className="store-link min-h-11 py-2 text-[16px]">
                {category.name}
              </Link>
            ))}
            {menuLinks.map((link) => (
              <Link key={link.path} href={`${prefix}/${link.path}`} className="store-link min-h-11 py-2 text-[16px]">
                {t(link.labelKey)}
              </Link>
            ))}
            {user?.isAdmin ? (
              <Link href="/admin" className="store-link min-h-11 py-2 text-[16px]">
                {t("nav.admin")}
              </Link>
            ) : null}
            <div className="my-4 h-px bg-border-divider" />
            <Link href={switchLocalePath} className="store-link min-h-11 py-2 text-[16px]">
              {t("design.language")}: {otherLocale.toUpperCase()}
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
