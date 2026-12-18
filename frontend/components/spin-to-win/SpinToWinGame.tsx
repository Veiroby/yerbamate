"use client";
import { FormEvent, useEffect, useState } from "react";
import { rememberDiscountCode } from "@/lib/discount-cookie";
import SpinWheel from "./SpinWheel";
import {
  CLAIM_STEPS, outcomeById, sliceIndexOf,
  type Lang, type OutcomeId, type PoolName, type PoolProduct, type PrizeType,
} from "./prizes";
import "./spin-to-win.css";

export interface SpinToWinGameProps {
  lang: Lang;
  /** "page" = standalone section (/lv/spin, /en/spin); "modal" = inside a dialog (the parent renders overlay + close) */
  variant?: "page" | "modal";
  /** show the "Balvu saraksts / What you can win" strip under the game (page variant only) */
  showPrizeList?: boolean;
  /** Live in-stock pools. The static snapshot in prizes.json is not shown. */
  pools?: Record<PoolName, PoolProduct[]>;
  shopHref?: string;
  privacyHref?: string;
  rulesHref?: string;
  /** Fired once the server has recorded this email's spin (win, no prize, or already played). */
  onSpinRecorded?: () => void;
}

export interface WonProduct {
  id: string;
  name: string;
  /** absolute image URL */
  image: string | null;
}

/** Response contract of POST /api/wheel/spin (see HANDOFF.md). The server picks the outcome, product and code. */
export type SpinResponse =
  | {
      status: "ok";
      prizeId: OutcomeId;
      prizeType: PrizeType;
      prizeLabel: string;
      /** visual slice to land on (cosmetic; chosen by the server among slices showing this outcome) */
      sliceIndex: number;
      /** unique single-use code for discount / free-shipping wins, otherwise null */
      discountCode: string | null;
      expiresAt: string | null; // ISO date
      /** the exact free gourd or tea for claim wins, otherwise null */
      product: WonProduct | null;
      /** ["Vārds, uzvārds", "Tālruņa numurs", "Pakomāta adrese"] for claim wins */
      claimSteps: string[] | null;
      emailSent: boolean;
    }
  | {
      status: "already_spun";
      prizeId: OutcomeId;
      prizeType: PrizeType;
      prizeLabel: string;
      sliceIndex: number;
      product?: WonProduct | null;
      /** only returned if the owner wants previous winners to see their code again */
      discountCode?: string | null;
    }
  | { status: "error"; error: string };

type Phase = "form" | "spinning" | "result" | "already";

