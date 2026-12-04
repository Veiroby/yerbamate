"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type ShippingSelection = {
  shippingAmount: number;
  setShippingAmount: (amount: number) => void;
};

const ShippingSelectionContext = createContext<ShippingSelection | null>(null);

export function ShippingSelectionProvider({
  initialAmount,
  children,
}: {
  initialAmount: number;
  children: ReactNode;
}) {
  const [shippingAmount, setShippingAmount] = useState(initialAmount);
  return (
    <ShippingSelectionContext.Provider value={{ shippingAmount, setShippingAmount }}>
      {children}
    </ShippingSelectionContext.Provider>
  );
}

export function useShippingSelection() {
  const value = useContext(ShippingSelectionContext);
  if (!value) {
    throw new Error("useShippingSelection must be used inside ShippingSelectionProvider");
  }
  return value;
}

export function CheckoutShippingTotal({
  currency,
  subtotal,
  discountAmount,
  discountCode,
}: {
  currency: string;
  subtotal: number;
  discountAmount: number;
  discountCode: string | null;
}) {
  const { shippingAmount } = useShippingSelection();
  const total = subtotal - discountAmount + shippingAmount;

  return (
    <dl className="space-y-1 text-sm">
      <div className="flex justify-between">
        <dt className="text-zinc-500">Subtotal</dt>
        <dd className="font-medium">
          {currency} {subtotal.toFixed(2)}
        </dd>
      </div>
      {discountCode && discountAmount > 0 && (
        <div className="flex justify-between text-emerald-700">
          <dt>Discount ({discountCode})</dt>
          <dd className="font-medium">
            -{currency} {discountAmount.toFixed(2)}
          </dd>
        </div>
      )}
      <div className="flex justify-between">
        <dt className="text-zinc-500">Shipping</dt>
        <dd className="font-medium">
          {currency} {shippingAmount.toFixed(2)}
        </dd>
      </div>
      <div className="flex justify-between border-t pt-2">
        <dt className="text-zinc-800">Estimated total</dt>
        <dd className="text-base font-semibold text-zinc-900">
          {currency} {total.toFixed(2)}
        </dd>
      </div>
    </dl>
  );
}
