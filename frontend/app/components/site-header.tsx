"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { useCart } from "@/lib/cart-context";
import { useTranslation } from "@/lib/translation-context";
import type { Locale } from "@/lib/locale";
import { BrandLockup } from "@/app/components/storefront/brand-lockup";
import { categoryHref, categoryLabel, NAV_CATEGORY_LIMIT, useCategoryNav } from "@/app/components/storefront/category-nav";
import { RegionSwitcher } from "@/app/components/store-region/store-region";
import { contentAttrs } from "@/lib/content-attrs";
import { usePreorderNavVisible } from "@/app/components/preorder-nav";
import { useSpinToWinPopup } from "@/components/spin-to-win/SpinToWinPopup";

type SiteHeaderProps = {
  user: { isAdmin: boolean } | null;
  locale: Locale;
};

export function SiteHeader({ user, locale }: SiteHeaderProps) {
  const pathname = usePathname();
  const { itemCount } = useCart();
  const { t, translations } = useTranslation();
  const categories = useCategoryNav().slice(0, NAV_CATEGORY_LIMIT);
  const showPreorder = usePreorderNavVisible();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(pathname);
  const spinPopup = useSpinToWinPopup();
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }

  const prefix = `/${locale}`;
  const isHome = pathname === prefix || pathname === `${prefix}/`;
  const isCheckout = /\/checkout\/?$/.test(pathname);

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

  const bagLabel = t("design.bag", { count: itemCount });

  const onSpinClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!spinPopup) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setMenuOpen(false);
    spinPopup.open();
  };
  const preorderHref = `${prefix}/preorder`;
  const preorderActive = pathname === preorderHref || pathname.startsWith(`${preorderHref}/`);

  return (
    <header className="bg-cream text-forest">
      <div className="bg-forest px-4 py-[9px] text-center text-cream lg:py-2.5">
        <p className="text-[9px] leading-[1.5] tracking-[1.3px] lg:text-[10px] lg:tracking-[2px]">
          <span {...contentAttrs("header.promo", "promo.signUpText", t("promo.signUpText"), { multiline: true })}>
            {t("promo.signUpText")}
          </span>
          {" "}
          <span {...contentAttrs("header.promoCta", "promo.signUpNow", t("promo.signUpNow"))}>
            {t("promo.signUpNow")}
          </span>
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
              {categories.map((category) => (
                <Link key={category.slug} href={categoryHref(locale, category.slug)} className="store-link">
                  {categoryLabel(category, t)}
                </Link>
              ))}
              {showPreorder ? (
                <Link
                  href={preorderHref}
                  className={`store-link nav-preorder${preorderActive ? " is-active" : ""}`}
                  aria-current={preorderActive ? "page" : undefined}
                >
                  {t("preorder.nav")}
                </Link>
              ) : null}
            </nav>
          </div>

          <BrandLockup href={prefix} navBack={!isHome} label={t("footer.brandName")} contentId="header.brand" />

          <div className="flex min-h-11 flex-1 items-center justify-end gap-4 text-[13px] leading-[1.5] lg:gap-[26px]">
            <RegionSwitcher />
            <Link href={`${prefix}/spin`} className="store-link hidden whitespace-nowrap lg:inline" aria-haspopup="dialog" data-spin-trigger={spinPopup ? "ready" : "missing"} onClick={onSpinClick}>
              {t("nav.spin")}
            </Link>
            <Link
              href={`${prefix}/search`}
              className="store-link hidden lg:inline"
              {...contentAttrs("header.search", "nav.search", t("nav.search"))}
            >
              {t("nav.search")}
            </Link>
            {user?.isAdmin ? (
              <Link href="/admin" className="store-link hidden lg:inline">
                {t("nav.admin")}
              </Link>
            ) : null}
            <Link href={`${prefix}/cart`} className="store-link text-[14px] lg:text-[13px]">
              <span {...contentAttrs("header.bag", "design.bag", translations["design.bag"] ?? bagLabel, { template: true })}>
                {bagLabel}
              </span>
            </Link>
          </div>
        </div>
      )}

      {menuOpen && !isCheckout ? (
        <div id="store-menu" className="fixed inset-x-0 bottom-0 top-[96px] z-50 overflow-y-auto bg-cream px-6 py-6 lg:hidden">
          <nav className="flex flex-col" aria-label={t("design.menu")}>
            {categories.map((category) => (
              <Link key={category.slug} href={categoryHref(locale, category.slug)} className="store-link min-h-11 py-2 text-[16px]">
                {categoryLabel(category, t)}
              </Link>
            ))}
            {showPreorder ? (
              <Link
                href={preorderHref}
                className={`store-link nav-preorder min-h-11 py-2 text-[16px]${preorderActive ? " is-active" : ""}`}
                aria-current={preorderActive ? "page" : undefined}
              >
                {t("preorder.nav")}
              </Link>
            ) : null}
            <Link href={`${prefix}/spin`} className="store-link min-h-11 py-2 text-[16px]" aria-haspopup="dialog" data-spin-trigger={spinPopup ? "ready" : "missing"} onClick={onSpinClick}>
              {t("nav.spin")}
            </Link>
            <RegionSwitcher variant="menu" onOpen={() => setMenuOpen(false)} />
          </nav>
        </div>
      ) : null}
    </header>
  );
}
