"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { contentAttrs } from "@/lib/content-attrs";
import { contentHref } from "@/lib/content-href";
import { GA_CONSENT_STORAGE_KEY, updateAnalyticsConsent } from "@/lib/ga4";

const CONSENT_KEY = GA_CONSENT_STORAGE_KEY;

export function CookieConsent({ copy }: { copy: { en: Record<string, string>; lv: Record<string, string> } }) {
  const [visible, setVisible] = useState(false);
  const pathname = usePathname();

  const localePrefix = pathname?.match(/^\/(lv|en)/)?.[0] ?? "";
  const isLv = localePrefix === "/lv";
  const strings = isLv ? copy.lv : copy.en;
  const text = (key: string) => strings[key] ?? "";
  const locale = localePrefix === "/lv" || localePrefix === "/en" ? localePrefix.slice(1) : "";
  const termsPath = text("footer.termsHref") || "/terms";
  const privacyPath = text("footer.privacyHref") || "/privacy";
  const termsHref = locale ? contentHref(locale, termsPath) : termsPath;
  const privacyHref = locale ? contentHref(locale, privacyPath) : privacyPath;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const consent = localStorage.getItem(CONSENT_KEY);
    if (!consent) setVisible(true);
  }, []);

  const accept = () => {
    localStorage.setItem(CONSENT_KEY, "accepted");
    setVisible(false);
    updateAnalyticsConsent(true);
  };

  const reject = () => {
    localStorage.setItem(CONSENT_KEY, "rejected");
    setVisible(false);
    updateAnalyticsConsent(false);
  };

  // Telegram Mini App has its own surface — don't cover /tg with the store banner.
  // The admin editor is not the storefront; its preview iframe still includes the banner.
  if (pathname?.startsWith("/tg") || pathname?.startsWith("/admin")) return null;

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-label="Cookie consent">
      <div className="absolute inset-0 bg-black/25 backdrop-blur-sm" />
      <div className="relative flex min-h-full items-center justify-center px-4 py-6 sm:px-6">
        <div className="w-full max-w-md rounded-3xl border border-black/5 bg-white/80 p-5 shadow-[0_18px_60px_rgba(0,0,0,0.18)] backdrop-blur-md sm:p-6">
          <div className="space-y-4">
            <div className="min-w-0">
              <p
                className="text-xs font-semibold uppercase tracking-wide text-gray-500"
                {...contentAttrs("cookies.kicker", "cookies.kicker", text("cookies.kicker"))}
              >
                {text("cookies.kicker")}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-gray-700">
                <span {...contentAttrs("cookies.lead", "cookies.lead", text("cookies.lead"), { multiline: true })}>
                  {text("cookies.lead")}
                </span>
                {" "}
                <span
                  className="text-gray-600"
                  {...contentAttrs("cookies.continue", "cookies.continue", text("cookies.continue"))}
                >
                  {text("cookies.continue")}
                </span>
                <Link
                  href={termsHref}
                  className="font-bold text-black underline underline-offset-2 hover:text-[var(--mobile-cta)]"
                  {...contentAttrs("cookies.terms", "cookies.termsLink", text("cookies.termsLink"), {
                    type: "link",
                    hrefKey: "footer.termsHref",
                    hrefValue: termsPath,
                  })}
                >
                  <span data-content-label>{text("cookies.termsLink")}</span>
                </Link>
                <span className="text-gray-600">
                  {" "}
                  <span {...contentAttrs("cookies.and", "cookies.and", text("cookies.and"))}>{text("cookies.and")}</span>
                  {" "}
                </span>
                <Link
                  href={privacyHref}
                  className="font-bold text-black underline underline-offset-2 hover:text-[var(--mobile-cta)]"
                  {...contentAttrs("cookies.privacy", "cookies.privacyLink", text("cookies.privacyLink"), {
                    type: "link",
                    hrefKey: "footer.privacyHref",
                    hrefValue: privacyPath,
                  })}
                >
                  <span data-content-label>{text("cookies.privacyLink")}</span>
                </Link>
                .
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={reject}
                className="inline-flex h-12 items-center justify-center rounded-full border border-black/10 bg-white px-5 text-sm font-semibold text-gray-900 shadow-sm transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[var(--mobile-cta)] focus:ring-offset-2"
              >
                <span {...contentAttrs("cookies.essential", "cookies.essentialOnly", text("cookies.essentialOnly"))}>
                  {text("cookies.essentialOnly")}
                </span>
              </button>
              <button
                type="button"
                onClick={accept}
                className="inline-flex h-12 items-center justify-center rounded-full bg-[var(--mobile-cta)] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--mobile-cta-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--mobile-cta)] focus:ring-offset-2"
              >
                <span {...contentAttrs("cookies.accept", "cookies.acceptAll", text("cookies.acceptAll"))}>
                  {text("cookies.acceptAll")}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
