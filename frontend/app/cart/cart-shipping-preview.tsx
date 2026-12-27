"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/lib/locale-context";
import { EU_COUNTRIES, CountryCode } from "@/lib/locale-data";

type ShippingMethod = {
  id: string;
  name: string;
  amount: number;
  estimatedDays?: number | null;
  estimatedDaysLabel?: string | null;
  parcelCount?: number | null;
};

type Props = {
  subtotal: number;
  currency: string;
  freeShipping?: boolean;
};

export function CartShippingPreview({ subtotal, currency, freeShipping = false }: Props) {
  const { country: globalCountry, setCountry: setGlobalCountry } = useLocale();
  const [methods, setMethods] = useState<ShippingMethod[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams({ country: globalCountry });
    if (Number.isFinite(subtotal)) params.set("subtotal", String(subtotal));
    fetch(`/api/shipping/methods?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setMethods((data.methods ?? []) as ShippingMethod[]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [globalCountry, subtotal]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-gray-600">Delivery</span>
        <select
          value={globalCountry}
          onChange={(e) => setGlobalCountry(e.target.value as CountryCode)}
          className="border border-border-divider bg-transparent px-2 py-1.5 text-[12px] text-forest focus:border-forest focus:outline-none"
          aria-label="Delivery country"
        >
          {EU_COUNTRIES.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
      {loading ? (
        <p className="text-xs text-gray-500">Loading options…</p>
      ) : methods.length === 0 ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs text-amber-800">
          Unfortunately we don&apos;t ship to your country.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {methods.map((method) => (
            <li
              key={method.id}
              className="flex items-center justify-between border-b border-border-divider py-2"
            >
              <span className="flex items-center gap-2">
                <span className="text-xs font-medium text-gray-800">
                  {method.name}
                  {method.estimatedDaysLabel || method.estimatedDays != null ? (
                    <span className="ml-1 font-normal text-gray-500">
                      · {method.estimatedDaysLabel ?? method.estimatedDays} days
                    </span>
                  ) : null}
                  {method.parcelCount != null && method.parcelCount > 1 ? (
                    <span className="ml-1 font-normal text-gray-500">
                      · {method.parcelCount} parcels
                    </span>
                  ) : null}
                </span>
              </span>
              <span className="text-xs font-semibold text-black">
                {freeShipping || method.amount === 0
                  ? "Free"
                  : `${currency} ${method.amount.toFixed(2)}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
