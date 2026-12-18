"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { GA_CONSENT_EVENT, GA_CONSENT_STORAGE_KEY } from "@/lib/ga4";
import { useTranslation } from "@/lib/translation-context";
import SpinToWinGame from "./SpinToWinGame";
import "./spin-to-win.css";
import {
  SPIN_POPUP_COMPLETED_KEY,
  SPIN_POPUP_DISMISSED_KEY,
  SPIN_POPUP_OPEN_DELAY_MS,
  isSpinPopupExcludedPath,
} from "./spin-popup";

type SpinPopupApi = {
  /** Open the rounded popup now, even if it was dismissed or the visitor already spun. */
  open: () => void;
};

const SpinPopupContext = createContext<SpinPopupApi | null>(null);

export function useSpinToWinPopup(): SpinPopupApi | null {
  return useContext(SpinPopupContext);
}

function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeFlag(key: string) {
  try {
    localStorage.setItem(key, "1");
  } catch {
    /* private mode */
  }
}

function hasCookieChoice(): boolean {
  try {
    return localStorage.getItem(GA_CONSENT_STORAGE_KEY) != null;
  } catch {
    return true;
  }
}

function focusableIn(root: HTMLElement): HTMLElement[] {
  const nodes = root.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])',
  );
  return Array.from(nodes).filter((el) => el.tabIndex >= 0 && !el.closest(".stw-hp"));
}

export function SpinToWinPopup({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const { locale, t } = useTranslation();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const userTookControl = useRef(false);
  const autoScheduled = useRef(false);
  const delayTimer = useRef(0);

  const markCompleted = useCallback(() => {
    writeFlag(SPIN_POPUP_COMPLETED_KEY);
  }, []);

  const dismiss = useCallback(() => {
    userTookControl.current = true;
    writeFlag(SPIN_POPUP_DISMISSED_KEY);
    setOpenOn(null);
  }, []);

  const openPopup = useCallback(() => {
    userTookControl.current = true;
    setOpenOn(window.location.pathname);
  }, []);

  const api = useMemo<SpinPopupApi>(() => ({ open: openPopup }), [openPopup]);

  useEffect(() => {
    return () => {
      window.clearTimeout(delayTimer.current);
    };
  }, []);

  useEffect(() => {
    if (autoScheduled.current || isSpinPopupExcludedPath(pathname)) return;

    let cancelled = false;

    const arm = () => {
      if (cancelled || autoScheduled.current) return;
      autoScheduled.current = true;
      delayTimer.current = window.setTimeout(() => {
        delayTimer.current = 0;
        if (userTookControl.current) return;
        if (isSpinPopupExcludedPath(window.location.pathname)) {
          autoScheduled.current = false;
          return;
        }
        if (readFlag(SPIN_POPUP_DISMISSED_KEY) || readFlag(SPIN_POPUP_COMPLETED_KEY)) return;
        setOpenOn(window.location.pathname);
      }, SPIN_POPUP_OPEN_DELAY_MS);
    };

    const onConsent = () => arm();
    if (hasCookieChoice()) {
      arm();
    } else {
      window.addEventListener(GA_CONSENT_EVENT, onConsent);
    }

    return () => {
      cancelled = true;
      window.removeEventListener(GA_CONSENT_EVENT, onConsent);
    };
  }, [pathname]);

  if (openOn != null && openOn !== pathname) {
    setOpenOn(null);
  }
  const open = openOn === pathname;

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    dialog?.focus();

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dismiss();
        return;
      }
      if (event.key !== "Tab" || !dialog) return;
      const items = focusableIn(dialog);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      previouslyFocused?.focus();
    };
  }, [open, dismiss]);

  const prefix = `/${locale}`;

  return (
    <SpinPopupContext.Provider value={api}>
      {children}
      {open ? (
        <div className="stw-popup">
          <div className="stw-popup-backdrop" onClick={dismiss} />
          <div
            ref={dialogRef}
            className="stw-popup-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="stw-modal-title"
            tabIndex={-1}
            data-spin-popup="open"
          >
            <button
              type="button"
              className="stw-popup-close"
              onClick={dismiss}
              aria-label={t("common.close")}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <path d="M4 4 L14 14 M14 4 L4 14" fill="none" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
            <div className="stw-popup-scroll">
              <SpinToWinGame
                lang={locale}
                variant="modal"
                showPrizeList={false}
                shopHref={`${prefix}/products`}
                privacyHref={`${prefix}/privacy`}
                rulesHref={`${prefix}/spin#spin-rules`}
                onSpinRecorded={markCompleted}
              />
            </div>
          </div>
        </div>
      ) : null}
    </SpinPopupContext.Provider>
  );
}
