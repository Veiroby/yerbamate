import Image from "next/image";
import Link from "next/link";
import { contentAttrs } from "@/lib/content-attrs";

type Props = {
  href: string;
  /** Back-style page transition (logo returning home from cart/checkout/product). */
  navBack?: boolean;
  size?: "nav" | "footer";
  tone?: "forest" | "cream";
  label?: string;
  contentId?: string;
};

export function BrandLockup({ href, navBack = false, size = "nav", tone = "forest", label = "YerbaTea", contentId }: Props) {
  const color = tone === "cream" ? "text-cream" : "text-forest";
  const type =
    size === "footer"
      ? "text-[48px] leading-[1.05] tracking-[3px] sm:text-[68px] sm:tracking-[5px] lg:text-[84px]"
      : "text-[22px] leading-[0.97] tracking-[1px] sm:text-[34px] sm:tracking-[3px] lg:text-[38px]";

  return (
    <Link
      href={href}
      data-nav={navBack ? "back" : "forward"}
      className={`inline-flex items-center justify-center gap-2 ${color} hover:opacity-80`}
    >
      {size === "nav" ? (
        <Image
          src="/images/yerbatea-logo.png"
          alt=""
          width={40}
          height={40}
          className="h-8 w-8 object-contain mix-blend-multiply lg:h-10 lg:w-10"
        />
      ) : null}
      {size === "nav" ? (
        <span className="sr-only lg:hidden" {...(contentId ? contentAttrs(contentId, "footer.brandName", label) : {})}>
          {label}
        </span>
      ) : null}
      <span
        className={`font-display font-semibold ${type} ${size === "nav" ? "hidden lg:inline" : ""}`}
        {...(contentId ? contentAttrs(contentId, "footer.brandName", label) : {})}
      >
        {label}
      </span>
    </Link>
  );
}
