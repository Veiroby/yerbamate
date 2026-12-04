import { promises as fs } from "node:fs";
import type { InstagramMediaItem } from "@/lib/instagram";

/**
 * Cached Instagram feed written by the server cron
 * (`/opt/yerbatea-instagram/refresh.mjs`).
 * Path: INSTAGRAM_FEED_FILE, or /var/lib/yerbatea-instagram/feed.json.
 */
export const INSTAGRAM_FEED_FILE =
  process.env.INSTAGRAM_FEED_FILE || "/var/lib/yerbatea-instagram/feed.json";

export type InstagramFeedProfile = {
  username: string;
  followersCount: number;
  /** Local path under /instagram-feed/, or empty when the file has none. */
  profilePicUrl: string;
  fullName?: string;
};

export type CachedInstagramFeed = {
  posts: InstagramMediaItem[];
  profile: InstagramFeedProfile | null;
};

type LocalPost = {
  id: string;
  permalink: string;
  type?: InstagramMediaItem["media_type"];
  image: string;
  caption?: string;
  timestamp?: string | null;
};

type LocalProfile = {
  username?: string;
  followersCount?: number;
  profilePicUrl?: string;
  fullName?: string;
};

function parsePosts(posts: LocalPost[] | undefined): InstagramMediaItem[] {
  return (posts ?? [])
    .filter((post) => post?.id && post.permalink && typeof post.image === "string" && post.image.startsWith("/instagram-feed/"))
    .map((post) => ({
      id: post.id,
      media_type: post.type ?? "IMAGE",
      media_url: post.image,
      permalink: post.permalink,
      caption: post.caption ?? "",
      timestamp: post.timestamp ?? undefined,
    }));
}

function parseProfile(raw: LocalProfile | undefined): InstagramFeedProfile | null {
  if (!raw || typeof raw.username !== "string" || !raw.username.trim()) return null;
  if (typeof raw.followersCount !== "number" || !Number.isFinite(raw.followersCount)) return null;
  const pic =
    typeof raw.profilePicUrl === "string" && raw.profilePicUrl.startsWith("/instagram-feed/")
      ? raw.profilePicUrl
      : "";
  return {
    username: raw.username.trim().replace(/^@/, ""),
    followersCount: Math.max(0, Math.floor(raw.followersCount)),
    profilePicUrl: pic,
    fullName: typeof raw.fullName === "string" ? raw.fullName : undefined,
  };
}

/** Read posts plus the optional top-level `profile` object. Missing file → empty feed. */
export async function readCachedInstagramFeed(): Promise<CachedInstagramFeed> {
  try {
    const raw = await fs.readFile(INSTAGRAM_FEED_FILE, "utf8");
    const json = JSON.parse(raw) as { posts?: LocalPost[]; profile?: LocalProfile };
    return {
      posts: parsePosts(json.posts),
      profile: parseProfile(json.profile),
    };
  } catch {
    return { posts: [], profile: null };
  }
}
