"use client";

import { useState } from "react";
import { useTranslation } from "@/lib/translation-context";
import { contentAttrs } from "@/lib/content-attrs";

type Variant = "default" | "dark" | "band";

export function NewsletterSignup({ variant = "default" }: { variant?: Variant }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const isDark = variant === "dark";
  const isBand = variant === "band";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    setMessage("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error ?? t("newsletter.error"));
        return;
      }
      setStatus("success");
      setMessage(data.message ?? t("newsletter.success"));
      setEmail("");
    } catch {
      setStatus("error");
      setMessage(t("newsletter.error"));
    }
  }

  if (isBand) {
    return (
      <form onSubmit={handleSubmit} className="flex w-full max-w-[450px] flex-col gap-3">
        <div className="flex items-end gap-[15px] border-b border-cream pb-[15px]">
          <label htmlFor="newsletter-email-band" className="sr-only">
            {t("newsletter.emailLabel")}
          </label>
          <input
            id="newsletter-email-band"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("newsletter.placeholderDark")}
            disabled={status === "loading"}
            required
            className="min-h-12 min-w-0 flex-1 bg-transparent text-[14px] text-cream outline-none placeholder:text-cream/80 disabled:opacity-60"
            {...contentAttrs("news.placeholder", "newsletter.placeholderDark", t("newsletter.placeholderDark"), {
              attr: "placeholder",
            })}
          />
          <button type="submit" disabled={status === "loading"} className="shrink-0 text-[13px] text-cream disabled:opacity-60 lg:text-[14px]">
            {status === "loading" ? "…" : (
              <>
                <span {...contentAttrs("news.cta", "design.newsCta", t("design.newsCta"))}>{t("design.newsCta")}</span>
                {"  ↗"}
              </>
            )}
          </button>
        </div>
        <p
          className="text-[11px] leading-[1.5] text-cream lg:text-[10px]"
          {...contentAttrs("news.legal", "design.newsLegal", t("design.newsLegal"), { multiline: true })}
        >
          {t("design.newsLegal")}
        </p>
        {message ? (
          <p className={`text-[13px] ${status === "error" ? "text-cream underline" : "text-cream"}`}>{message}</p>
        ) : null}
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-2 sm:flex-row sm:items-center">
      <label htmlFor="newsletter-email" className="sr-only">
        {t("newsletter.emailLabel")}
      </label>
      <input
        id="newsletter-email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={isDark ? t("newsletter.placeholderDark") : t("newsletter.placeholder")}
        disabled={status === "loading"}
        className={`min-w-0 flex-1 rounded-md px-4 py-3 text-sm focus:outline-none focus:ring-2 disabled:opacity-60 ${
          isDark
            ? "border border-gray-600 bg-white text-gray-900 placeholder:text-gray-500 focus:ring-white"
            : "border border-[#606C38]/40 bg-[#FEFAE0] text-[#283618] placeholder:text-[#606C38]/60 focus:border-[#BC6C25] focus:ring-[#BC6C25]"
        }`}
        required
      />
      <button
        type="submit"
        disabled={status === "loading"}
        className={`shrink-0 rounded-md px-5 py-3 text-sm font-semibold transition disabled:opacity-60 ${
          isDark
            ? "bg-white text-black hover:bg-gray-100"
            : "bg-[#BC6C25] text-[#FEFAE0] hover:bg-[#a55a1f]"
        }`}
      >
        {status === "loading" ? "…" : isDark ? t("newsletter.subscribeToNewsletter") : t("newsletter.subscribe")}
      </button>
      {message && (
        <p
          className={`w-full text-sm ${
            status === "error" ? "text-red-400" : isDark ? "text-gray-300" : "text-[#283618]"
          }`}
        >
          {message}
        </p>
      )}
    </form>
  );
}
