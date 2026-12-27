"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type CheckoutShippingAmountContextValue = {
  shippingAmount: number;
  setShippingAmount: (amount: number) => void;
};

const CheckoutShippingAmountContext = createContext<CheckoutShippingAmountContextValue | null>(
  null,
);

export function CheckoutShippingAmountProvider({
  initialAmount,
  children,
}: {
  initialAmount: number;
  children: ReactNode;
}) {
  const [shippingAmount, setShippingAmount] = useState(initialAmount);
  const value = useMemo(
    () => ({ shippingAmount, setShippingAmount }),
    [shippingAmount],
  );
  return (
    <CheckoutShippingAmountContext.Provider value={value}>
      {children}
    </CheckoutShippingAmountContext.Provider>
  );
}

export function useCheckoutShippingAmount() {
  return useContext(CheckoutShippingAmountContext);
}

export function CheckoutLiveShippingTotals({
  currency,
  merchandiseTotal,
  shippingLabel,
  totalLabel,
}: {
  currency: string;
  merchandiseTotal: number;
  shippingLabel: string;
  totalLabel: string;
}) {
  const ctx = useCheckoutShippingAmount();
  const shippingAmount = ctx?.shippingAmount ?? 0;
  const estimatedTotal = merchandiseTotal + shippingAmount;
  return (
    <>
      <div className="flex justify-between">
        <dt className="text-gray-500">{shippingLabel}</dt>
        <dd className="font-medium text-black">
          {currency} {shippingAmount.toFixed(2)}
        </dd>
      </div>
      <div className="flex justify-between border-t border-border-input pt-5 text-[20px]">
        <dt>{totalLabel}</dt>
        <dd>
          {currency} {estimatedTotal.toFixed(2)}
        </dd>
      </div>
    </>
  );
}
