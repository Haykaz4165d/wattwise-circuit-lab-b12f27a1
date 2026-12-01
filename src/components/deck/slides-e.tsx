import { useEffect, useRef, useState } from "react";
import { Cable, Gamepad2, Lightbulb, RotateCcw } from "lucide-react";
import { Kicker, SlideLayout, delay } from "./SlideLayout";
import { cn } from "@/lib/utils";

/** Bulb drawing; `level` 0..1 is its brightness (P/P_nominal). */
function Bulb({ level, broken = false, size = 120 }: { level: number; broken?: boolean; size?: number }) {
  return (
    <svg width={size} height={size * 1.35} viewBox="0 0 100 135" aria-hidden>
      <circle cx="50" cy="45" r="44" className="fill-led transition-opacity duration-500" style={{ opacity: broken ? 0 : level * 0.35 }} />
      <path d="M50 8a34 34 0 0 0-20 61c5 4 7 9 7 15h26c0-6 2-11 7-15A34 34 0 0 0 50 8z"
        className={cn("stroke-foreground/70 transition-colors duration-500", level > 0 && !broken ? "fill-led" : "fill-secondary")}
        style={{ fillOpacity: broken ? 0.3 : 0.25 + level * 0.75 }} strokeWidth="3" />
      {broken ? (
        <path d="M38 40l24 24M62 40L38 64" className="stroke-destructive" strokeWidth="6" strokeLinecap="round" />
      ) : (
        <path d="M40 70l5-22 5 12 5-12 5 22" fill="none" className="stroke-foreground/60" strokeWidth="3" />
      )}
      <rect x="36" y="86" width="28" height="10" rx="3" className="fill-muted-foreground" />
      <rect x="38" y="98" width="24" height="10" rx="3" className="fill-muted-foreground" />
      <rect x="43" y="110" width="14" height="8" rx="3" className="fill-foreground/60" />
    </svg>
  );
}

function CompareCard({ title, rows, tone, d }: { title: string; rows: string[]; tone: "primary" | "led"; d: number }) {
  return (
    <div className="glass-card a-rise rounded-[32px] p-10" style={delay(d)}>
      <h3 className={cn("text-[44px] font-extrabold", tone === "primary" ? "text-primary" : "text-led")}>{title}</h3>
      <ul className="mt-6 space-y-4 text-[28px] leading-snug">
        {rows.map((r) => (
          <li key={r} className="flex gap-4"><span className={tone === "primary" ? "text-primary" : "text-led"}>●</span><span>{r}</span></li>
        ))}
      </ul>
    </div>
  );
}

/* Series vs parallel connections — theory */
export function CircuitsSlide() {
  return (
    <SlideLayout>
      <div className="absolute inset-x-[110px] top-[90px]">
        <Kicker><Cable className="h-6 w-6" /> Էլեկտրական շղթաներ</Kicker>
        <h2 className="slide-title a-rise mt-6" style={delay(120)}>
          Հաջորդաբար և <span className="text-gradient-energy">զուգահեռ</span> միացում
        </h2>
        <div className="mt-12 grid grid-cols-2 gap-10">
          <CompareCard d={250} tone="primary" title="Հաջորդաբար" rows={[
            "Հոսանքը նույնն է բոլոր սարքերում՝ I = I₁ = I₂",
            "Լարումը բաժանվում է՝ U = U₁ + U₂",
            "Դիմադրությունը գումարվում է՝ R = R₁ + R₂",
            "Մեկ լամպը այրվի՝ բոլորը կմարեն",
            "Օրինակ՝ տոնածառի հին գիրլյանդա",
          ]} />
          <CompareCard d={400} tone="led" title="Զուգահեռ" rows={[
            "Լարումը նույնն է բոլոր սարքերում՝ U = U₁ = U₂",
            "Հոսանքը բաժանվում է՝ I = I₁ + I₂",
            "1/R = 1/R₁ + 1/R₂",
            "Յուրաքանչյուր սարք աշխատում է առանձին",
            "Օրինակ՝ տան վարդակներն ու լամպերը",
          ]} />
        </div>
      </div>
    </SlideLayout>
  );
}

