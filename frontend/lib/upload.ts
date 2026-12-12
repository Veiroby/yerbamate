import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";

// nginx serves /uploads/ from frontend/public/uploads. `next start` serves the
// same folder. Do not write into .next/standalone — that copy is not what the site uses.
// The directory is gitignored, so `git reset --hard` on deploy leaves the files in place.
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "products");
const CONTENT_UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "content");
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
export const MAX_PRODUCT_IMAGE_BYTES = 20 * 1024 * 1024;

function getExt(mime: string, fileName?: string): string {
  const m = (mime || "").toLowerCase();
  if (m === "image/png") return "png";
  if (m === "image/webp") return "webp";
  if (m === "image/gif") return "gif";
  if (m === "image/jpeg" || m === "image/jpg") return "jpg";
  if (fileName) {
    const lower = fileName.toLowerCase();
    if (lower.endsWith(".png")) return "png";
    if (lower.endsWith(".webp")) return "webp";
    if (lower.endsWith(".gif")) return "gif";
    if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "jpg";
  }
  return "jpg";
}

function normalizeMime(file: File): string {
  const t = (file.type || "").toLowerCase();
  if (t && ALLOWED_TYPES.includes(t)) return t;
  const name = (file.name || "").toLowerCase();
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".gif")) return "image/gif";
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  return t || "application/octet-stream";
}

export async function saveProductImage(
  productId: string,
  position: number,
  file: File,
): Promise<string> {
  const mime = normalizeMime(file);
  if (!ALLOWED_TYPES.includes(mime)) {
    throw new Error(`Invalid file type: ${file.type || "unknown"} (name: ${file.name})`);
  }
  if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
    throw new Error(`File too large (max ${MAX_PRODUCT_IMAGE_BYTES / 1024 / 1024}MB)`);
  }
  const dir = path.join(UPLOAD_DIR, productId);
  await mkdir(dir, { recursive: true });
  const ext = getExt(mime, file.name);
  // include timestamp to avoid browser caching older image with same filename
  const timestamp = Date.now();
  const filename = `${position}-${timestamp}.${ext}`;
  const filepath = path.join(dir, filename);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filepath, buffer);
  return `/uploads/products/${productId}/${filename}`;
}

/** Storefront content images (hero, banners). Same disk folder nginx already serves. */
export async function saveContentImage(file: File): Promise<string> {
  const mime = normalizeMime(file);
  if (!ALLOWED_TYPES.includes(mime)) {
    throw new Error(`Invalid file type: ${file.type || "unknown"} (name: ${file.name})`);
  }
  if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
    throw new Error(`File too large (max ${MAX_PRODUCT_IMAGE_BYTES / 1024 / 1024}MB)`);
  }
  await mkdir(CONTENT_UPLOAD_DIR, { recursive: true });
  const ext = getExt(mime, file.name);
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(CONTENT_UPLOAD_DIR, filename), buffer);
  return `/uploads/content/${filename}`;
}

export async function listContentImages(): Promise<string[]> {
  try {
    const names = await readdir(CONTENT_UPLOAD_DIR);
    const files = await Promise.all(
      names.map(async (name) => {
        if (!/\.(png|jpe?g|webp|gif)$/i.test(name)) return null;
        const info = await stat(path.join(CONTENT_UPLOAD_DIR, name));
        return { name, mtime: info.mtimeMs };
      }),
    );
    return files
      .filter((file): file is { name: string; mtime: number } => file != null)
      .sort((a, b) => b.mtime - a.mtime)
      .map((file) => `/uploads/content/${file.name}`);
  } catch {
    return [];
  }
}

export function isAllowedContentImagePath(value: string): boolean {
  const v = value.trim();
  if (!v) return true;
  if (v.startsWith("/uploads/") || v.startsWith("/images/") || v.startsWith("/instagram-feed/")) {
    return !v.includes("..") && !v.includes("\\");
  }
  return /^https:\/\//i.test(v) && !/^https?:\/\/[^/]*javascript/i.test(v);
}
