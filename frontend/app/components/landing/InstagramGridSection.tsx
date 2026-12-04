import { promises as fs } from "node:fs";
import { fetchInstagramMedia, getInstagramUsername, type InstagramMediaItem } from "@/lib/instagram";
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

  return (
    <section className="mx-auto w-full max-w-6xl py-8 sm:px-6 lg:px-8">
      <div className="mb-4 flex items-end justify-between gap-3 px-3 sm:px-0">
        <h2 className="text-lg font-bold text-black sm:text-xl">{title}</h2>
        <a
          href={`https://www.instagram.com/${encodeURIComponent(username)}/`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-semibold text-[var(--mobile-cta)] hover:opacity-90"
        >
          {locale === "en" ? "Follow" : "Seko"} @{username}
        </a>
      </div>

      <InstagramMediaGrid media={media} username={username} />
    </section>
  );
}
