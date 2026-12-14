"use client";

import { createContext, useContext, useState, useCallback, useSyncExternalStore, ReactNode } from "react";
import { CountryCode, CurrencyCode, DEFAULT_COUNTRY, DEFAULT_CURRENCY, CURRENCIES } from "./locale-data";
import { isShipToCountry, writeMarketCountry } from "./store-market";

const STORAGE_KEY_COUNTRY = "yerbatea-country";
const STORAGE_KEY_CURRENCY = "yerbatea-currency";
const COUNTRY_EVENT = "yerbatea-country-change";
const CURRENCY_EVENT = "yerbatea-currency-change";

type LocaleContextType = {
  country: CountryCode;
  currency: CurrencyCode;
  setCountry: (country: CountryCode) => void;
  setCurrency: (currency: CurrencyCode) => void;
};

const LocaleContext = createContext<LocaleContextType | null>(null);

function readStoredCountry(): CountryCode {
  const stored = localStorage.getItem(STORAGE_KEY_COUNTRY);
  return isShipToCountry(stored) ? stored : DEFAULT_COUNTRY;
}

function readStoredCurrency(): CurrencyCode {
  const stored = localStorage.getItem(STORAGE_KEY_CURRENCY);
  if (stored && CURRENCIES.some((entry) => entry.value === stored)) return stored as CurrencyCode;
  return DEFAULT_CURRENCY;
}

function subscribeCountry(onChange: () => void) {
  const stored = localStorage.getItem(STORAGE_KEY_COUNTRY);
  if (isShipToCountry(stored)) writeMarketCountry(stored);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY_COUNTRY) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(COUNTRY_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(COUNTRY_EVENT, onChange);
  };
}

function subscribeCurrency(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY_CURRENCY) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CURRENCY_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CURRENCY_EVENT, onChange);
  };
}

export function LocaleProvider({
  children,
  initialCountry,
}: {
  children: ReactNode;
  initialCountry?: CountryCode;
}) {
  const storedCountry = useSyncExternalStore(subscribeCountry, readStoredCountry, () => DEFAULT_COUNTRY);
  const storedCurrency = useSyncExternalStore(subscribeCurrency, readStoredCurrency, () => DEFAULT_CURRENCY);
  const [countryOverride, setCountryOverride] = useState<CountryCode | null>(null);
  const [currencyOverride, setCurrencyOverride] = useState<CurrencyCode | null>(null);
  const country = countryOverride ?? initialCountry ?? storedCountry;
  const currency = currencyOverride ?? storedCurrency;

  const setCountry = useCallback((newCountry: CountryCode) => {
    setCountryOverride(newCountry);
    localStorage.setItem(STORAGE_KEY_COUNTRY, newCountry);
    writeMarketCountry(newCountry);
    window.dispatchEvent(new Event(COUNTRY_EVENT));
  }, []);

  const setCurrency = useCallback((newCurrency: CurrencyCode) => {
    setCurrencyOverride(newCurrency);
    localStorage.setItem(STORAGE_KEY_CURRENCY, newCurrency);
    window.dispatchEvent(new Event(CURRENCY_EVENT));
  }, []);

  return (
    <LocaleContext.Provider value={{ country, currency, setCountry, setCurrency }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used within a LocaleProvider");
  }
  return context;
}
