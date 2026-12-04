"use client";

import { useEffect } from "react";

/** Tags forward vs back page transitions for the mobile push animation. */
export function PageMotion() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement | null)?.closest?.("a[data-nav]");
      if (!anchor) return;
      const dir = anchor.getAttribute("data-nav");
      if (dir === "back") document.documentElement.classList.add("nav-back");
      else document.documentElement.classList.remove("nav-back");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
