import Link from "next/link";
import type { ReactNode } from "react";
import type { Locale } from "@/lib/locale";

type PolicyLayoutProps = {
  locale: Locale;
  title: string;
  intro?: string;
  breadcrumbLabel?: string;
  lastUpdatedLabel?: string;
  lastUpdatedDate?: string;
  children: ReactNode;
};

export function PolicyLayout({
  locale,
  title,
  intro,
  breadcrumbLabel,
  lastUpdatedLabel,
  lastUpdatedDate,
  children,
}: PolicyLayoutProps) {
  const prefix = `/${locale}`;

  return (
    <div className="min-h-screen bg-cream text-forest">
      <main className="mx-auto w-full max-w-4xl px-6 py-10 sm:py-12">
        <div className="mb-6 text-xs uppercase tracking-wide text-[#606C38]">
          <Link href={prefix} className="opacity-70 hover:text-[#283618]">
            Home
          </Link>
          {breadcrumbLabel && (
            <>
              <span className="mx-1.5 opacity-50">/</span>
              <span className="font-semibold">{breadcrumbLabel}</span>
            </>
          )}
        </div>
        <div className="border border-border-divider bg-cream px-5 py-6 sm:px-8 sm:py-8">
          <h1 className="mb-4 font-display text-[42px] font-medium leading-[1.05] text-forest">
            {title}
          </h1>
          {intro && <p className="mb-6 text-sm text-[#606C38]">{intro}</p>}
          <div className="prose max-w-none text-sm prose-p:text-[#606C38] prose-headings:text-[#283618]">
            {children}
          </div>
          {lastUpdatedLabel && lastUpdatedDate && (
            <p className="mt-8 text-xs uppercase tracking-wide text-stone-500">
              {lastUpdatedLabel}: {lastUpdatedDate}
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

