"use client";

import { useEffect, type ReactNode } from "react";
import { scrollToId } from "@/lib/scroll-to";

export function SectionLink({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <a
      href={`#${id}`}
      className={className}
      onClick={(event) => {
        event.preventDefault();
        scrollToId(id, 400);
        history.replaceState(null, "", `#${id}`);
      }}
    >
      {children}
    </a>
  );
}

/** When a nav link lands on /#section, scroll with the 400ms prototype timing. */
export function HashScroll() {
  useEffect(() => {
    const id = window.location.hash.replace("#", "");
    if (!id) return;
    const timer = window.setTimeout(() => scrollToId(id, 400), 50);
    return () => window.clearTimeout(timer);
  }, []);
  return null;
}
