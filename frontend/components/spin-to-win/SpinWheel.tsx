"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { SLICES, outcomeById, sliceGeometry, type Lang, type WheelSlice } from "./prizes";

export interface SpinWheelProps {
  lang: Lang;
  /** visual slices ({ id, angle }); defaults to prizes.json → slices (16 variable-width slices) */
  slices?: WheelSlice[];
  /** slice index the wheel must land on; null = idle. Set it from the SERVER response (sliceIndex). */
  targetIndex: number | null;
  /** change this value to trigger a new spin towards targetIndex */
  spinKey?: number;
  /** called when the deceleration finishes */
  onSpinEnd?: () => void;
  /** idle rotation in degrees (default 0 = slice border under the pointer) */
  idleRotation?: number;
  /** jump to the target without spinning (e.g. "already played" state) */
  instant?: boolean;
  className?: string;
}

const C = 220;
const R_OUT = 214;
const R = 196;
const SPIN_MS = 4800;
const FULL_TURNS = 6;

// explicit per-slice colours so no two neighbouring slices (incl. last/first) share a colour;
// grand prize = terracotta with gold outline, free tea = terracotta
const SLICE_COLORS = [
  { bg: "#233d32", fg: "#f6f3ea" }, // shipping
  { bg: "#f6f3ea", fg: "#233d32" }, // 10%
  { bg: "#e7e9dd", fg: "#233d32" }, // 15%
  { bg: "#233d32", fg: "#f6f3ea" }, // shipping
  { bg: "#f6f3ea", fg: "#233d32" }, // 20%
  { bg: "#e7e9dd", fg: "#233d32" }, // 10%
  { bg: "#ba492e", fg: "#f6f3ea" }, // tea
  { bg: "#f6f3ea", fg: "#233d32" }, // shipping
  { bg: "#233d32", fg: "#f6f3ea" }, // 10%
  { bg: "#e7e9dd", fg: "#233d32" }, // none
  { bg: "#f6f3ea", fg: "#233d32" }, // shipping
  { bg: "#233d32", fg: "#f6f3ea" }, // 15%
  { bg: "#e7e9dd", fg: "#233d32" }, // 10%
  { bg: "#f6f3ea", fg: "#233d32" }, // shipping
  { bg: "#233d32", fg: "#f6f3ea" }, // 20%
  { bg: "#ba492e", fg: "#f6f3ea" }, // grand: gourd
];

function pt(r: number, a: number): [number, number] {
  const rad = (a * Math.PI) / 180;
  return [C + r * Math.sin(rad), C - r * Math.cos(rad)];
}
const f = (n: number) => n.toFixed(2);
const mod360 = (n: number) => ((n % 360) + 360) % 360;

function starPath(cx: number, cy: number, ro: number, ri: number): string {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? ro : ri;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    d += (i ? "L" : "M") + f(cx + r * Math.cos(a)) + " " + f(cy + r * Math.sin(a));
  }
  return d + "Z";
}

/**
 * Radial label transform. Text runs along the slice radius.
 * Right half: reads outward. Left half: turned 180° around its own centre so it is never upside down.
 * Narrow slices (gourd, no prize) are never flipped.
 */
function labelTransform(mid: number, restRotation: number, narrow: boolean): string {
  const a = mod360(mid + restRotation);
  const flip = a > 180 && a < 360 && !narrow;
  return "translate(" + C + " " + C + ") rotate(" + f(mid + 90) + ")" + (flip ? " rotate(180 -128 0)" : "");
}