export type Mode = "series" | "parallel" | "mixed";
export const SOURCE_U = 12; // V
export const BULB_R = 6; // Ω, each bulb: 12 V → 2 A, 24 W nominal
const P_NOM = (SOURCE_U * SOURCE_U) / BULB_R;

export type BulbState = { u: number; i: number; p: number };
export type Circuit = { r: number; i: number; bulbs: BulbState[] };

const off = (n: number): Circuit => ({ r: Infinity, i: 0, bulbs: Array.from({ length: n }, () => ({ u: 0, i: 0, p: 0 })) });
const st = (i: number): BulbState => ({ u: i * BULB_R, i, p: i * i * BULB_R });

/** Ohm's law for identical bulbs; a removed bulb is an open circuit. Mixed: bulb 1 in series with the others in parallel. */
export function solveCircuit(mode: Mode, broken: boolean[], U = SOURCE_U): Circuit {
  const n = broken.length;
  if (mode === "series") {
    if (broken.some(Boolean)) return off(n);
    const r = n * BULB_R, i = U / r;
    return { r, i, bulbs: broken.map(() => st(i)) };
  }
  if (mode === "parallel") {
    const k = broken.filter((b) => !b).length;
    if (!k) return off(n);
    const i1 = U / BULB_R;
    return { r: BULB_R / k, i: i1 * k, bulbs: broken.map((b) => st(b ? 0 : i1)) };
  }
  const k = broken.slice(1).filter((b) => !b).length;
  if (broken[0] || !k) return off(n);
  const r = BULB_R + BULB_R / k, i = U / r;
  return { r, i, bulbs: broken.map((b, j) => st(j === 0 ? i : b ? 0 : i / k)) };
}

/** The lab circuit: an empty socket is an open branch, and an open switch stops everything. */
export function labCircuit(mode: Mode, filled: boolean[], switchOn: boolean): Circuit {
  if (!switchOn) return off(filled.length);
  return solveCircuit(mode, filled.map((f) => !f));
}

const fmt = (x: number, d = 2) => (Number.isFinite(x) ? String(+x.toFixed(d)) : "∞");
const flowDur = (amps: number) => `${Math.max(0.18, 1.4 / amps)}s`;

function Wire({ v = false, len, amps = 0 }: { v?: boolean; len: number; amps?: number }) {
  return (
    <div
      className={cn("wire shrink-0", v && "wire-v", amps > 0 && "wire-flow")}
      style={{ ...(v ? { width: 8, height: len } : { height: 8, width: len }), ["--flow-dur" as string]: flowDur(amps) }}
    />
  );
}

/** Bulb with light rays; `pop` replays the screw-in animation when the bulb is placed. */
function LitBulb({ level, size }: { level: number; size: number }) {
  return (
    <div className="relative" style={{ width: size, height: size * 1.35 }}>
      {level > 0 && (
        <svg className="spin-slow pointer-events-none absolute" viewBox="0 0 200 200" aria-hidden
          style={{ width: size * 2.2, height: size * 2.2, left: -size * 0.6, top: -size * 0.7, opacity: 0.25 + level * 0.75 }}>
          {Array.from({ length: 12 }, (_, k) => (
            <line key={k} x1="100" y1="22" x2="100" y2="6" className="stroke-primary" strokeWidth="5" strokeLinecap="round" transform={`rotate(${k * 30} 100 100)`} />
          ))}
        </svg>
      )}
      <div key={level > 0 ? "on" : "off"} className={cn(level > 0 && "bulb-flicker")}>
        <Bulb level={level} size={size} />
      </div>
    </div>
  );
}

type DragSrc = "tray" | number;

