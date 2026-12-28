"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart-context";
import { formatMoney } from "@/lib/money";
import styles from "./StackedCarousel.module.css";
import { contentAttrs } from "@/lib/content-attrs";

export type CarouselTone =
  | "warm"
  | "sun"
  | "sand"
  | "rose"
  | "citrus"
  | "leaf"
  | "deep"
  | "amber";

export interface CarouselProduct {
  id: string;
  name: string;
  meta?: string;
  description: string;
  price: number | string;
  image: string;
  imageAlt?: string;
  badge?: string;
  tone?: CarouselTone;
  /** Product page. A drag does not follow it. */
  href?: string;
  /** When false, the add button is disabled. */
  purchasable?: boolean;
}

export interface CarouselLabels {
  previous?: string;
  next?: string;
  addToCart?: string;
  added?: string;
  carousel?: string;
  slide?: string;
  role?: string;
  position?: string;
  addedLive?: string;
  soldOut?: string;
}

export interface CarouselProps {
  products: CarouselProduct[];
  onAddToCart?: (product: CarouselProduct) => void | boolean | Promise<void | boolean>;
  initialIndex?: number;
  onActiveChange?: (product: CarouselProduct, index: number) => void;
  labels?: CarouselLabels;
  formatPrice?: (price: number) => string;
  className?: string;
}

const DEFAULT_LABELS: Required<CarouselLabels> = {
  previous: "Iepriekšējais produkts",
  next: "Nākamais produkts",
  addToCart: "Pievienot grozam",
  added: "Pievienots ✓",
  carousel: "Produktu karuselis",
  slide: "Rādīt",
  role: "karuselis",
  position: "Karuseļa pozīcija",
  addedLive: "{name} pievienots grozam.",
  soldOut: "Izpārdots",
};

export function defaultFormatPrice(value: number): string {
  return formatMoney(value, "EUR");
}

type Slot = {
  tx: string;
  ty: string;
  rot: string;
  scale: string;
  opacity: string;
  z: number;
  filter: string;
  visible: boolean;
  shadow: string;
};

const SLOTS: Record<string, Slot> = {
  "0": { tx: "var(--drag, 0px)", ty: "-8px", rot: "0deg", scale: "1.13", opacity: "1", z: 5, filter: "none", visible: true, shadow: "var(--shadow-raised)" },
  "-1": { tx: "calc(var(--card-w) * -0.44 + var(--drag, 0px))", ty: "18px", rot: "-2.6deg", scale: "0.9", opacity: "0.8", z: 4, filter: "brightness(0.93)", visible: true, shadow: "var(--shadow-soft)" },
  "1": { tx: "calc(var(--card-w) * 0.44 + var(--drag, 0px))", ty: "18px", rot: "2.6deg", scale: "0.9", opacity: "0.8", z: 4, filter: "brightness(0.93)", visible: true, shadow: "var(--shadow-soft)" },
  "-2": { tx: "calc(var(--card-w) * -0.76 + var(--drag, 0px))", ty: "36px", rot: "-5deg", scale: "0.78", opacity: "0.46", z: 3, filter: "brightness(0.86)", visible: true, shadow: "var(--shadow-soft)" },
  "2": { tx: "calc(var(--card-w) * 0.76 + var(--drag, 0px))", ty: "36px", rot: "5deg", scale: "0.78", opacity: "0.46", z: 3, filter: "brightness(0.86)", visible: true, shadow: "var(--shadow-soft)" },
  "-3": { tx: "calc(var(--card-w) * -1.05 + var(--drag, 0px))", ty: "48px", rot: "-7deg", scale: "0.7", opacity: "0", z: 1, filter: "brightness(0.8)", visible: false, shadow: "none" },
  "3": { tx: "calc(var(--card-w) * 1.05 + var(--drag, 0px))", ty: "48px", rot: "7deg", scale: "0.7", opacity: "0", z: 1, filter: "brightness(0.8)", visible: false, shadow: "none" },
};

function circularOffset(index: number, current: number, length: number): number {
  let d = index - current;
  const half = length / 2;
  if (d > half) d -= length;
  if (d < -half) d += length;
  return d;
}

function slotFor(offset: number): number {
  if (Math.abs(offset) <= 2) return offset;
  return offset > 0 ? 3 : -3;
}

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 7h15l-1.5 8.5a2 2 0 0 1-2 1.7H9.2a2 2 0 0 1-2-1.6L5.2 4.5H3" />
      <circle cx="9" cy="20" r="1.2" />
      <circle cx="18" cy="20" r="1.2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5 9.5 17 19 7" />
    </svg>
  );
}

