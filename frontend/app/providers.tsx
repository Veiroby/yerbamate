"use client";

import { CartProvider } from "@/lib/cart-context";
import { LocaleProvider } from "@/lib/locale-context";
import { WishlistProvider } from "@/lib/wishlist-context";
import type { CountryCode } from "@/lib/locale-data";
import { ReactNode } from "react";

export function Providers({
  children,
  initialCountry,
}: {
  children: ReactNode;
  initialCountry?: CountryCode;
}) {
  return (
    <LocaleProvider initialCountry={initialCountry}>
      <CartProvider>
        <WishlistProvider>
          {children}
        </WishlistProvider>
      </CartProvider>
    </LocaleProvider>
  );
}
