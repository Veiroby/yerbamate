import { promises as fs } from "node:fs";
import { fetchInstagramMedia, getInstagramUsername, type InstagramMediaItem } from "@/lib/instagram";
import { createT, getTranslations, isValidLocale, type Locale } from "@/lib/i18n";
import { InstagramMediaGrid } from "./InstagramMediaGrid";

type Props = {
  username?: string;
  title?: string;
  locale?: string;
};

/**
 * Local feed written by /opt/yerbatea-instagram/refresh.mjs (Apify -> cached images).
 * Lives outside the repo so deploys (git reset --hard) don't wipe it.
 */
const FEED_FILE = process.env.INSTAGRAM_FEED_FILE || "/var/lib/yerbatea-instagram/feed.json";

type LocalPost = {
  id: string;
  permalink: string;
  type?: InstagramMediaItem["media_type"];
  image: string;
  caption?: string;
  timestamp?: string | null;
};

async function readLocalFeed(): Promise<InstagramMediaItem[]> {
  try {
    const raw = await fs.readFile(FEED_FILE, "utf8");
    const json = JSON.parse(raw) as { posts?: LocalPost[] };
    return (json.posts ?? [])
      .filter((p) => p?.id && p.permalink && typeof p.image === "string" && p.image.startsWith("/instagram-feed/"))
      .map((p) => ({
        id: p.id,
        media_type: p.type ?? "IMAGE",
        media_url: p.image,
        permalink: p.permalink,
        caption: p.caption ?? "",
        timestamp: p.timestamp ?? undefined,
      }));
  } catch {
    return [];
  }
}

export async function InstagramGridSection({
  username: usernameProp,
  title = "Instagram",
  locale = "lv",
}: Props) {
  const username = usernameProp || getInstagramUsername();
  let media = await readLocalFeed();
  if (!media.length) media = await fetchInstagramMedia(12, username);

  if (!media.length) return null;

  const localeKey: Locale = isValidLocale(locale) ? locale : "lv";
  const t = createT(await getTranslations(localeKey));

  return (
    <section className="bg-cream" aria-label={title}>
      <div className="mx-auto w-full max-w-[1440px] px-6 py-12 lg:px-16 lg:py-[85px]">
        <div className="mb-8 flex flex-col gap-5 lg:mb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-2.5">
            <p className="eyebrow text-forest">{t("design.instagramEyebrow")}</p>
            <h2 className="font-display text-[42px] font-medium leading-[1.05] text-forest lg:text-[58px]">{title}</h2>
          </div>
          <a
            href={`https://www.instagram.com/${encodeURIComponent(username)}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="store-link text-[14px] text-forest"
          >
            {locale === "en" ? "Follow" : "Seko"} @{username}  ↗
          </a>
        </div>
        <InstagramMediaGrid media={media} username={username} />
      </div>
    </section>
  );
}
