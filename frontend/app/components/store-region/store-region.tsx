"use client";

import { createContext, useContext, useEffect, useId, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { EU_COUNTRIES } from "@/lib/locale-data";
import { useLocale } from "@/lib/locale-context";
import type { Locale } from "@/lib/locale";
import {
  countryLabel,
  enabledStoreLanguages,
  headlineCountryName,
  isShipToCountry,
  STORE_LANGUAGE_CATALOG,
  swapLocalePath,
  writeMarketDismissed,
  type VisitorMarket,
} from "@/lib/store-market";
import { useTranslation } from "@/lib/translation-context";

type StoreRegionValue = {
  market: VisitorMarket;
  open: boolean;
  openPicker: () => void;
  closePicker: () => void;
};

const StoreRegionContext = createContext<StoreRegionValue | null>(null);

export function StoreRegionProvider({ market, children }: { market: VisitorMarket; children: ReactNode }) {
  const [open, setOpen] = useState(market.prompt);
  const value = useMemo<StoreRegionValue>(
    () => ({
      market,
      open,
      openPicker: () => setOpen(true),
      closePicker: () => setOpen(false),
    }),
    [market, open],
  );
  return <StoreRegionContext.Provider value={value}>{children}</StoreRegionContext.Provider>;
}

function useStoreRegion() {
  return useContext(StoreRegionContext);
}

export function RegionSwitcher({
  tone = "forest",
  variant = "compact",
  onOpen,
}: {
  tone?: "forest" | "cream";
  variant?: "compact" | "menu" | "text";
  onOpen?: () => void;
}) {
  const region = useStoreRegion();
  const { locale, t } = useTranslation();
  if (!region?.market.switcher) return null;

  const countryCode = region.market.savedCountry ?? region.market.country ?? "";
  const languageShort = STORE_LANGUAGE_CATALOG[locale]?.short ?? locale.toUpperCase();
  const label = `${countryCode} · ${languageShort}`;
  const color = tone === "cream" ? "text-cream" : "text-forest";

  const open = () => {
    onOpen?.();
    region.openPicker();
  };

  if (variant === "menu") {
    return (
      <button type="button" onClick={open} className={`store-link min-h-11 py-2 text-left text-[16px] ${color}`}>
        {label}
        <span className="sr-only"> {t("store.switcher")}</span>
      </button>
    );
  }

  if (variant === "text") {
    return (
      <button type="button" onClick={open} className={`store-link min-h-11 text-[12px] ${color}`}>
        {label}
        <span className="sr-only"> {t("store.switcher")}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={open}
      aria-haspopup="dialog"
      aria-label={t("store.switcher")}
      className={`store-link inline-flex min-h-11 items-center text-[14px] lg:text-[13px] ${color}`}
    >
      <span className="lg:hidden">{countryCode}</span>
      <span className="hidden lg:inline">{label}</span>
    </button>
  );
}

export function StoreRegionDialog() {
  const region = useStoreRegion();
  if (!region?.open || !region.market.country) return null;
  return <RegionDialogForm />;
}

function RegionDialogForm() {
  const region = useStoreRegion();
  const { locale, t } = useTranslation();
  const { setCountry: setSavedCountry } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const titleId = useId();
  const countryFieldId = useId();
  const languageFieldId = useId();
  const market = region?.market;
  const detected = market?.country ?? "";
  const [country, setCountry] = useState<string>(
    market?.savedCountry ?? (market?.shipsToDetected && isShipToCountry(detected) ? detected : ""),
  );
  const [language, setLanguage] = useState<Locale>(market?.suggestedLocale ?? locale);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      writeMarketDismissed();
      region?.closePicker();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [region]);

  const countries = useMemo(
    () =>
      EU_COUNTRIES.map((entry) => ({
        value: entry.value,
        label: countryLabel(entry.value, locale),
      })).sort((a, b) => a.label.localeCompare(b.label, locale)),
    [locale],
  );

  if (!region || !market?.country) return null;

  const ships = market.shipsToDetected;
  const named = ships ? headlineCountryName(market.country, locale) : countryLabel(market.country, locale);
  const headline = ships ? t("store.shipTo", { country: named }) : t("store.shoppingFrom", { country: named });
  const intro = ships ? t("store.introShip") : t("store.introOutside");

  function dismiss() {
    writeMarketDismissed();
    region?.closePicker();
  }

  function confirm(event: FormEvent) {
    event.preventDefault();
    if (!isShipToCountry(country)) return;
    setSavedCountry(country);
    writeMarketDismissed();
    region?.closePicker();
    if (language !== locale) {
      const search = window.location.search;
      router.push(`${swapLocalePath(pathname || `/${locale}`, locale, language)}${search}`);
    }
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center sm:p-6">
      <button
        type="button"
        className="absolute inset-0 cursor-default bg-forest/45"
        aria-label={t("store.notNow")}
        onClick={dismiss}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative max-h-[92dvh] w-full overflow-y-auto border border-border-divider bg-cream px-6 pt-8 pb-[max(2rem,env(safe-area-inset-bottom))] sm:max-w-[440px] sm:px-8 sm:pb-8"
      >
        <p className="eyebrow text-muted">{t("store.eyebrow")}</p>
        <h2 id={titleId} className="font-display mt-3 text-[40px] leading-[1.02] font-semibold text-forest sm:text-[48px]">
          {headline}
        </h2>
        <p className="mt-3 text-[14px] leading-[1.55] text-muted">{intro}</p>
        <form className="mt-8 flex flex-col gap-4" onSubmit={confirm}>
          <div>
            <label htmlFor={countryFieldId} className="mb-2 block text-[12px] leading-[1.55] text-forest">
              {t("store.country")}
            </label>
            <select
              id={countryFieldId}
              className="field"
              value={country}
              required
              onChange={(event) => setCountry(event.target.value)}
            >
              <option value="">{t("store.selectCountry")}</option>
              {countries.map((entry) => (
                <option key={entry.value} value={entry.value}>
                  {entry.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={languageFieldId} className="mb-2 block text-[12px] leading-[1.55] text-forest">
              {t("store.language")}
            </label>
            <select
              id={languageFieldId}
              className="field"
              value={language}
              onChange={(event) => setLanguage(event.target.value as Locale)}
            >
              {enabledStoreLanguages().map((entry) => (
                <option key={entry.code} value={entry.code}>
                  {entry.nativeName}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn-primary mt-2 w-full" disabled={!isShipToCountry(country)}>
            {t("store.continue")}
          </button>
          <button type="button" onClick={dismiss} className="store-link min-h-11 text-[13px] text-muted">
            {t("store.notNow")}
          </button>
        </form>
      </div>
    </div>
  );
}
