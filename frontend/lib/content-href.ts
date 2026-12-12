/** Turn an admin-edited link into a storefront href. Locale is prefixed onto site paths. */
export function contentHref(locale: string, value: string): string {
  const v = value.trim();
  if (!v || /^(javascript|data|vbscript):/i.test(v)) return `/${locale}`;
  if (/^(https?:|mailto:|tel:)/i.test(v)) return v;
  if (v.startsWith("#")) return `/${locale}${v}`;
  if (v === `/${locale}` || v.startsWith(`/${locale}/`) || v.startsWith(`/${locale}#`)) return v;
  if (v.startsWith("/")) return `/${locale}${v}`;
  return `/${locale}/${v.replace(/^\/+/, "")}`;
}

export function isSafeContentHref(value: string): boolean {
  const v = value.trim();
  if (!v || v.length > 500) return false;
  return !/^(javascript|data|vbscript):/i.test(v);
}
