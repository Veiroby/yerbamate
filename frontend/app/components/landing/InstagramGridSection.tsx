import { fetchInstagramMedia, getInstagramUsername } from "@/lib/instagram";
import { readCachedInstagramFeed } from "@/lib/instagram-feed";
import { createT, getTranslations, isValidLocale, type Locale } from "@/lib/i18n";
import { contentAttrs } from "@/lib/content-attrs";
import { InstagramMediaGrid } from "./InstagramMediaGrid";

type Props = {
  username?: string;
  locale?: string;
};

/**
 * Local feed written by /opt/yerbatea-instagram/refresh.mjs (Apify -> cached images).
 * Lives outside the repo so deploys (git reset --hard) don't wipe it.
 * Path: INSTAGRAM_FEED_FILE or /var/lib/yerbatea-instagram/feed.json.
 */
export async function InstagramGridSection({
  username: usernameProp,
  locale = "lv",
}: Props) {
  const username = usernameProp || getInstagramUsername();
  let media = (await readCachedInstagramFeed()).posts;
  if (!media.length) media = await fetchInstagramMedia(12, username);

  if (!media.length) return null;

  const localeKey: Locale = isValidLocale(locale) ? locale : "lv";
  const t = createT(await getTranslations(localeKey));

  return (
    <section className="bg-cream" aria-label={t("design.instagram")}>
      <div className="mx-auto w-full max-w-[1440px] px-6 py-12 lg:px-16 lg:py-[85px]">
        <div className="mb-8 flex flex-col gap-5 lg:mb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-2.5">
            <p className="eyebrow text-forest" {...contentAttrs("instagram.eyebrow", "design.instagramEyebrow", t("design.instagramEyebrow"))}>
              {t("design.instagramEyebrow")}
            </p>
            <h2
              className="font-display text-[42px] font-medium leading-[1.05] text-forest lg:text-[58px]"
              {...contentAttrs("instagram.title", "design.instagram", t("design.instagram"))}
            >
              {t("design.instagram")}
            </h2>
          </div>
          <a
            href={`https://www.instagram.com/${encodeURIComponent(username)}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="store-link text-[14px] text-forest"
          >
            <span {...contentAttrs("instagram.follow", "design.instagramFollow", t("design.instagramFollow"))}>
              {t("design.instagramFollow")}
            </span>
            {" "}@{username}  ↗
          </a>
        </div>
        <InstagramMediaGrid media={media} username={username} />
      </div>
    </section>
  );
}
