"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { scrollXTo } from "@/lib/scroll-to";

export type GalleryImage = {
  id: string;
  url: string;
  alt: string;
  focalX?: number;
  focalY?: number;
  zoom?: number;
};

type Props = {
  images: GalleryImage[];
  emptyLabel: string;
  soldOutLabel?: string | null;
  imageFit?: "cover" | "contain";
};

export function ProductGallery({ images, emptyLabel, soldOutLabel, imageFit = "cover" }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => {
      const width = track.clientWidth || 1;
      setActive(Math.round(track.scrollLeft / width));
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
  }, []);

  const goTo = (index: number) => {
    const track = trackRef.current;
    if (!track) return;
    scrollXTo(track, index * track.clientWidth, 350);
    setActive(index);
  };

  if (images.length === 0) {
    return <div className="flex aspect-[342/366] items-center justify-center bg-sage text-[14px] text-muted lg:aspect-[620/650]">{emptyLabel}</div>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        ref={trackRef}
        className="gallery-track aspect-[342/366] w-full bg-sage lg:aspect-[620/650]"
        tabIndex={0}
        aria-label={images[active]?.alt ?? emptyLabel}
      >
        {images.map((image) => (
          <div key={image.id} className="relative h-full">
            <Image
              src={image.url}
              alt={image.alt}
              fill
              className={imageFit === "contain" ? "object-contain p-6" : "object-cover"}
              sizes="(max-width: 1024px) 100vw, 620px"
              priority={image.id === images[0]?.id}
              unoptimized
              style={{
                objectPosition:
                  image.focalX != null && image.focalY != null
                    ? `${Math.round(image.focalX * 100)}% ${Math.round(image.focalY * 100)}%`
                    : "center",
                transform: typeof image.zoom === "number" && image.zoom !== 1 ? `scale(${image.zoom})` : undefined,
              }}
            />
            {soldOutLabel ? (
              <span className="absolute inset-x-0 bottom-0 bg-forest/80 px-3 py-2 text-center text-[13px] text-cream">
                {soldOutLabel}
              </span>
            ) : null}
          </div>
        ))}
      </div>
      {images.length > 1 ? (
        <div className="flex gap-3 overflow-x-auto">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => goTo(index)}
              aria-label={image.alt}
              aria-current={index === active}
              className={`relative h-[62px] w-[62px] shrink-0 border p-[3px] lg:h-[72px] lg:w-[72px] ${
                index === active ? "border-forest" : "border-border-divider"
              }`}
            >
              <span className="relative block h-full w-full">
                <Image src={image.url} alt="" fill className={imageFit === "contain" ? "object-contain" : "object-cover"} sizes="72px" unoptimized />
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
