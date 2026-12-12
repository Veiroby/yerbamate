import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { catalogKeys, CONTENT_BLOCKS } from "./content-catalog";

function load(locale: string): Record<string, string> {
  const file = path.join(process.cwd(), "locales", `${locale}.json`);
  return JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, string>;
}

describe("content catalog", () => {
  it("points every editable block at a key in both locale files", () => {
    const en = load("en");
    const lv = load("lv");
    const missing: string[] = [];
    for (const key of catalogKeys()) {
      if (typeof en[key] !== "string") missing.push(`en:${key}`);
      if (typeof lv[key] !== "string") missing.push(`lv:${key}`);
    }
    expect(missing).toEqual([]);
  });

  it("uses a unique id per block", () => {
    const ids = CONTENT_BLOCKS.map((block) => block.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("keeps the Latvian hero headline the owner asked for", () => {
    expect(load("lv")["hero.heading"]).toBe("Mēs mīlam Mate\nun tu?");
  });
});
