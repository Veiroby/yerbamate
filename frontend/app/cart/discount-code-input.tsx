"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";

type Applied = {
  code: string;
  type: string;
  value: number;
  discountAmount: number;
  freeShipping?: boolean;
};

type Props = {
  subtotal: number;
  currency: string;
  onDiscountApplied?: (discount: Applied | null) => void;
};

export function DiscountCodeInput({ subtotal, currency, onDiscountApplied }: Props) {
  const pathname = usePathname();
  const locale = pathname?.match(/^\/(lv|en)/)?.[1] ?? "en";
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<Applied | null>(null);

  const handleApply = async () => {
    if (!code.trim()) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/cart/discount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim(), subtotal, locale }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Invalid discount code");
        return;
      }

      setAppliedDiscount(data);
      onDiscountApplied?.(data);
      setCode("");
    } catch {
      setError("Failed to apply discount code");
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = () => {
    setAppliedDiscount(null);
    onDiscountApplied?.(null);
    setError("");
  };

  if (appliedDiscount) {
    return (
      <div className="border border-border-divider px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[12px] text-muted">Discount applied</p>
            <p className="text-[14px] text-forest">{appliedDiscount.code}</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-red-600">
              {appliedDiscount.freeShipping
                ? locale === "lv"
                  ? "Bezmaksas piegāde"
                  : "Free shipping"
                : `-${currency} ${appliedDiscount.discountAmount.toFixed(2)}`}
            </p>
            <button
              type="button"
              onClick={handleRemove}
              className="text-xs text-gray-500 hover:text-black underline"
            >
              Remove
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden>
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
            </svg>
          </span>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Discount code"
            className="w-full border border-border-divider bg-transparent py-3 pl-3 pr-3 text-[13px] text-forest placeholder:text-muted focus:border-forest focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={handleApply}
          disabled={loading || !code.trim()}
          className="shrink-0 px-3 text-[13px] text-forest disabled:opacity-50"
        >
          {loading ? "..." : "Apply"}
        </button>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
