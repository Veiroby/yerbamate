import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import type { InstagramFeedProfile } from "@/lib/instagram-feed";
import type { InstagramMediaItem } from "@/lib/instagram";
import { contentAttrs } from "@/lib/content-attrs";

type Props = {
  locale: Locale;
  heading: string;
  eyebrow: string;
  subheading: string;
  shopLabel: string;
  shopHref: string;
  shopHrefValue: string;
  imageAlt: string;
  imageSrc: string;
  imageValue: string;
  mobileImageSrc: string;
  mobileImageValue: string;
  socialProof: string;
  followersTemplate: string;
  profile: InstagramFeedProfile | null;
  posts: InstagramMediaItem[];
  instagramUsername: string;
};

/** Round down and append +. Under 10k stays a grouped integer; from 10k, one floored decimal in thousands. */
export function formatFollowerCount(count: number, locale: Locale): string {
  const n = Math.max(0, Math.floor(count));
  if (n >= 10000) {
    const thousands = Math.floor(n / 100) / 10;
    const digits = Number.isInteger(thousands) ? thousands.toFixed(0) : thousands.toFixed(1);
    const body = locale === "lv" ? digits.replace(".", ",") : digits;
    return `${body}k+`;
  }
  if (locale === "lv" && n >= 1000) {
    const grouped = n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
    return `${grouped}+`;
  }
  return `${new Intl.NumberFormat("en-US").format(n)}+`;
}

function latestThumbs(posts: InstagramMediaItem[], take: number): string[] {
  return [...posts]
    .sort((a, b) => {
      const left = a.timestamp ? Date.parse(a.timestamp) : 0;
      const right = b.timestamp ? Date.parse(b.timestamp) : 0;
      return (Number.isFinite(right) ? right : 0) - (Number.isFinite(left) ? left : 0);
    })
    .map((post) => post.media_url)
    .filter((url): url is string => typeof url === "string" && url.length > 0)
    .slice(0, take);
}

function FollowersLine({ template, count, username }: { template: string; count: string; username: string }) {
  const withUser = template.replaceAll("{username}", username);
  const [before, after] = withUser.split("{count}");
  if (after === undefined) return <>{withUser}</>;
  return (
    <>
      {before}
      <strong className="font-semibold text-white">{count}</strong>
      {after}
    </>
  );
}

export function HomeHero({
  locale,
  heading,
  eyebrow,
  subheading,
  shopLabel,
  shopHref,
  shopHrefValue,
  imageAlt,
  imageSrc,
  imageValue,
  mobileImageSrc,
  mobileImageValue,
  socialProof,
  followersTemplate,
  profile,
  posts,
  instagramUsername,
}: Props) {
  const lines = heading
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const showEyebrow = eyebrow.trim().length > 0 && eyebrow !== "hero.eyebrow";
  const override = socialProof.trim();
  const showOverride = override.length > 0 && override !== "hero.socialProof";
  const username = profile?.username || instagramUsername;
  const avatars = [
    ...(profile?.profilePicUrl ? [profile.profilePicUrl] : []),
    ...latestThumbs(posts, profile?.profilePicUrl ? 2 : 3),
  ].slice(0, 3);
  const showSocial = showOverride || profile != null;
  const countLabel = profile ? formatFollowerCount(profile.followersCount, locale) : "";
  const instagramHref = `https://www.instagram.com/${encodeURIComponent(username)}/`;

  return (
    <section className="relative h-[78svh] w-full overflow-hidden lg:h-[85vh] lg:max-h-[820px]">
      <Image
        src={mobileImageSrc}
        alt={imageAlt}
        fill
        priority
        unoptimized
        sizes="100vw"
        className="object-cover lg:hidden"
        {...contentAttrs("hero.imageMobile", "design.heroImageMobile", mobileImageValue, {
          type: "image",
          altKey: "hero.imageAlt",
        })}
      />
      <Image
        src={imageSrc}
        alt={imageAlt}
        fill
        priority
        unoptimized
        sizes="100vw"
        className="hidden object-cover lg:block"
        {...contentAttrs("hero.image", "design.heroImage", imageValue, {
          type: "image",
          altKey: "hero.imageAlt",
        })}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.4) 28%, rgba(0,0,0,0) 50%)",
        }}
      />
      <div className="absolute inset-x-0 bottom-0 z-10 px-6 pb-8 text-white lg:px-16 lg:pb-12">
        <div className="hero-copy max-w-[560px]">
          <h1
            className="font-display text-[42px] font-semibold leading-[0.95] tracking-[-0.02em] lg:text-[68px] lg:leading-[0.92]"
            {...contentAttrs("hero.heading", "hero.heading", heading, { multiline: true })}
          >
            {lines.map((line, index) => (
              <span key={`${index}-${line}`}>
                {index > 0 ? <br /> : null}
                {line}
              </span>
            ))}
          </h1>
          {showEyebrow ? (
            <p
              className="mt-3 font-sans text-[12px] uppercase leading-[1.4] tracking-[0.12em] text-white"
              {...contentAttrs("hero.eyebrow", "hero.eyebrow", eyebrow)}
            >
              {eyebrow}
            </p>
          ) : null}
          {subheading.trim() ? (
            <p
              className="mt-2 max-w-[36rem] font-sans text-[15px] leading-[1.45] text-white/85 lg:text-[16px]"
              {...contentAttrs("hero.subheading", "hero.subheading", subheading, { multiline: true })}
            >
              {subheading}
            </p>
          ) : null}
          <Link
            href={shopHref}
            className="mt-5 inline-flex h-12 items-center rounded-full bg-white px-7 text-[15px] text-forest transition-opacity duration-150 hover:opacity-90"
            {...contentAttrs("hero.shop", "hero.shopNow", shopLabel, {
              type: "link",
              hrefKey: "hero.shopHref",
              hrefValue: shopHrefValue,
            })}
          >
            <span data-content-label>{shopLabel}</span>
          </Link>
          {showSocial ? (
            <a
              href={instagramHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 flex max-w-[20rem] items-center gap-3 text-white"
            >
              {avatars.length > 0 ? (
                <span className="flex shrink-0">
                  {avatars.map((src, index) => (
                    // Cached feed files are served from /instagram-feed.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={src}
                      src={src}
                      alt=""
                      className="h-8 w-8 rounded-full border-2 border-white object-cover"
                      style={{ marginLeft: index === 0 ? 0 : -8, zIndex: 10 - index }}
                    />
                  ))}
                </span>
              ) : null}
              <span className="font-sans text-[13px] leading-[1.3] text-white/90">
                {showOverride ? (
                  <span {...contentAttrs("hero.socialProof", "hero.socialProof", override, { multiline: true })}>
                    {override}
                  </span>
                ) : (
                  <span {...contentAttrs("hero.followers", "hero.followersLine", followersTemplate, { template: true })}>
                    <FollowersLine template={followersTemplate} count={countLabel} username={username} />
                  </span>
                )}
              </span>
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}