const T = {
  lv: {
    eyebrow: "LAIMES RATS", caption: "Labas lapas. Silts ūdens. Brīdis tev.",
    title: "Griez ratu un laimē",
    lead: "Ievadi vārdu un e-pastu un griez ratu. Vari laimēt atlaidi, bezmaksas piegādi, yerba tēju vai mate trauku. Laimestu nosūtīsim uz tavu e-pastu.",
    nameLabel: "Vārds", emailLabel: "E-pasts",
    rulesA: "Piekrītu ", rulesLink: "spēles noteikumiem", rulesB: " un tam, ka mans vārds un e-pasts tiek apstrādāti, lai nosūtītu laimestu. ", privacy: "Privātuma politika",
    news: "Vēlos saņemt YerbaTea jaunumus un piedāvājumus e-pastā (neobligāti).",
    spin: "Griezt ratu", spinning: "Rats griežas…", fine: "Viens grieziens katrai e-pasta adresei.",
    errName: "Lūdzu, ievadi savu vārdu.", errEmail: "Lūdzu, ievadi derīgu e-pasta adresi.", errRules: "Lai piedalītos, lūdzu, piekrīti spēles noteikumiem.",
    errServer: "Kaut kas neizdevās. Lūdzu, mēģini vēlreiz.",
    wonEyebrow: "APSVEICAM!", grandEyebrow: "GALVENĀ BALVA · APSVEICAM!", wonTitle: "Tu laimēji",
    codeLabel: "Tavs personīgais kods", singleUse: "Vienreizējai lietošanai", copy: "Kopēt", copied: "Nokopēts",
    codeNote: "Tavs kods ir nosūtīts arī uz", codeNoteEnd: ". Ievadi to, noformējot pasūtījumu.",
    codeNoteNoMail: "Pieraksti kodu — e-pastu neizdevās nosūtīt. Ievadi kodu, noformējot pasūtījumu.",
    expiry: "Kods derīgs līdz",
    howTo: "Kā saņemt balvu", claimIntro: "Atbildi uz e-pastu, ko tev nosūtījām, un norādi:", claimNote: "Apsveikums un instrukcijas ir nosūtītas uz",
    noneEyebrow: "PALDIES, KA PIEDALĪJIES", noneTitle: "Šoreiz bez laimesta",
    noneLead: (prize: string) => "Paldies, ka piedalījies! Šoreiz rats apstājās pie «" + prize + "». Ienāc veikalā — labas lapas un silts ūdens tevi gaida jebkurā gadījumā.",
    alreadyEyebrow: "JAU PIEDALĪJIES", alreadyTitle: "Tu jau esi griezis ratu",
    alreadyWon: "Šai e-pasta adresei jau ir izmantots grieziens. Tavs laimests —", alreadyWonEnd: "— ir nosūtīts uz",
    alreadyNone: "Šai e-pasta adresei jau ir izmantots grieziens. Paldies, ka piedalījies!",
    shop: "Doties uz veikalu",
    plTitle: "Balvu saraksts", plSub: (g: number, t: number) => g + (g === 1 ? " mate trauks" : " mate trauki") + " · " + t + (t === 1 ? " yerba tēja" : " yerba tējas") + ", ko vari laimēt bez maksas",
    grandBadge: "GALVENĀ BALVA", plGourds: "Bezmaksas mate trauks — viens no šiem", plTeas: "Bezmaksas yerba tēja — viena no šīm",
    plOther: "Citas balvas: 10%, 15% vai 20% atlaide un bezmaksas piegāde — ar personīgu vienreizējas lietošanas kodu.",
    locale: "lv-LV",
  },
  en: {
    eyebrow: "SPIN TO WIN", caption: "Good leaves. Warm water. A moment for you.",
    title: "Spin the wheel and win",
    lead: "Enter your name and email and spin the wheel. You can win a discount, free shipping, yerba tea or a mate gourd. We will email your prize to you.",
    nameLabel: "Name", emailLabel: "Email",
    rulesA: "I agree to the ", rulesLink: "game rules", rulesB: " and to my name and email being processed to send my prize. ", privacy: "Privacy policy",
    news: "I would like to receive YerbaTea news and offers by email (optional).",
    spin: "Spin the wheel", spinning: "Spinning…", fine: "One spin per email address.",
    errName: "Please enter your name.", errEmail: "Please enter a valid email address.", errRules: "Please agree to the game rules to take part.",
    errServer: "Something went wrong. Please try again.",
    wonEyebrow: "CONGRATULATIONS!", grandEyebrow: "GRAND PRIZE · CONGRATULATIONS!", wonTitle: "You won",
    codeLabel: "Your personal code", singleUse: "Single use only", copy: "Copy", copied: "Copied",
    codeNote: "Your code has also been sent to", codeNoteEnd: ". Enter it at checkout.",
    codeNoteNoMail: "Please note down your code — the email could not be sent. Enter it at checkout.",
    expiry: "The code is valid until",
    howTo: "How to claim your prize", claimIntro: "Reply to the email we sent you with:", claimNote: "Congratulations and instructions have been sent to",
    noneEyebrow: "THANKS FOR PLAYING", noneTitle: "No prize this time",
    noneLead: (prize: string) => "Thank you for taking part! This time the wheel stopped on “" + prize + "”. Visit the shop — good leaves and warm water are waiting for you either way.",
    alreadyEyebrow: "ALREADY PLAYED", alreadyTitle: "You have already spun the wheel",
    alreadyWon: "This email address has already used its spin. Your prize —", alreadyWonEnd: "— was sent to",
    alreadyNone: "This email address has already used its spin. Thank you for taking part!",
    shop: "Go to the shop",
    plTitle: "What you can win", plSub: (g: number, t: number) => g + (g === 1 ? " mate gourd" : " mate gourds") + " · " + t + (t === 1 ? " yerba tea" : " yerba teas") + " you can win for free",
    grandBadge: "GRAND PRIZE", plGourds: "Free gourd — one of these", plTeas: "Free yerba tea — one of these",
    plOther: "Other prizes: 10%, 15% or 20% off and free shipping — with a personal single-use code.",
    locale: "en-GB",
  },
} as const;

