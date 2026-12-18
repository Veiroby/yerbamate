"use client";

import { createContext, useContext, type ReactNode } from "react";

const PreorderNavContext = createContext(true);

export function PreorderNavProvider({ visible, children }: { visible: boolean; children: ReactNode }) {
  return <PreorderNavContext.Provider value={visible}>{children}</PreorderNavContext.Provider>;
}

export function usePreorderNavVisible(): boolean {
  return useContext(PreorderNavContext);
}
