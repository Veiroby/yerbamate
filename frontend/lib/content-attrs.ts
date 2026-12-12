import type { HTMLAttributes } from "react";

export type ContentAttrOptions = {
  type?: "text" | "image" | "link";
  hrefKey?: string;
  hrefValue?: string;
  altKey?: string;
  multiline?: boolean;
  template?: boolean;
  attr?: "placeholder";
};

/** Data attributes only. They do not change layout or paint on the public site. */
export function contentAttrs(
  id: string,
  textKey: string,
  value: string,
  options?: ContentAttrOptions,
): HTMLAttributes<HTMLElement> {
  const type = options?.type ?? (options?.hrefKey ? "link" : "text");
  const attrs: Record<string, string> = {
    "data-content-id": id,
    "data-content-key": textKey,
    "data-content-type": type,
    "data-content-value": value,
  };
  if (options?.hrefKey) {
    attrs["data-content-href-key"] = options.hrefKey;
    attrs["data-content-href-value"] = options.hrefValue ?? "";
  }
  if (options?.altKey) attrs["data-content-alt-key"] = options.altKey;
  if (options?.multiline) attrs["data-content-multiline"] = "true";
  if (options?.template) attrs["data-content-template"] = "true";
  if (options?.attr) attrs["data-content-attr"] = options.attr;
  return attrs;
}
