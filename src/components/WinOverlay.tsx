import { useEffect, useMemo, useRef, useState } from "react";
import { TIER_LABEL, formatChips, type WinTier } from "@/lib/slots";

interface Props {
  tier: WinTier;
  amount: number;
  bet: number;
  onClose: () => void;
}

const TIER_STYLE: Record<Exclude<WinTier, "none">, { text: string; ring: string; glow: string }> = {
  small: { text: "from-amber-200 to-yellow-400", ring: "ring-amber-400/60", glow: "rgba(251,191,36,.45)" },
  big: { text: "from-sky-200 to-cyan-400", ring: "ring-cyan-400/60", glow: "rgba(34,211,238,.45)" },
  mega: { text: "from-fuchsia-200 to-pink-400", ring: "ring-fuchsia-400/70", glow: "rgba(232,121,249,.5)" },
  jackpot: { text: "from-yellow-100 via-amber-300 to-orange-400", ring: "ring-amber-300/80", glow: "rgba(251,191,36,.65)" },
};

export function WinOverlay({ tier, amount, bet, onClose }: Props) {
  const [shown, setShown] = useState(0);
  const rafRef = useRef(0);

  const style = TIER_STYLE[(tier === "none" ? "small" : tier) as Exclude<WinTier, "none">];
  const duration = tier === "jackpot" ? 1800 : tier === "mega" ? 1400 : 1000;

  useEffect(() => {
    const start = performance.now();
    const step = () => {
      const t = Math.min(1, (performance.now() - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(amount * eased);
      if (t < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [amount, duration]);

  const coins = useMemo(
    () =>
      Array.from({ length: tier === "jackpot" ? 40 : 26 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 2.2,
        dur: 1.8 + Math.random() * 1.8,
        size: 16 + Math.random() * 22,
        dx: (Math.random() - 0.5) * 160,
        key: i,
      })),
    [tier],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const multiplier = bet > 0 ? amount / bet : 0;

  return (
    <div
      className="fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {coins.map((c) => (
          <span
            key={c.key}
            className="coin"
            style={{
              left: `${c.left}%`,
              width: c.size,
              height: c.size,
              animationDelay: `${c.delay}s`,
              animationDuration: `${c.dur}s`,
              ["--dx" as string]: `${c.dx}px`,
            }}
          />
        ))}
      </div>

      <div
        className={`pop-in relative mx-4 w-full max-w-lg rounded-3xl border border-white/15 bg-gradient-to-b from-slate-900/95 to-indigo-950/95 p-8 text-center ring-2 ${style.ring}`}
        style={{ boxShadow: `0 0 60px ${style.glow}, inset 0 1px 0 rgba(255,255,255,.15)` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex justify-center gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="bulb bulb-on h-3 w-3 rounded-full" style={{ animationDelay: `${i * 0.12}s` }} />
          ))}
        </div>

        <p className="neon-text text-sm font-bold tracking-[0.35em] text-sky-200 uppercase">
          {TIER_LABEL[tier]}
        </p>

        <div
          className={`win-amount mt-3 bg-gradient-to-b bg-clip-text text-6xl font-black text-transparent tabular sm:text-7xl ${style.text}`}
        >
          {formatChips(shown)}
        </div>

        <p className="mt-2 text-lg font-semibold text-white/80">
          фишек · <span className="text-amber-300">×{multiplier.toFixed(0)}</span> к ставке ({formatChips(bet)})
        </p>

        <button
          onClick={onClose}
          className="btn-gold shine relative mt-7 overflow-hidden rounded-full px-10 py-3 text-lg font-black tracking-wide text-amber-950 uppercase transition"
        >
          Забрать
        </button>
        <p className="mt-3 text-xs text-white/40">клик или пробел — закрыть</p>
      </div>
    </div>
  );
}