function Socket({ idx, s, has, size, target, onGrab, onTap }: {
  idx: number; s: BulbState; has: boolean; size: number; target: boolean;
  onGrab: (e: React.PointerEvent, from: DragSrc) => void; onTap: (i: number) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <button
        data-socket={idx}
        aria-label={has ? `Լամպ ${idx + 1}՝ հանել` : `Վարդակ ${idx + 1}՝ դնել լամպ`}
        onClick={() => onTap(idx)}
        onPointerDown={has ? (e) => onGrab(e, idx) : undefined}
        className={cn("relative flex touch-none select-none flex-col items-center justify-end rounded-2xl transition-colors",
          has ? "cursor-grab" : "cursor-pointer border-[3px] border-dashed border-muted-foreground/60",
          target && "socket-target border-primary bg-primary/15")}
        style={{ width: size + 16, height: size * 1.35 + 16 }}
      >
        {has ? (
          <div className="bulb-in"><LitBulb level={Math.min(1, s.p / P_NOM)} size={size} /></div>
        ) : (
          <div className="mb-2 h-[22px] w-[36px] rounded-md bg-muted-foreground/60" />
        )}
      </button>
      <div className="slide-num w-[140px] text-left text-[22px] font-semibold leading-tight">
        <div className="font-bold text-led">L{idx + 1}</div>
        <div>U = {fmt(s.u)} Վ</div>
        <div>I = {fmt(s.i)} Ա</div>
        <div>P = {fmt(s.p, 1)} Վտ</div>
      </div>
    </div>
  );
}

function Battery() {
  return (
    <div className="flex shrink-0 flex-col items-center">
      <div className="flex items-center gap-2">
        <div className="h-[90px] w-[10px] rounded bg-foreground" />
        <div className="h-[50px] w-[10px] rounded bg-foreground/70" />
      </div>
      <div className="slide-num mt-2 text-[24px] font-bold">{SOURCE_U} Վ</div>
    </div>
  );
}

