import type { Metadata } from "next";
import Script from "next/script";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";
import { CookieConsent } from "@/app/components/cookie-consent";
import { Toaster } from "sonner";
import { Providers } from "./providers";

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  weight: "400",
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${cormorant.variable} ${inter.variable} font-sans antialiased bg-cream text-forest`}
      >
        {GA_MEASUREMENT_ID ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`}
              strategy="afterInteractive"
            />
            <Script id="ga-gtag" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${GA_MEASUREMENT_ID}');
              `}
            </Script>
          </>
        ) : null}

        <Providers>
          {children}
          <CookieConsent />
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