export default function StackedCarousel({
  products,
  onAddToCart,
  initialIndex = 0,
  onActiveChange,
  labels,
  formatPrice = defaultFormatPrice,
  className,
}: CarouselProps) {
  const router = useRouter();
  const n = products.length;
  const L = { ...DEFAULT_LABELS, ...labels };

  const carouselRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const prevSlots = useRef<(number | undefined)[]>([]);
  const skipTimer = useRef<number | null>(null);
  const addedTimers = useRef<Map<string, number>>(new Map());

  const [active, setActive] = useState(() => (n ? ((initialIndex % n) + n) % n : 0));
  const [skipSlots, setSkipSlots] = useState<Set<number>>(() => new Set(products.map((_, i) => i)));
  const [addedIds, setAddedIds] = useState<Set<string>>(() => new Set());
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set());
  const [announcement, setAnnouncement] = useState("");

  const goTo = useCallback(
    (index: number) => {
      if (!n) return;
      setActive(((index % n) + n) % n);
    },
    [n],
  );
  const next = useCallback(() => setActive((a) => (n ? (a + 1) % n : 0)), [n]);
  const prev = useCallback(() => setActive((a) => (n ? (a - 1 + n) % n : 0)), [n]);

  useEffect(() => {
    if (n && active >= n) setActive(0);
  }, [n, active]);

  useIsomorphicLayoutEffect(() => {
    const skip = new Set<number>();
    products.forEach((_, i) => {
      const slot = slotFor(circularOffset(i, active, n));
      const before = prevSlots.current[i];
      if (before === undefined || Math.abs(slot - before) > 2) skip.add(i);
      prevSlots.current[i] = slot;
    });
    setSkipSlots(skip);
    if (skipTimer.current) window.clearTimeout(skipTimer.current);
    const raf = requestAnimationFrame(() => {
      skipTimer.current = window.setTimeout(() => setSkipSlots(new Set()), 30);
    });
    return () => cancelAnimationFrame(raf);
  }, [active, n, products]);

  const lastNotified = useRef<number | null>(null);
  useEffect(() => {
    if (!n || lastNotified.current === active) return;
    lastNotified.current = active;
    onActiveChange?.(products[active], active);
  }, [active, n, products, onActiveChange]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      next();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      prev();
    }
  };

  const drag = useRef({ pointerId: null as number | null, startX: 0, dx: 0, dragging: false, suppressClick: false });

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    const d = drag.current;
    d.pointerId = event.pointerId;
    d.startX = event.clientX;
    d.dx = 0;
    d.dragging = false;
    d.suppressClick = false;
    stageRef.current?.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d.pointerId === null || event.pointerId !== d.pointerId) return;
    d.dx = event.clientX - d.startX;
    if (!d.dragging && Math.abs(d.dx) > 6) {
      d.dragging = true;
      stageRef.current?.classList.add(styles.isDragging);
    }
    if (d.dragging) {
      carouselRef.current?.style.setProperty("--drag", `${d.dx * 0.55}px`);
    }
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d.pointerId === null || event.pointerId !== d.pointerId) return;
    const stage = stageRef.current;
    try {
      stage?.releasePointerCapture(d.pointerId);
    } catch {
      /* capture may already be released */
    }
    stage?.classList.remove(styles.isDragging);
    carouselRef.current?.style.setProperty("--drag", "0px");
    const threshold = Math.min(70, (stage?.clientWidth ?? 600) * 0.12);
    if (d.dragging && Math.abs(d.dx) > threshold) {
      if (d.dx < 0) next();
      else prev();
    }
    d.suppressClick = d.dragging;
    d.pointerId = null;
    d.dragging = false;
    d.dx = 0;
  };

  useEffect(() => {
    const timers = addedTimers.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      if (skipTimer.current) window.clearTimeout(skipTimer.current);
    };
  }, []);

  const priceOf = (product: CarouselProduct) => (typeof product.price === "number" ? formatPrice(product.price) : product.price);

  const addToCart = async (product: CarouselProduct) => {
    if (product.purchasable === false || pendingIds.has(product.id) || addedIds.has(product.id)) return;
    setPendingIds((current) => new Set(current).add(product.id));
    let ok = true;
    try {
      const result = await onAddToCart?.(product);
      if (result === false) ok = false;
    } catch {
      ok = false;
    } finally {
      setPendingIds((current) => {
        const copy = new Set(current);
        copy.delete(product.id);
        return copy;
      });
    }
    if (!ok) return;
    setAddedIds((current) => new Set(current).add(product.id));
    setAnnouncement(L.addedLive.replaceAll("{name}", product.name));
    const prevTimer = addedTimers.current.get(product.id);
    if (prevTimer) window.clearTimeout(prevTimer);
    const timer = window.setTimeout(() => {
      setAddedIds((current) => {
        const copy = new Set(current);
        copy.delete(product.id);
        return copy;
      });
      addedTimers.current.delete(product.id);
    }, 1600);
    addedTimers.current.set(product.id, timer);
  };

  if (!n) return null;

  const current = products[active];

  return (
    <div
      ref={carouselRef}
      className={[styles.carousel, className].filter(Boolean).join(" ")}
      tabIndex={0}
      role="region"
      aria-roledescription={L.role}
      aria-label={L.carousel}
      onKeyDown={onKeyDown}
    >
      <p className={styles.srOnly} aria-live="polite">
        {announcement || `${current.name}, ${priceOf(current)}`}
      </p>

      <button className={`${styles.nav} ${styles.navPrev}`} type="button" onClick={prev} aria-label={L.previous}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 5 8 12l7 7" />
        </svg>
      </button>

      <div
        ref={stageRef}
        className={styles.stage}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {products.map((product, index) => {
          const slot = slotFor(circularOffset(index, active, n));
          const layout = SLOTS[String(slot)];
          const isActive = slot === 0;
          const added = addedIds.has(product.id);
          const soldOut = product.purchasable === false;
          const style = {
            "--tx": layout.tx,
            "--ty": layout.ty,
            "--rot": layout.rot,
            "--scale": layout.scale,
            "--opacity": layout.opacity,
            "--z": String(layout.z),
            "--filter": layout.filter,
            "--shadow": layout.shadow,
          } as CSSProperties;
          const cls = [
            styles.card,
            layout.visible ? styles.isVisible : "",
            isActive ? styles.isActive : "",
            skipSlots.has(index) ? styles.isSkip : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <article
              key={product.id}
              className={cls}
              style={style}
              data-tone={product.tone ?? "warm"}
              role="group"
              aria-roledescription={L.role}
              aria-label={product.name}
              aria-hidden={isActive ? undefined : true}
              onClick={(event) => {
                if (drag.current.suppressClick) {
                  drag.current.suppressClick = false;
                  event.preventDefault();
                  return;
                }
                if (!isActive) {
                  goTo(index);
                  return;
                }
                const target = event.target as HTMLElement;
                if (target.closest("a, button")) return;
                if (product.href) router.push(product.href);
              }}
            >
              <div className={styles.cardMedia}>
                {product.badge ? (
                  <span className={styles.chip} {...contentAttrs("home.carousel.bestseller", "home.carousel.bestseller", product.badge)}>
                    {product.badge}
                  </span>
                ) : null}
                {product.image ? (
                  <div className={styles.mediaFrame}>
                    <Image
                      src={product.image}
                      alt={product.imageAlt ?? product.name}
                      fill
                      unoptimized
                      sizes="(max-width: 700px) 74vw, 340px"
                      className={styles.mediaImg}
                    />
                  </div>
                ) : null}
              </div>
              <div className={styles.cardBody}>
                {product.meta ? <p className={styles.meta}>{product.meta}</p> : null}
                <h3 className={styles.cardTitle}>
                  {isActive && product.href ? (
                    <Link
                      href={product.href}
                      className={styles.titleLink}
                      tabIndex={0}
                      onClick={(event) => {
                        if (drag.current.suppressClick) {
                          event.preventDefault();
                          drag.current.suppressClick = false;
                        }
                      }}
                    >
                      {product.name}
                    </Link>
                  ) : (
                    product.name
                  )}
                </h3>
                <p className={styles.cardDesc}>{product.description}</p>
                <div className={styles.cardFooter}>
                  <div className={styles.price}>{priceOf(product)}</div>
                  <button
                    className={`${styles.addBtn} ${added ? styles.isAdded : ""} ${soldOut ? styles.isSoldOut : ""}`}
                    type="button"
                    tabIndex={isActive ? 0 : -1}
                    disabled={added || soldOut || pendingIds.has(product.id)}
                    aria-disabled={soldOut || added || pendingIds.has(product.id) ? true : undefined}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      if (!soldOut) void addToCart(product);
                    }}
                  >
                    {added ? <CheckIcon /> : <CartIcon />}
                    <span {...contentAttrs("home.carousel.add", "home.carousel.add", L.addToCart)}>
                      {added ? L.added : soldOut ? L.soldOut : L.addToCart}
                    </span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <button className={`${styles.nav} ${styles.navNext}`} type="button" onClick={next} aria-label={L.next}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 5l7 7-7 7" />
        </svg>
      </button>

      <div className={styles.dots} aria-label={L.position}>
        {products.map((product, index) => (
          <button
            key={product.id}
            className={styles.dot}
            type="button"
            aria-label={`${L.slide} ${product.name}`}
            aria-current={index === active ? "true" : undefined}
            onClick={() => goTo(index)}
          />
        ))}
      </div>
    </div>
  );
}

export function HomeProductDeck({
  products,
  labels,
}: {
  products: CarouselProduct[];
  labels: CarouselLabels;
}) {
  const { addToCart } = useCart();
  return (
    <StackedCarousel
      products={products}
      labels={labels}
      onAddToCart={(product) => addToCart(product.id, product.name, 1)}
    />
  );
}
