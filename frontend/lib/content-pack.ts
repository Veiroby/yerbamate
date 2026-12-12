import "server-only";

import fs from "fs";
import path from "path";
import { prisma } from "@/lib/db";
import { CONTENT_BLOCKS, type EditorBlock } from "@/lib/content-catalog";
import { newsFieldValue } from "@/lib/news-copy";
import { listContentImages } from "@/lib/upload";

function loadJson(locale: string): Record<string, string> {
  const file = path.join(process.cwd(), "locales", `${locale}.json`);
  const data = JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, string>;
  return data && typeof data === "object" ? data : {};
}

function fieldValue(
  key: string,
  defaults: Record<string, string>,
  overrides: Map<string, string>,
  settings: { popupTitle: string | null; popupDescription: string | null } | null,
): { value: string; overridden: boolean } {
  const overridden = overrides.has(key);
  const translated = overridden ? (overrides.get(key) ?? "") : (defaults[key] ?? "");
  if (key === "design.newsTitle" || key === "design.newsBody") {
    return {
      overridden,
      value: newsFieldValue({
        key,
        translated: defaults[key] ?? "",
        override: overridden ? translated : undefined,
        settingsValue: key === "design.newsTitle" ? settings?.popupTitle : settings?.popupDescription,
      }),
    };
  }
  return { value: translated, overridden };
}

function packFor(
  defaults: Record<string, string>,
  overrides: Map<string, string>,
  settings: { popupTitle: string | null; popupDescription: string | null } | null,
): EditorBlock[] {
  return CONTENT_BLOCKS.map((block) => {
    const text = fieldValue(block.textKey, defaults, overrides, settings);
    const href = block.hrefKey
      ? fieldValue(block.hrefKey, defaults, overrides, settings)
      : { value: "", overridden: false };
    const alt = block.altKey
      ? fieldValue(block.altKey, defaults, overrides, settings)
      : { value: "", overridden: false };
    return {
      ...block,
      value: text.value,
      hrefValue: href.value,
      altValue: alt.value,
      defaultValue: defaults[block.textKey] ?? "",
      hrefDefault: block.hrefKey ? (defaults[block.hrefKey] ?? "") : "",
      altDefault: block.altKey ? (defaults[block.altKey] ?? "") : "",
      overridden: text.overridden,
      hrefOverridden: href.overridden,
      altOverridden: alt.overridden,
    };
  });
}

export async function loadEditorPacks(): Promise<{
  en: EditorBlock[];
  lv: EditorBlock[];
  images: string[];
}> {
  const [rows, settings, images] = await Promise.all([
    prisma.translation.findMany({
      where: { locale: { in: ["en", "lv"] } },
      select: { key: true, locale: true, value: true },
    }),
    prisma.siteSettings.findUnique({
      where: { id: "default" },
      select: { popupTitle: true, popupDescription: true },
    }),
    listContentImages(),
  ]);
  const byLocale = {
    en: new Map<string, string>(),
    lv: new Map<string, string>(),
  };
  for (const row of rows) {
    if (row.locale === "en" || row.locale === "lv") byLocale[row.locale].set(row.key, row.value);
  }
  return {
    en: packFor(loadJson("en"), byLocale.en, settings),
    lv: packFor(loadJson("lv"), byLocale.lv, settings),
    images,
  };
}
