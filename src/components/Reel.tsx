import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { STRIP, symbolAt, type SymbolId } from "@/lib/slots";
import { SymbolIcon } from "./SymbolIcon";

export type ReelHandle = {
  spinTo: (target: number, stopAfterMs: number) => Promise<void>;
  setCenter: (index: number) => void;
};

type Phase = "idle" | "accel" | "run" | "settle" | "recoil";

interface Props {
  index: number;
  initialIndex: number;
  highlight: boolean;
  dim: boolean;
  onStopping: (index: number) => void;
}

const COPIES = 3;
const ACCEL_MS = 150;
const RECOIL_MS = 170;
const CELLS_PER_SEC = 42; // скорость вращения в «символах» за секунду
const MIN_TRAVEL = 4; // минимальный пробег при остановке, в символах
const BOUNCE = 0.34; // отскок в долях символа

const CELLS: SymbolId[] = [];
for (let c = 0; c < COPIES; c++) STRIP.forEach((s) => CELLS.push(s));

const smooth = (t: number) => t * t * (3 - 2 * t);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

export const Reel = forwardRef<ReelHandle, Props>(function Reel(
  { index, initialIndex, highlight, dim, onStopping },
  ref,
) {
  const windowRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const [cell, setCell] = useState(96);
  const [center, setCenterState] = useState(initialIndex);

  const st = useRef({
    p: 0,
    v: 0,
    phase: "idle" as Phase,
    cell: 96,
    center: initialIndex,
    pendingTarget: initialIndex,
    raf: 0,
    last: 0,
    // settle
    from: 0,
    to: 0,
    dur1: 0,
    t0: 0,
    stopAt: 0,
    vmax: 0,
    resolve: null as null | (() => void),
    lastBlur: false,
  });

  // инициализация позиции
  useEffect(() => {
    const s = st.current;
    s.cell = cell;
    s.p = (STRIP.length + s.center - 1) * cell;
    if (stripRef.current) stripRef.current.style.transform = `translate3d(0,${-s.p}px,0)`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // отзывчивая высота символа
  useEffect(() => {
    const el = windowRef.current;
    if (!el) return;
    const apply = () => {
      const h = el.clientHeight / 3;
      if (h <= 4) return;
      const prev = st.current.cell;
      setCell(h);
      const s = st.current;
      s.cell = h;
      s.p = (STRIP.length + s.center - 1) * h;
      if (Math.abs(prev - h) > 0.5 && stripRef.current) {
        stripRef.current.style.transform = `translate3d(0,${-s.p}px,0)`;
      }
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const loop = () => {
    const s = st.current;
    const now = performance.now();
    const dt = Math.min(64, now - s.last) / 1000;
    s.last = now;

    let blur = false;

    if (s.phase === "accel") {
      const t = (now - s.t0) / ACCEL_MS;
      const k = Math.min(1, t);
      s.v = s.vmax * smooth(k);
      s.p -= s.v * dt;
      if (k >= 1) s.phase = "run";
      blur = s.v > s.vmax * 0.35;
    } else if (s.phase === "run") {
      s.v = s.vmax;
      s.p -= s.v * dt;
      if (now >= s.stopAt) {
        // рассчитываем точную остановку
        const H = s.cell;
        const L = STRIP.length * H;
        const base = (STRIP.length + s.pendingTarget! - 1) * H;
        const travel0 = s.p - base;
        let m = Math.ceil((MIN_TRAVEL * H - travel0) / L);
        if (m < 0) m = 0;
        let to = base - m * L;
        let from = s.p;
        if (to < H) {
          to += L;
          from += L;
        }
        s.from = from;
        s.to = to;
        const d1 = from - to + BOUNCE * H;
        s.dur1 = ((2 * d1) / s.vmax) * 1000; // мс
        s.t0 = now;
        s.phase = "settle";
        onStopping(index);
      }
      blur = true;
    } else if (s.phase === "settle") {
      const t = Math.min(1, (now - s.t0) / s.dur1);
      const a = s.vmax / s.dur1;
      const dist = s.vmax * (t * s.dur1) - 0.5 * a * (t * s.dur1) * (t * s.dur1);
      s.p = s.from - dist;
      s.v = Math.max(0, s.vmax - a * t * s.dur1);
      blur = s.v > s.vmax * 0.3;
      if (t >= 1) {
        s.p = s.to - BOUNCE * s.cell;
        s.t0 = now;
        s.phase = "recoil";
        s.v = 0;
      }
    } else if (s.phase === "recoil") {
      const t = Math.min(1, (now - s.t0) / RECOIL_MS);
      s.p = s.to - BOUNCE * s.cell * (1 - easeOutCubic(t));
      if (t >= 1) {
        s.p = s.to;
        s.center = s.pendingTarget!;
        s.phase = "idle";
        s.v = 0;
        setCenterState(s.pendingTarget!);
        const r = s.resolve;
        s.resolve = null;
        r?.();
      }
    }

    // держим позицию в безопасном диапазоне (сдвиг на длину полосы невидим)
    const H = s.cell;
    const L = STRIP.length * H;
    while (s.p < H) s.p += L;
    while (s.p > L * 2.6) s.p -= L;

    if (stripRef.current) {
      stripRef.current.style.transform = `translate3d(0,${-s.p}px,0)`;
      const wantBlur = blur && s.cell > 30;
      if (wantBlur !== s.lastBlur) {
        stripRef.current.style.filter = wantBlur ? "blur(1.6px)" : "none";
        stripRef.current.style.opacity = wantBlur ? "0.92" : "1";
        s.lastBlur = wantBlur;
      }
    }

    if (s.phase !== "idle") {
      s.raf = requestAnimationFrame(loop);
    } else {
      s.raf = 0;
    }
  };

  useImperativeHandle(ref, () => ({
    spinTo: (target: number, stopAfterMs: number) =>
      new Promise<void>((resolve) => {
        const s = st.current;
        s.pendingTarget = target;
        s.stopAt = performance.now() + stopAfterMs;
        s.vmax = CELLS_PER_SEC * s.cell;
        s.v = 0;
        s.t0 = performance.now();
        s.last = s.t0;
        s.resolve = resolve;
        s.phase = "accel";
        if (!s.raf) s.raf = requestAnimationFrame(loop);
      }),
    setCenter: (index: number) => {
      const s = st.current;
      s.center = index;
      s.p = (STRIP.length + index - 1) * s.cell;
      setCenterState(index);
      if (stripRef.current) stripRef.current.style.transform = `translate3d(0,${-s.p}px,0)`;
    },
  }));

  useEffect(() => () => cancelAnimationFrame(st.current.raf), []);

  return (
    <div
      ref={windowRef}
      role="img"
      aria-label={`Барабан ${index + 1}: ${symbolAt(center)}`}
      className="reel-window relative min-w-0 flex-1 overflow-hidden rounded-[14px] bg-gradient-to-b from-white via-slate-100 to-slate-200"
      style={{
        height: "clamp(150px, 30vh, 250px)",
        boxShadow: "inset 0 10px 24px rgba(2,6,23,0.35), inset 0 -10px 24px rgba(2,6,23,0.3)",
      }}
    >
      <div ref={stripRef} className="will-change-transform" style={{ transform: "translate3d(0,0,0)" }}>
        {CELLS.map((id, i) => (
          <div key={i} className="flex items-center justify-center" style={{ height: `${cell}px` }}>
            <div className="h-[74%] w-[74%]">
              <SymbolIcon id={id} />
            </div>
          </div>
        ))}
      </div>

      {/* подсветка выигрышной ячейки (центральная строка) */}
      {highlight && <div className="pointer-events-none absolute inset-x-1 top-1/3 h-1/3 cell-win rounded-xl" />}

      {/* блик/затемнение сверху и снизу — имитация барабана */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-slate-900/35 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-slate-900/35 to-transparent" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-40" />
      {dim && <div className="pointer-events-none absolute inset-0 bg-slate-900/20" />}
    </div>
  );
});