/** Editorial SVG prize wheel: forest / cream / terracotta / sage slices, brass rim, cream medallion, terracotta pointer. */
export default function SpinWheel({ lang, slices = SLICES, targetIndex, spinKey = 0, onSpinEnd, idleRotation = 0, instant = false, className }: SpinWheelProps) {
  const geo = useMemo(() => sliceGeometry(slices), [slices]);
  const [rotation, setRotation] = useState(idleRotation);
  const [animate, setAnimate] = useState(false);
  const rotationRef = useRef(idleRotation);
  const [labelRotation, setLabelRotation] = useState(idleRotation);
  const endCb = useRef(onSpinEnd);
  endCb.current = onSpinEnd;

  useEffect(() => {
    if (targetIndex == null) return;
    const g = geo[targetIndex] ?? geo[0];
    // jitter stays well inside the slice, even for the narrow 12° gourd slice
    const jitter = (Math.random() - 0.5) * g.angle * 0.5;
    const target = 360 - g.mid + jitter;
    const base = rotationRef.current - mod360(rotationRef.current);
    const end = base + 360 * FULL_TURNS + mod360(target);
    if (instant) {
      setAnimate(false);
      setRotation(mod360(target));
      setLabelRotation(mod360(target));
      rotationRef.current = mod360(target);
      return;
    }
    setAnimate(true);
    setRotation(end);
    rotationRef.current = end;
    const t = window.setTimeout(() => endCb.current?.(), SPIN_MS + 150);
    const t2 = window.setTimeout(() => setLabelRotation(end), SPIN_MS);
    return () => { window.clearTimeout(t); window.clearTimeout(t2); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinKey, targetIndex]);

  // Labels are kept readable relative to the screen, based on the RESTING rotation.
  const restRotation = labelRotation;
  const up = (s: string) => s.toLocaleUpperCase(lang === "lv" ? "lv-LV" : "en-GB");

  const drawn = useMemo(() => {
    return geo.map((G, i) => {
      const p = outcomeById(G.id);
      if (!p) return null;
      const [sx, sy] = pt(R, G.a0);
      const [ex, ey] = pt(R, G.a1);
      const pal = SLICE_COLORS[i % SLICE_COLORS.length];
      const lines = p.short[lang];
      const big = /^\d+%$/.test(lines[0]);
      const narrow = G.angle < 16;
      const [dx, dy] = pt(R - 12, G.mid);
      return (
        <g key={G.id + "-" + i}>
          <path
            d={"M" + C + " " + C + " L" + f(sx) + " " + f(sy) + " A" + R + " " + R + " 0 0 1 " + f(ex) + " " + f(ey) + " Z"}
            fill={pal.bg}
            stroke={p.grand ? "#d8c39a" : "#f6f3ea"}
            strokeWidth={p.grand ? 2 : 1.5}
            strokeLinejoin="round"
          />
          <g transform={labelTransform(G.mid, restRotation, narrow)}>
            {narrow ? (
              <>
                {/* narrow slice: one short radial line centered in the band; grand prize gets a star below the pointer */}
                <text
                  x={p.grand ? -106 : -126}
                  y={0}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={pal.fg}
                  fontFamily="Inter, Arial, sans-serif"
                  fontSize={9}
                  fontWeight={600}
                  letterSpacing={0.2}
                >
                  {p.grand ? (lang === "lv" ? "MATE TRAUKS" : "FREE GOURD") : up(lines[0] + " " + lines[1])}
                </text>
                {p.grand && <path d={starPath(-(R - 42), 0, 5.5, 2.4)} fill="#d8c39a" />}
              </>
            ) : big ? (
              <>
                {/* discount slice: one clean radial line "10% ATLAIDE" / "10% OFF" */}
                <text x={-116} y={0} textAnchor="middle" dominantBaseline="middle" fill={pal.fg} fontFamily="Inter, Arial, sans-serif" fontSize={14} fontWeight={600} letterSpacing={0.8}>
                  {lines[0] + " " + up(lines[1])}
                </text>
              </>
            ) : (
              <>
                <text x={-128} y={-7} textAnchor="middle" dominantBaseline="middle" fill={pal.fg} fontFamily="Inter, Arial, sans-serif" fontSize={12} fontWeight={600} letterSpacing={1}>
                  {up(lines[0])}
                </text>
                <text x={-128} y={7} textAnchor="middle" dominantBaseline="middle" fill={pal.fg} fontFamily="Inter, Arial, sans-serif" fontSize={12} fontWeight={600} letterSpacing={1}>
                  {up(lines[1])}
                </text>
              </>
            )}
          </g>
          {!narrow && !big && <circle cx={f(dx)} cy={f(dy)} r={2.2} fill="#b08d57" />}
        </g>
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo, lang, restRotation]);

  return (
    <svg className={"stw-wheel" + (className ? " " + className : "")} viewBox="0 0 440 440" role="img" aria-label={lang === "lv" ? "Laimes rats" : "Prize wheel"}>
      <circle cx={C} cy={C} r={R_OUT} fill="#233d32" />
      <circle cx={C} cy={C} r={R_OUT - 1} fill="none" stroke="#b08d57" strokeWidth={1} />
      <circle cx={C} cy={C} r={R + 3} fill="none" stroke="#b08d57" strokeWidth={1} opacity={0.55} />

      <g
        className="stw-rotor"
        style={{
          transformOrigin: C + "px " + C + "px",
          transformBox: "view-box",
          transform: "rotate(" + rotation + "deg)",
          transition: animate ? "transform " + SPIN_MS + "ms cubic-bezier(.12,.72,.08,1)" : "none",
        }}
      >
        {drawn}
      </g>

      {geo.map((G, k) => {
        const [x, y] = pt(R_OUT - 9, G.a0);
        return <circle key={k} cx={f(x)} cy={f(y)} r={2.6} fill="#d8c39a" />;
      })}

      <circle cx={C} cy={C} r={52} fill="#b08d57" />
      <circle cx={C} cy={C} r={48} fill="#f6f3ea" />
      <circle cx={C} cy={C} r={42} fill="none" stroke="#233d32" strokeWidth={1} />
      <text x={C} y={C + 1} textAnchor="middle" dominantBaseline="middle" fontFamily="'Cormorant Garamond', Georgia, serif" fontSize={34} fontWeight={600} fill="#233d32">YT</text>
      <text x={C} y={C + 22} textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontSize={6.5} fontWeight={600} letterSpacing={1.6} fill="#ba492e">YERBA MATE</text>

      <path d={"M" + C + " 50 L" + (C + 15) + " 8 L" + (C - 15) + " 8 Z"} fill="#ba492e" stroke="#f6f3ea" strokeWidth={2.5} strokeLinejoin="miter" />
      <rect x={C - 17} y={2} width={34} height={7} fill="#233d32" />
    </svg>
  );
}
