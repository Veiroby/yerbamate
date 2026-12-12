import { describe, expect, it } from "vitest";
import { contentHref, isSafeContentHref } from "./content-href";

describe("contentHref", () => {
  it("prefixes site paths with the locale", () => {
    expect(contentHref("lv", "/products")).toBe("/lv/products");
    expect(contentHref("en", "/about")).toBe("/en/about");
    expect(contentHref("lv", "#brewing")).toBe("/lv#brewing");
    expect(contentHref("lv", "/#brewing")).toBe("/lv/#brewing");
  });

  it("leaves absolute and already-localized links alone", () => {
    expect(contentHref("lv", "https://www.instagram.com/yerbatea/")).toBe(
      "https://www.instagram.com/yerbatea/",
    );
    expect(contentHref("lv", "/lv/products")).toBe("/lv/products");
    expect(contentHref("en", "mailto:yerbatealatvia@gmail.com")).toBe(
      "mailto:yerbatealatvia@gmail.com",
    );
  });

  it("rejects scriptable urls", () => {
    expect(contentHref("lv", "javascript:alert(1)")).toBe("/lv");
    expect(isSafeContentHref("javascript:alert(1)")).toBe(false);
    expect(isSafeContentHref("/products")).toBe(true);
  });
});
