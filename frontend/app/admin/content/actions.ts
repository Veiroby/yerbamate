"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminWrite } from "@/lib/admin-auth";
import { writeAuditLog } from "@/lib/admin-audit";
import { catalogKeys, imageContentKeys } from "@/lib/content-catalog";
import { isSafeContentHref } from "@/lib/content-href";
import { isAllowedContentImagePath, saveContentImage } from "@/lib/upload";

const MAX_TEXT = 8000;

function publish(locale: string) {
  revalidatePath("/", "layout");
  revalidatePath(`/${locale}`, "layout");
  revalidatePath("/admin/content");
  revalidatePath("/admin/languages");
}

function assertLocale(locale: string): locale is "en" | "lv" {
  return locale === "en" || locale === "lv";
}

function assertKey(key: string) {
  if (!catalogKeys().has(key)) {
    throw new Error("That block cannot be edited.");
  }
}

export async function saveContentFields(input: {
  locale: string;
  fields: { key: string; value: string }[];
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const user = await requireAdminWrite();
    if (!assertLocale(input.locale)) return { ok: false, error: "Choose LV or EN." };
    const imageKeys = imageContentKeys();
    const saved: { key: string; value: string }[] = [];
    for (const field of input.fields) {
      assertKey(field.key);
      const value = field.value ?? "";
      if (value.length > MAX_TEXT) return { ok: false, error: "That text is too long." };
      if (imageKeys.has(field.key)) {
        if (!isAllowedContentImagePath(value)) {
          return { ok: false, error: "Use an uploaded image or a path that starts with /images/ or /uploads/." };
        }
      } else if (field.key.endsWith("Href") || field.key.endsWith(".href")) {
        if (!isSafeContentHref(value)) return { ok: false, error: "Enter a site path such as /products, or a full https link." };
      }
      await prisma.translation.upsert({
        where: { key_locale: { key: field.key, locale: input.locale } },
        create: { key: field.key, locale: input.locale, value },
        update: { value },
      });
      saved.push({ key: field.key, value });
    }
    await writeAuditLog(user.id, "content.block_saved", "Translation", input.locale, {
      locale: input.locale,
      fields: saved.map((field) => field.key),
    });
    publish(input.locale);
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save.";
    if (message === "Unauthorized" || message === "Forbidden") {
      return { ok: false, error: "You do not have permission to edit the site." };
    }
    return { ok: false, error: message || "Could not save." };
  }
}

export async function resetContentFields(input: {
  locale: string;
  keys: string[];
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const user = await requireAdminWrite();
    if (!assertLocale(input.locale)) return { ok: false, error: "Choose LV or EN." };
    const keys = [...new Set(input.keys)];
    for (const key of keys) assertKey(key);
    await prisma.translation.deleteMany({
      where: { locale: input.locale, key: { in: keys } },
    });
    await writeAuditLog(user.id, "content.block_reset", "Translation", input.locale, {
      locale: input.locale,
      keys,
    });
    publish(input.locale);
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not reset.";
    if (message === "Unauthorized" || message === "Forbidden") {
      return { ok: false, error: "You do not have permission to edit the site." };
    }
    return { ok: false, error: message || "Could not reset." };
  }
}

export async function uploadContentImageAction(
  formData: FormData,
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  try {
    const user = await requireAdminWrite();
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, error: "Choose an image file." };
    }
    const url = await saveContentImage(file);
    await writeAuditLog(user.id, "content.image_uploaded", "Upload", url, { url });
    revalidatePath("/admin/content");
    return { ok: true, url };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not upload the image.";
    if (message === "Unauthorized" || message === "Forbidden") {
      return { ok: false, error: "You do not have permission to upload images." };
    }
    return { ok: false, error: message || "Could not upload the image." };
  }
}