const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const shortGourdName = (n: string) => n.replace(/ Yerba Mate Gourd$/, "").replace(/ Mate Gourd$/, "");

function ProductGrid({ pool, products }: { pool: PoolName; products: PoolProduct[] }) {
  return (
    <ul className={"stw-pl-grid stw-pl-grid--" + pool}>
      {products.map((p) => (
        <li key={p.id}>
          <a href={p.url}>
            <span className="stw-pl-img">{p.image ? (
              // Product photos are shop uploads with unknown dimensions.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.image} alt="" loading="lazy" />
            ) : null}</span>
            <span className="stw-pl-name">{pool === "gourds" ? shortGourdName(p.name) : p.name}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

const EMPTY_POOLS: Record<PoolName, PoolProduct[]> = { gourds: [], teas: [] };

export default function SpinToWinGame({ lang, variant = "page", showPrizeList = true, pools = EMPTY_POOLS, shopHref = "/", privacyHref = "/privacy", rulesHref = "/spin-rules", onSpinRecorded }: SpinToWinGameProps) {
  const t = T[lang];
  const fieldId = (suffix: string) => (variant === "modal" ? `stw-modal-${suffix}` : `stw-${suffix}`);
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [phase, setPhase] = useState<Phase>("form");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [rules, setRules] = useState(false);
  const [news, setNews] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; rules?: string; server?: string }>({});
  const [result, setResult] = useState<SpinResponse | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const [spinKey, setSpinKey] = useState(0);
  const [copied, setCopied] = useState(false);
  // result shown only after the wheel stops
  const [revealed, setRevealed] = useState<SpinResponse | null>(null);
  // prize list: open on desktop, collapsed on phones (so the form stays close to the wheel)
  const [listOpen, setListOpen] = useState(true);
  useEffect(() => { if (window.innerWidth < 760) setListOpen(false); }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (phase === "spinning") return;
    const errs: typeof errors = {};
    if (name.trim().length < 2) errs.name = t.errName;
    if (!validEmail(email.trim())) errs.email = t.errEmail;
    if (!rules) errs.rules = t.errRules;
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setPhase("spinning");
    try {
      const res = await fetch("/api/wheel/spin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          rulesAccepted: rules,
          marketingConsent: news,
          locale: lang,
          companyWebsite,
        }),
      });
      const data = (await res.json()) as SpinResponse;
      if (data.status === "error") throw new Error(data.error);
      if (data.status === "ok" && data.discountCode) rememberDiscountCode(data.discountCode);
      if (data.status === "ok" || data.status === "already_spun") onSpinRecorded?.();
      setResult(data);
      const slice = typeof data.sliceIndex === "number" ? data.sliceIndex : sliceIndexOf(data.prizeId);
      setTarget(slice);
      if (data.status === "already_spun") {
        setRevealed(data);
        setPhase("already");
        return;
      }
      setSpinKey((k) => k + 1);
    } catch {
      setPhase("form");
      setErrors({ server: t.errServer });
    }
  }

  function onSpinEnd() {
    if (result && result.status === "ok") {
      setRevealed(result);
      setPhase("result");
    }
  }

  async function copy(code: string) {
    try { await navigator.clipboard.writeText(code); } catch { /* ignore */ }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  const outcome = revealed && "prizeId" in revealed ? outcomeById(revealed.prizeId) : undefined;
  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(t.locale, { day: "numeric", month: "long", year: "numeric" });

  const codeBox = (code: string) => (
    <div className="stw-code">
      <div>
        <span className="stw-code-label">{t.codeLabel}</span>
        <span className="stw-code-value">{code}</span>
        <span className="stw-code-tag">{t.singleUse}</span>
      </div>
      <button type="button" className="stw-btn stw-btn--outline" onClick={() => copy(code)}>{copied ? t.copied : t.copy}</button>
    </div>
  );

  return (
    <section className={"stw stw--" + variant} aria-labelledby={fieldId("title")}>
      <div className="stw-grid">
        <div className="stw-wheel-col">
          <p className="stw-eyebrow stw-eyebrow--light">{t.eyebrow}</p>
          <div className="stw-wheel-wrap">
            <SpinWheel lang={lang} targetIndex={target} spinKey={spinKey} instant={phase === "already"} onSpinEnd={onSpinEnd} />
          </div>
          <p className="stw-caption">{t.caption}</p>
        </div>

        <div className="stw-panel-col">
          {(phase === "form" || phase === "spinning") && (
            <div className="stw-panel">
              <h2 className="stw-title" id={fieldId("title")}>{t.title}</h2>
              <p className="stw-lead">{t.lead}</p>
              <form onSubmit={onSubmit} noValidate>
                <div className="stw-hp" aria-hidden="true">
                  <label htmlFor={fieldId("company")}>Company</label>
                  <input id={fieldId("company")} type="text" tabIndex={-1} autoComplete="off" value={companyWebsite} onChange={(e) => setCompanyWebsite(e.target.value)} />
                </div>
                <div className="stw-field">
                  <label htmlFor={fieldId("name")}>{t.nameLabel}</label>
                  <input id={fieldId("name")} type="text" autoComplete="given-name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} required />
                  {errors.name && <p className="stw-err">{errors.name}</p>}
                </div>
                <div className="stw-field">
                  <label htmlFor={fieldId("email")}>{t.emailLabel}</label>
                  <input id={fieldId("email")} type="email" autoComplete="email" inputMode="email" maxLength={160} value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} required />
                  {errors.email && <p className="stw-err">{errors.email}</p>}
                </div>
                <label className="stw-check">
                  <input type="checkbox" checked={rules} onChange={(e) => setRules(e.target.checked)} />
                  <span className="stw-box" aria-hidden="true" />
                  <span>{t.rulesA}<a href={rulesHref}>{t.rulesLink}</a>{t.rulesB}<a href={privacyHref}>{t.privacy}</a></span>
                </label>
                {errors.rules && <p className="stw-err">{errors.rules}</p>}
                <label className="stw-check">
                  <input type="checkbox" checked={news} onChange={(e) => setNews(e.target.checked)} />
                  <span className="stw-box" aria-hidden="true" />
                  <span>{t.news}</span>
                </label>
                <button type="submit" className="stw-btn stw-btn--primary stw-btn--block" disabled={phase === "spinning"}>
                  {phase === "spinning" ? t.spinning : t.spin}
                </button>
                {errors.server && <p className="stw-err">{errors.server}</p>}
                <p className="stw-fine">{t.fine}</p>
              </form>
            </div>
          )}

          {phase === "result" && revealed?.status === "ok" && revealed.prizeType === "discount" && (
            <div className="stw-panel stw-reveal" aria-live="polite">
              <p className="stw-eyebrow">{t.wonEyebrow}</p>
              <h2 className="stw-title" id={fieldId("title")}>{t.wonTitle}</h2>
              <p className="stw-prize">{revealed.prizeLabel}</p>
              {revealed.discountCode && codeBox(revealed.discountCode)}
              <p className="stw-note">{revealed.emailSent ? <>{t.codeNote} <strong>{email.trim()}</strong>{t.codeNoteEnd}</> : t.codeNoteNoMail}</p>
              {revealed.expiresAt && <p className="stw-fine">{t.expiry} {fmtDate(revealed.expiresAt)}.</p>}
              <a className="stw-btn stw-btn--primary" href={shopHref}>{t.shop}</a>
            </div>
          )}

          {phase === "result" && revealed?.status === "ok" && revealed.prizeType === "claim" && (
            <div className="stw-panel stw-reveal" aria-live="polite">
              <p className="stw-eyebrow">{outcome?.grand ? t.grandEyebrow : t.wonEyebrow}</p>
              <h2 className="stw-title" id={fieldId("title")}>{t.wonTitle}</h2>
              <div className="stw-product-win">
                {revealed.product?.image && (
                  <div className="stw-product-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={revealed.product.image} alt={revealed.product.name} />
                  </div>
                )}
                <div>
                  <p className="stw-prize">{revealed.prizeLabel}</p>
                  {revealed.product && <p className="stw-product-name">{revealed.product.name}</p>}
                </div>
              </div>
              <div className="stw-steps-box">
                <span className="stw-code-label">{t.howTo}</span>
                <p className="stw-steps-intro">{t.claimIntro}</p>
                <ol className="stw-steps">{(revealed.claimSteps ?? CLAIM_STEPS[lang]).map((s, i) => <li key={i}>{s}</li>)}</ol>
              </div>
              {revealed.emailSent && <p className="stw-note">{t.claimNote} <strong>{email.trim()}</strong>.</p>}
              <a className="stw-btn stw-btn--primary" href={shopHref}>{t.shop}</a>
            </div>
          )}

          {phase === "result" && revealed?.status === "ok" && revealed.prizeType === "none" && (
            <div className="stw-panel stw-reveal" aria-live="polite">
              <p className="stw-eyebrow">{t.noneEyebrow}</p>
              <h2 className="stw-title" id={fieldId("title")}>{t.noneTitle}</h2>
              <p className="stw-lead">{t.noneLead(revealed.prizeLabel)}</p>
              <a className="stw-btn stw-btn--primary" href={shopHref}>{t.shop}</a>
            </div>
          )}

          {phase === "already" && revealed?.status === "already_spun" && (
            <div className="stw-panel stw-reveal" aria-live="polite">
              <p className="stw-eyebrow">{t.alreadyEyebrow}</p>
              <h2 className="stw-title" id={fieldId("title")}>{t.alreadyTitle}</h2>
              <p className="stw-lead">
                {revealed.prizeType === "none" ? t.alreadyNone : (
                  <>{t.alreadyWon} <strong>{revealed.prizeLabel}{revealed.product ? ": " + revealed.product.name : ""}</strong> {t.alreadyWonEnd} <strong>{email.trim()}</strong>.</>
                )}
              </p>
              {revealed.discountCode && codeBox(revealed.discountCode)}
              <a className="stw-btn stw-btn--primary" href={shopHref}>{t.shop}</a>
            </div>
          )}
        </div>
      </div>

      {showPrizeList && variant === "page" && (
        <details className="stw-prize-list" open={listOpen} onToggle={(e) => setListOpen((e.currentTarget as HTMLDetailsElement).open)}>
          <summary>
            <span className="stw-pl-title">{t.plTitle}</span>
            <span className="stw-pl-sub">{t.plSub(pools.gourds.length, pools.teas.length)}</span>
            <span className="stw-pl-toggle" aria-hidden="true" />
          </summary>
          <div className="stw-pl-body">
            <div className="stw-pl-group">
              <p className="stw-pl-head"><span className="stw-pl-badge">{t.grandBadge}</span> {t.plGourds}</p>
              <ProductGrid pool="gourds" products={pools.gourds} />
            </div>
            <div className="stw-pl-group">
              <p className="stw-pl-head">{t.plTeas}</p>
              <ProductGrid pool="teas" products={pools.teas} />
            </div>
            <p className="stw-pl-other">{t.plOther}</p>
          </div>
        </details>
      )}
    </section>
  );
}
