import type { Metadata } from "next";
import Script from "next/script";
import { cookies } from "next/headers";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { CookieConsent } from "@/app/components/cookie-consent";
import { GoogleAnalytics } from "@/app/components/google-analytics";
import { Toaster } from "sonner";
import { Providers } from "./providers";
import { ga4BootstrapSource, gaMeasurementId } from "@/lib/ga4";
import { getTranslations } from "@/lib/i18n";
import { MARKET_COUNTRY_COOKIE, savedCountryFromCookie } from "@/lib/store-market";
import enDefaults from "@/locales/en.json";
import lvDefaults from "@/locales/lv.json";

const COOKIE_COPY_KEYS = [
  "cookies.kicker",
  "cookies.lead",
  "cookies.continue",
  "cookies.termsLink",
  "cookies.and",
  "cookies.privacyLink",
  "cookies.essentialOnly",
  "cookies.acceptAll",
  "footer.termsHref",
  "footer.privacyHref",
] as const;

function pickCookieCopy(source: Record<string, string>) {
  return Object.fromEntries(COOKIE_COPY_KEYS.map((key) => [key, source[key] ?? ""]));
}

const GA_MEASUREMENT_ID = gaMeasurementId();

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "YerbaTea – Premium Yerba Mate & Mate Gourds",
  description: "Premium yerba mate and mate gourds, delivered to your door.",
  metadataBase: new URL("https://www.yerbatea.lv"),
  verification: {
    google: "KlUE3ndrXncJdQne9WPWq_kFNhUyGV4gTk8PlE9gpe0",
  },
  icons: {
    icon: "/images/yerbatea-favicon-32.png",
    apple: "/images/yerbatea-apple-touch-icon-180.png",
  },
  openGraph: {
    title: "YerbaTea – Premium Yerba Mate & Mate Gourds",
    description: "Premium yerba mate and mate gourds, delivered to your door.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "YerbaTea – Premium Yerba Mate & Mate Gourds",
    description: "Premium yerba mate and mate gourds, delivered to your door.",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let cookieCopy = {
    en: pickCookieCopy(enDefaults as Record<string, string>),
    lv: pickCookieCopy(lvDefaults as Record<string, string>),
  };
  try {
    const [en, lv] = await Promise.all([getTranslations("en"), getTranslations("lv")]);
    cookieCopy = { en: pickCookieCopy(en), lv: pickCookieCopy(lv) };
  } catch (error) {
    console.error("[cookie-copy]", error);
  }

  const jar = await cookies();
  const initialCountry = savedCountryFromCookie(jar.get(MARKET_COUNTRY_COOKIE)?.value) ?? undefined;

  return (
    <html lang="en">
      <body
        className={`${cormorant.variable} ${inter.variable} font-sans antialiased bg-cream text-forest`}
      >
        {GA_MEASUREMENT_ID ? (
          <>
            <Script id="ga-consent" strategy="beforeInteractive">
              {ga4BootstrapSource(GA_MEASUREMENT_ID)}
            </Script>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`}
              strategy="afterInteractive"
            />
          </>
        ) : null}
        <Suspense fallback={null}>
          <GoogleAnalytics />
        </Suspense>

        <Providers initialCountry={initialCountry}>
          {children}
          <CookieConsent copy={cookieCopy} />
        </Providers>
        <Toaster
          position="top-right"
          offset={16}
          toastOptions={{
            className: "font-sans",
            duration: 4000,
          }}
        />
      </body>
    </html>
  );
}
