"use client";

import { useMemo, useState } from "react";
import { ShippingMethodSelector } from "./shipping-method-selector";
import { useLocale } from "@/lib/locale-context";
import { EU_COUNTRIES, type CountryCode } from "@/lib/locale-data";

type Props = {
  currency?: string;
  subtotal?: number;
  cartFingerprint?: string;
  errors?: Record<string, string>;
  onShippingMethodChange?: (methodId: string) => void;
  /** When false, only address fields (shipping method rendered separately). */
  includeShippingMethod?: boolean;
  /** Controlled country (ISO2) when shipping method is rendered outside this block. */
  shippingCountry?: CountryCode;
  onShippingCountryChange?: (code: CountryCode) => void;
  onShippingCostChange?: (amount: number) => void;
  showAddressHeading?: boolean;
  /** Local pickup uses the saved shop address, so the customer street fields stay hidden. */
  hideStreetAddress?: boolean;
  locale?: "lv" | "en";
};

export function CheckoutShippingBlock({
  currency = "EUR",
  subtotal,
  cartFingerprint,
  errors,
  onShippingMethodChange,
  includeShippingMethod = true,
  shippingCountry,
  onShippingCountryChange,
  onShippingCostChange,
  showAddressHeading = true,
  hideStreetAddress = false,
  locale,
}: Props) {
  const { country: globalCountry } = useLocale();
  const [internalCountry, setInternalCountry] = useState(globalCountry);
  const country = shippingCountry ?? internalCountry;
  const setCountry = (code: CountryCode) => {
    onShippingCountryChange?.(code);
    if (shippingCountry === undefined) {
      setInternalCountry(code);
    }
  };
  const isLv = locale === "lv";

  const regionDisplayNames = useMemo(() => {
    if (!isLv) return null;
    const DisplayNamesCtor = (Intl as any).DisplayNames as
      | undefined
      | (new (locales: string[], options: { type: string }) => {
          of: (code: string) => string | undefined;
        });
    if (!DisplayNamesCtor) return null;
    return new DisplayNamesCtor(["lv"], { type: "region" });
  }, [isLv]);

  const inputClassName = (fieldName: string) =>
    `w-full rounded-lg border px-3 py-2.5 text-sm ${
      errors?.[fieldName]
        ? "border-red-500 bg-red-50 focus:border-red-500 focus:ring-1 focus:ring-red-500"
        : "border-gray-200 focus:border-black focus:outline-none focus:ring-1 focus:ring-black"
    }`;

  return (
    <>
      <section className="space-y-4">
        {showAddressHeading && !hideStreetAddress ? (
          <h2 className="text-lg font-bold text-black">
            {isLv ? "Piegādes adrese" : "Shipping address"}
          </h2>
        ) : null}
        {hideStreetAddress ? (
          <p className="text-sm text-gray-600">
            {isLv
              ? "Saņemšana uz vietas izmanto adresi no piegādes iestatījumiem. Ielas lauki nav jāaizpilda."
              : "Local pick-up uses the address saved in shipping settings. Street fields are not required."}
          </p>
        ) : null}
        {!hideStreetAddress ? (
        <>
        <div className="space-y-2">
          <label className="block text-xs font-medium text-gray-600">
            {isLv ? "Adrese (iela un nams)" : "Address line 1"}
          </label>
          <input
            type="text"
            name="addressLine1"
            required
            className={inputClassName("addressLine1")}
            placeholder={isLv ? "Iela un māja" : "Street address"}
          />
          {errors?.addressLine1 && (
            <p className="text-xs text-red-600 mt-1">{errors.addressLine1}</p>
          )}
        </div>
        <div className="space-y-2">
          <label className="block text-xs font-medium text-gray-600">
            {isLv ? "Adrese 2 (papildu informācija)" : "Address line 2 (optional)"}
          </label>
          <input
            type="text"
            name="addressLine2"
            className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <label className="block text-xs font-medium text-gray-600">
              {isLv ? "Pilsēta" : "City"}
            </label>
            <input
              type="text"
              name="city"
              required
              className={inputClassName("city")}
            />
            {errors?.city && (
              <p className="text-xs text-red-600 mt-1">{errors.city}</p>
            )}
          </div>
          <div className="space-y-2">
            <label className="block text-xs font-medium text-gray-600">
              {isLv ? "Pasta indekss" : "Postal code"}
            </label>
            <input
              type="text"
              name="postalCode"
              required
              className={inputClassName("postalCode")}
            />
            {errors?.postalCode && (
              <p className="text-xs text-red-600 mt-1">{errors.postalCode}</p>
            )}
          </div>
        </div>
        </>
        ) : null}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-gray-600">
            {isLv ? "Valsts" : "Country"}
          </label>
          <select
            name="country"
            value={country}
            onChange={(e) => setCountry(e.target.value as CountryCode)}
            className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black"
          >
            {EU_COUNTRIES.map((c) => (
              <option key={c.value} value={c.value}>
                {regionDisplayNames?.of(c.value) ?? c.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {includeShippingMethod ? (
        <ShippingMethodSelector
          country={country}
          currency={currency}
          subtotal={subtotal}
          cartFingerprint={cartFingerprint}
          locale={locale}
          onShippingMethodChange={onShippingMethodChange}
          onShippingCostChange={onShippingCostChange}
        />
      ) : null}
    </>
  );
}