/** Knife switch: the lever swings down onto the contact when closed. */
function KnifeSwitch({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button onClick={onToggle} aria-pressed={on} aria-label="Անջատիչ" className="flex shrink-0 flex-col items-center">
      <svg width="130" height="90" viewBox="0 0 130 90" aria-hidden>
        <circle cx="16" cy="60" r="10" className="fill-foreground" />
        <circle cx="114" cy="60" r="10" className={on ? "fill-primary" : "fill-foreground"} />
        <g style={{ transform: `rotate(${on ? 0 : -38}deg)`, transformOrigin: "16px 60px", transition: "transform 0.45s cubic-bezier(0.3, 1.5, 0.5, 1)" }}>
          <rect x="12" y="55" width="104" height="10" rx="5" className={on ? "fill-primary" : "fill-muted-foreground"} />
          <rect x="100" y="40" width="10" height="22" rx="4" className="fill-destructive" />
        </g>
      </svg>
      <span className={cn("slide-chrome rounded-full px-4 py-1 font-bold", on ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground")}>
        {on ? "ՄԻԱՑՎԱԾ" : "ԱՆՋԱՏՎԱԾ"}
      </span>
    </button>
  );
}

function ParallelGroup({ ids, c, filled, size, target, onGrab, onTap }: {
  ids: number[]; c: Circuit; filled: boolean[]; size: number; target: number | null;
  onGrab: (e: React.PointerEvent, from: DragSrc) => void; onTap: (i: number) => void;
}) {
  const live = c.i > 0;
  return (
    <div className={cn("flex flex-col justify-center gap-2 border-x-[8px] py-1 transition-colors", live ? "border-primary" : "border-muted-foreground/45")}>
      {ids.map((i) => (
        <div key={i} className="flex items-center">
          <Wire len={34} amps={c.bulbs[i]!.i} />
          <Socket idx={i} s={c.bulbs[i]!} has={!!filled[i]} size={size} target={target === i} onGrab={onGrab} onTap={onTap} />
          <Wire len={16} amps={c.bulbs[i]!.i} />
        </div>
      ))}
    </div>
  );
}

/* Interactive circuit lab: drag bulbs into sockets, flip the switch, read real U, I, P per bulb */
export function BulbGameSlide() {
  const [mode, setMode] = useState<Mode>("series");
  const [filled, setFilled] = useState<boolean[]>([false, false, false]);
  const [on, setOn] = useState(false);
  const [drag, setDrag] = useState<{ from: DragSrc; x: number; y: number } | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const c = labCircuit(mode, filled, on);
  const loose = filled.filter((f) => !f).length;
  const n = filled.length;

  const toLocal = (cx: number, cy: number) => {
    const el = boxRef.current!;
    const r = el.getBoundingClientRect();
    const k = r.width / el.offsetWidth || 1;
    return { x: (cx - r.left) / k, y: (cy - r.top) / k };
  };
  const socketAt = (cx: number, cy: number): number | null => {
    for (const el of document.elementsFromPoint(cx, cy)) {
      const v = (el as HTMLElement).dataset?.["socket"];
      if (v !== undefined) return Number(v);
    }
    return null;
  };

  const grab = (e: React.PointerEvent, from: DragSrc) => {
    e.preventDefault();
    e.stopPropagation();
    start.current = { x: e.clientX, y: e.clientY, moved: false };
    setDrag({ from, ...toLocal(e.clientX, e.clientY) });
  };

  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      const s0 = start.current;
      if (s0 && Math.hypot(e.clientX - s0.x, e.clientY - s0.y) > 6) s0.moved = true;
      setDrag((d) => (d ? { ...d, ...toLocal(e.clientX, e.clientY) } : d));
      const t = socketAt(e.clientX, e.clientY);
      setTarget(t !== null && !filled[t] ? t : null);
    };
    const up = (e: PointerEvent) => {
      const moved = start.current?.moved;
      const t = socketAt(e.clientX, e.clientY);
      if (moved) {
        setFilled((f) => {
          const next = [...f];
          if (typeof drag.from === "number") next[drag.from] = false;
          if (t !== null && !f[t]) next[t] = true;
          return next;
        });
      }
      setDrag(null);
      setTarget(null);
      // The click that follows this pointerup must still see `moved`; clear it afterwards.
      setTimeout(() => { start.current = null; }, 0);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  });

  // Tap: an empty socket takes a bulb from the tray; a full one gives it back.
  const tap = (i: number) => {
    if (start.current?.moved) return;
    setFilled((f) => {
      if (!f[i] && !f.some((x) => !x)) return f;
      return f.map((x, j) => (j === i ? !x : x));
    });
  };
  const choose = (m: Mode) => setMode(m);
  const setCount = (k: number) => { setFilled(Array(k).fill(false)); setOn(false); };
  const btn = (active: boolean) =>
    cn("rounded-full border-2 px-7 py-3 text-[26px] font-bold transition-colors",
      active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary/60 text-foreground hover:bg-secondary");
  const ids = filled.map((_, i) => i);
  const size = mode !== "series" && n > 3 ? 50 : 64;
  const totalP = c.bulbs.reduce((a, b) => a + b.p, 0);
  const sockProps = { size, onGrab: grab, onTap: tap };
  const stop = (e: React.TouchEvent) => e.stopPropagation();
  const hint = !on && loose === 0 ? "Բոլոր լամպերը տեղում են․ միացրու անջատիչը" : loose > 0 ? "Բռնիր լամպը դարակից և քաշիր դատարկ վարդակի վրա" : "Լամպը հանելու համար քաշիր այն դարակ կամ սեղմիր վրան";

  return (
    <SlideLayout>
      <div ref={boxRef} className="absolute inset-x-[100px] top-[70px]" onTouchStart={stop} onTouchEnd={stop}>
        <Kicker tone="led"><Gamepad2 className="h-6 w-6" /> Լաբորատորիա</Kicker>
        <h2 className="slide-title a-rise mt-4" style={delay(120)}>Հավաքիր <span className="text-gradient-energy">շղթան</span></h2>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button className={btn(mode === "series")} onClick={() => choose("series")}>Հաջորդաբար</button>
          <button className={btn(mode === "parallel")} onClick={() => choose("parallel")}>Զուգահեռ</button>
          <button className={btn(mode === "mixed")} onClick={() => choose("mixed")}>Խառը</button>
          <span className="mx-3 text-[24px] font-semibold text-muted-foreground">Լամպեր՝</span>
          {[2, 3, 4].map((k) => (
            <button key={k} disabled={mode === "mixed" && k < 3} className={cn(btn(n === k), "disabled:opacity-30")} onClick={() => setCount(k)}>{k}</button>
          ))}
          <button className={btn(false)} onClick={() => setCount(n)} aria-label="Վերականգնել"><RotateCcw className="h-7 w-7" /></button>
        </div>

        <div className="glass-card mt-6 flex h-[470px] items-center justify-center rounded-[36px] px-8">
          <Battery />
          <Wire len={30} amps={c.i} />
          <KnifeSwitch on={on} onToggle={() => setOn((x) => !x)} />
          <Wire len={30} amps={c.i} />
          {mode === "series" && ids.map((i) => (
            <div key={i} className="flex items-center">
              <Socket idx={i} s={c.bulbs[i]!} has={!!filled[i]} target={target === i} {...sockProps} />
              <Wire len={24} amps={c.i} />
            </div>
          ))}
          {mode === "parallel" && <ParallelGroup ids={ids} c={c} filled={filled} target={target} {...sockProps} />}
          {mode === "mixed" && (
            <>
              <Socket idx={0} s={c.bulbs[0]!} has={!!filled[0]} target={target === 0} {...sockProps} />
              <Wire len={24} amps={c.i} />
              <ParallelGroup ids={ids.slice(1)} c={c} filled={filled} target={target} {...sockProps} />
            </>
          )}
          <Wire len={30} amps={c.i} />
          <span className="text-[30px] font-bold text-muted-foreground">↩</span>
        </div>

        <div className="mt-6 grid grid-cols-[1fr_1fr_1fr_1.4fr] gap-6 text-[26px]">
          {[["R ընդհ.", `${fmt(c.r)} Օմ`], ["I ընդհ.", `${fmt(c.i)} Ա`], ["P ընդհ.", `${fmt(totalP, 1)} Վտ`]].map(([k, v]) => (
            <div key={k} className="glass-card rounded-[20px] px-6 py-3">
              <div className="font-semibold text-muted-foreground">{k}</div>
              <div className="slide-num font-bold text-primary">{v}</div>
            </div>
          ))}
          <div className="glass-card flex items-center gap-4 rounded-[20px] px-5 py-2" aria-label="Լամպերի դարակ">
            <span className="font-semibold text-muted-foreground">Դարակ</span>
            {loose === 0 && <span className="text-[22px] text-muted-foreground">դատարկ է</span>}
            {Array.from({ length: loose }, (_, k) => (
              <button key={k} aria-label="Վերցնել լամպը" onPointerDown={(e) => grab(e, "tray")}
                className={cn("bob touch-none cursor-grab select-none", drag?.from === "tray" && k === loose - 1 && "opacity-30")} style={{ animationDelay: `${k * 0.3}s` }}>
                <Bulb level={0} size={40} />
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3 text-[24px] font-semibold text-muted-foreground">
          <Lightbulb className="h-7 w-7 text-led" /> {hint}
        </div>

        {drag && start.current?.moved && (
          <div className="drag-ghost pointer-events-none absolute z-50" style={{ left: drag.x, top: drag.y }}>
            <Bulb level={0} size={70} />
          </div>
        )}
      </div>
    </SlideLayout>
  );
}
