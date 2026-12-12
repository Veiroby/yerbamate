/** Defaults that Admin → Marketing uses for the popup. The homepage band keeps these until a per-locale override exists. */
export const POPUP_TITLE_DEFAULT = "Join YerbaTea Community";
export const POPUP_DESCRIPTION_DEFAULT =
  "Subscribe to our newsletter and get an exclusive discount on your first order!";

export function newsFieldValue(args: {
  key: "design.newsTitle" | "design.newsBody";
  translated: string;
  /** Set when a Translation row exists, including an intentional empty string. */
  override: string | undefined;
  settingsValue: string | null | undefined;
}): string {
  if (args.override !== undefined) return args.override;
  const custom = args.settingsValue?.trim();
  const fallback =
    args.key === "design.newsTitle" ? POPUP_TITLE_DEFAULT : POPUP_DESCRIPTION_DEFAULT;
  if (custom && custom !== fallback) return custom;
  return args.translated;
}
