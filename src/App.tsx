import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Coins, Gem, Play, RotateCw, Square, Volume2, VolumeX } from "lucide-react";
import marquee from "@/assets/marquee.jpg";
import { Reel, type ReelHandle } from "@/components/Reel";
import { SymbolIcon } from "@/components/SymbolIcon";
import { HistoryPanel } from "@/components/HistoryPanel";
import { Paytable } from "@/components/Paytable";
import { WinOverlay } from "@/components/WinOverlay";
import { sfx } from "@/lib/audio";
import {
  BETS,
  EMPTY_STATS,
  REFILL_AMOUNT,
  START_BALANCE,
  evaluate,
  formatChips,
  randomIndex,
  type HistoryEntry,
  type Stats,
  type WinTier,
} from "@/lib/slots";

const LS = {
  balance: "slots777.balance",
  bet: "slots777.bet",
  history: "slots777.history",
  stats: "slots777.stats",
  muted: "slots777.muted",
};

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

const LOSE_LINES = [
  "Мимо! Барабаны шутят…",
  "Ещё разок — удача рядом",
  "Не сошлось, крутим дальше",
  "Пусто. Но следующая может быть твоей!",
];

interface Overlay {
  tier: WinTier;
  amount: number;
  bet: number;
}

/** Декор фона: парящие монеты и искры — как на афише */
const FLOAT_COINS = [
  { left: 4, top: 14, size: 34, delay: 0, dur: 7 },
  { left: 12, top: 68, size: 22, delay: 1.2, dur: 8 },
  { left: 22, top: 32, size: 16, delay: 2.4, dur: 6 },
  { left: 88, top: 10, size: 38, delay: 0.6, dur: 8.5 },
  { left: 94, top: 55, size: 26, delay: 1.8, dur: 7 },
  { left: 80, top: 82, size: 18, delay: 3, dur: 6.5 },
  { left: 6, top: 88, size: 28, delay: 2, dur: 7.5 },
  { left: 70, top: 4, size: 20, delay: 3.6, dur: 6 },
  { left: 96, top: 30, size: 16, delay: 4.4, dur: 8 },
];

const SPARKLES = [
  { left: 15, top: 8, delay: 0 },
  { left: 35, top: 18, delay: 0.7 },
  { left: 52, top: 6, delay: 1.4 },
  { left: 68, top: 15, delay: 2.1 },
  { left: 85, top: 25, delay: 0.4 },
  { left: 9, top: 44, delay: 1.1 },
  { left: 93, top: 70, delay: 1.8 },
  { left: 27, top: 78, delay: 2.5 },
  { left: 60, top: 90, delay: 0.9 },
  { left: 45, top: 40, delay: 2.8 },
  { left: 76, top: 46, delay: 1.6 },
  { left: 18, top: 58, delay: 3.3 },
];

export default function App() {
  const [balance, setBalance] = useState(() => load(LS.balance, START_BALANCE));
  const [betIdx, setBetIdx] = useState(() => load(LS.bet, 1));
  const [history, setHistory] = useState<HistoryEntry[]>(() => load<HistoryEntry[]>(LS.history, []));
  const [stats, setStats] = useState<Stats>(() => ({ ...EMPTY_STATS, ...load(LS.stats, EMPTY_STATS) }));
  const [muted, setMuted] = useState(() => load(LS.muted, false));

  const [spinning, setSpinning] = useState(false);
  const [auto, setAuto] = useState(false);
  const [showPaytable, setShowPaytable] = useState(false);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [message, setMessage] = useState<{ text: string; win: boolean; id: number } | null>({
    text: "ВЛКН желает удачи — собери 3 алмаза и забирай джекпот ×1000!",
    win: false,
    id: 1,
  });
  const [lastWin, setLastWin] = useState(0);
  const [highlight, setHighlight] = useState(false);
  const [flash, setFlash] = useState<{ text: string; up: boolean; id: number } | null>(null);

  const reelRefs = useRef<(ReelHandle | null)[]>([null, null, null]);
  const spinningRef = useRef(false);
  const dryRef = useRef(0);
  const [initial] = useState(() => [randomIndex(), randomIndex(), randomIndex()]);

  const bet = BETS[Math.min(betIdx, BETS.length - 1)];
  const canSpin = !spinning && balance >= bet && !overlay;

  /* ---------------- persist ---------------- */
  useEffect(() => save(LS.balance, balance), [balance]);
  useEffect(() => save(LS.bet, betIdx), [betIdx]);
  useEffect(() => save(LS.history, history.slice(0, 60)), [history]);
  useEffect(() => save(LS.stats, stats), [stats]);
  useEffect(() => save(LS.muted, muted), [muted]);
  useEffect(() => sfx.setMuted(muted), [muted]);

  const notify = useCallback((text: string, win: boolean) => {
    setMessage({ text, win, id: Date.now() + Math.random() });
  }, []);

  const flashBalance = useCallback((delta: number) => {
    setFlash({ text: `${delta >= 0 ? "+" : ""}${formatChips(delta)}`, up: delta >= 0, id: Date.now() });
  }, []);

  /* ---------------- спин ---------------- */
  const spin = useCallback(async () => {
    if (spinningRef.current) return;
    if (balance < bet) {
      setAuto(false);
      notify("Недостаточно фишек — пополните счёт", false);
      sfx.broke();
      return;
    }

    spinningRef.current = true;
    setSpinning(true);
    setHighlight(false);
    setLastWin(0);
    setOverlay(null);

    sfx.unlock();
    sfx.lever();
    sfx.startSpin();

    setBalance((b) => b - bet);
    flashBalance(-bet);
    setStats((s) => ({ ...s, spins: s.spins + 1, wagered: s.wagered + bet }));

    const targets = [randomIndex(), randomIndex(), randomIndex()];
    const result = evaluate(targets, bet);

    const stopAfter = [600, 1100, 1600];
    try {
      await Promise.all(reelRefs.current.map((r, i) => r?.spinTo(targets[i], stopAfter[i])));
    } catch {
      /* ignore */
    }

    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ts: Date.now(),
      bet,
      win: result.win,
      multiplier: result.multiplier,
      tier: result.tier,
      symbols: result.symbols,
      balanceAfter: balance - bet + result.win,
    };

    if (result.win > 0) {
      dryRef.current = 0;
      setBalance((b) => b + result.win);
      flashBalance(result.win);
      setLastWin(result.win);
      setHighlight(true);
      sfx.win(result.multiplier);
      notify(
        `${result.kind === "triple" ? "ТРИ В ЛИНИЮ" : "Две черешни"} · +${formatChips(result.win)} фишек (×${result.multiplier})`,
        true,
      );
      setStats((s) => ({
        ...s,
        wins: s.wins + 1,
        won: s.won + result.win,
        biggest: Math.max(s.biggest, result.win),
        bestMultiplier: Math.max(s.bestMultiplier, result.multiplier),
      }));
      if (result.multiplier >= 15) {
        setOverlay({ tier: result.tier, amount: result.win, bet });
      }
    } else {
      dryRef.current += 1;
      sfx.noWin();
      notify(LOSE_LINES[Math.floor(Math.random() * LOSE_LINES.length)], false);
      setStats((s) => ({ ...s, longestDry: Math.max(s.longestDry, dryRef.current) }));
    }

    setHistory((h) => [entry, ...h].slice(0, 60));
    spinningRef.current = false;
    setSpinning(false);
  }, [balance, bet, flashBalance, notify]);

  const spinRef = useRef(spin);
  spinRef.current = spin;

  const handleSpin = () => {
    sfx.unlock();
    void spinRef.current();
  };

  /* ---------------- остановка барабана ---------------- */
  const onReelStopping = useCallback((index: number) => {
    sfx.reelStop(index);
    if (index === 2) sfx.stopSpin();
  }, []);

  /* ---------------- автоигра ---------------- */
  useEffect(() => {
    if (!auto || spinning || overlay) return;
    if (balance < bet) {
      setAuto(false);
      notify("Автоигра остановлена — нет фишек", false);
      return;
    }
    const t = setTimeout(() => void spinRef.current(), 650);
    return () => clearTimeout(t);
  }, [auto, spinning, overlay, balance, bet, notify]);

  /* ---------------- горячие клавиши ---------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat && e.code !== "Space") return;
      switch (e.code) {
        case "Space":
          e.preventDefault();
          if (overlay) setOverlay(null);
          else handleSpin();
          break;
        case "ArrowUp":
          e.preventDefault();
          setBetIdx((i) => Math.min(BETS.length - 1, i + 1));
          sfx.click();
          break;
        case "ArrowDown":
          e.preventDefault();
          setBetIdx((i) => Math.max(0, i - 1));
          sfx.click();
          break;
        case "KeyA":
          setAuto((a) => !a);
          sfx.click();
          break;
        case "KeyM":
          setMuted((m) => !m);
          break;
        case "KeyP":
          setShowPaytable((p) => !p);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [overlay]);

  const refill = () => {
    if (spinning) return;
    sfx.unlock();
    sfx.refill();
    setBalance((b) => b + REFILL_AMOUNT);
    flashBalance(REFILL_AMOUNT);
    setStats((s) => ({ ...s, refills: s.refills + 1 }));
    notify(`+${REFILL_AMOUNT} фишек на счёт!`, true);
  };

  const clearHistory = () => {
    setHistory([]);
    setStats({ ...EMPTY_STATS, refills: stats.refills });
    dryRef.current = 0;
    notify("История и статистика очищены", false);
  };

  const bestWin = useMemo(() => stats.biggest, [stats.biggest]);
  const broke = balance < BETS[0];

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* фон: глубокий синий, лучи из центра, парящие монеты и искры */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-10%,#312e81,transparent_62%),radial-gradient(circle_at_50%_115%,#3b0d63,transparent_60%),linear-gradient(#191040,#120a2b)]" />
        <div className="sunburst" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_78%,rgba(236,72,153,0.16),transparent_48%),radial-gradient(circle_at_86%_72%,rgba(56,189,248,0.15),transparent_48%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:44px_44px]" />
        {FLOAT_COINS.map((c, i) => (
          <span
            key={`c${i}`}
            className="float-coin"
            style={{
              left: `${c.left}%`,
              top: `${c.top}%`,
              width: c.size,
              height: c.size,
              animationDelay: `${c.delay}s`,
              animationDuration: `${c.dur}s`,
            }}
          />
        ))}
        {SPARKLES.map((s, i) => (
          <span
            key={`s${i}`}
            className="sparkle"
            style={{ left: `${s.left}%`, top: `${s.top}%`, animationDelay: `${s.delay}s` }}
          />
        ))}
      </div>

      <div className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-6 sm:py-8">
        {/* header */}
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-300 via-blue-500 to-indigo-700 shadow-lg shadow-indigo-950/60 ring-1 ring-sky-300/50">
              <SymbolIcon id="diamond" className="h-8 w-8" />
            </span>
            <div>
              <p className="title-gold font-display text-3xl leading-none tracking-[0.06em] sm:text-4xl">
                ВЛКН
              </p>
              <p className="mt-0.5 text-[11px] font-bold tracking-[0.32em] text-sky-300/80 uppercase">
                Испытай удачу
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex items-center gap-2 rounded-2xl border border-amber-400/30 bg-black/40 px-4 py-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-amber-200 to-amber-600 text-amber-950 shadow-[inset_0_0_0_2px_rgba(255,255,255,.35)]">
                <Coins className="h-4 w-4" strokeWidth={2.5} />
              </span>
              <div>
                <p className="text-[10px] tracking-widest text-white/40 uppercase">баланс</p>
                <p className="tabular text-lg leading-tight font-black text-amber-200">
                  {formatChips(balance)}
                </p>
              </div>
              {flash && (
                <span
                  key={flash.id}
                  className={`float-up pointer-events-none absolute -top-2 right-3 rounded-lg px-2 py-0.5 text-xs font-black ${
                    flash.up ? "bg-emerald-400 text-emerald-950" : "bg-rose-400 text-rose-950"
                  }`}
                >
                  {flash.text}
                </span>
              )}
            </div>

            <button
              onClick={() => {
                setMuted((m) => !m);
                sfx.unlock();
              }}
              title="Звук (M)"
              aria-label={muted ? "Включить звук" : "Выключить звук"}
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-black/40 text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
            <button
              onClick={() => {
                sfx.unlock();
                setShowPaytable(true);
                sfx.click();
              }}
              title="Таблица выплат (P)"
              className="flex items-center gap-2 rounded-2xl border border-white/15 bg-black/40 px-4 py-2.5 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              <Gem className="h-4 w-4 text-sky-300" />
              Выплаты
            </button>
          </div>
        </header>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_370px]">
          {/* ---------- автомат ---------- */}
          <section className="cabinet relative rounded-[32px] p-3 sm:p-5">
            {/* рычаг */}
            <button
              onClick={handleSpin}
              disabled={!canSpin}
              aria-label="Рычаг"
              className="absolute top-1/2 -right-4 hidden h-28 w-10 -translate-y-1/2 xl:block"
            >
              <span
                className={`absolute top-0 left-1/2 h-20 w-2.5 -translate-x-1/2 rounded-full bg-gradient-to-b from-slate-200 to-slate-500 transition-transform duration-300 ${
                  spinning ? "translate-y-8" : ""
                }`}
              />
              <span
                className={`absolute left-1/2 h-8 w-8 -translate-x-1/2 rounded-full bg-gradient-to-br from-rose-400 to-red-700 shadow-lg transition-all duration-300 ${
                  spinning ? "top-16" : "top-0"
                }`}
                style={{ boxShadow: "0 6px 14px rgba(0,0,0,.5), inset 0 2px 4px rgba(255,255,255,.5)" }}
              />
            </button>

            {/* марquee */}
            <div className="relative h-44 overflow-hidden rounded-2xl border border-amber-300/50 text-center sm:h-56">
              <img
                src={marquee}
                alt="Алмаз на горе золотых монет"
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/60 via-indigo-950/15 to-slate-950/85" />
              <div className="relative flex h-full flex-col items-center justify-end pb-3 sm:pb-4">
                <h1 className="title-gold neon-flicker font-display text-6xl leading-[0.95] tracking-[0.04em] sm:text-8xl">
                  ВЛКН
                </h1>
                <p className="title-neon mt-1 font-display text-lg tracking-[0.22em] uppercase sm:text-2xl">
                  Испытай удачу
                </p>
                <p className="mt-1.5 text-[10px] font-semibold tracking-[0.3em] text-amber-100/85 uppercase sm:text-xs">
                  3 барабана · 1 линия · джекпот ×1000
                </p>
              </div>
            </div>

            {/* лампочки */}
            <div className="mt-3 flex justify-between px-1">
              {Array.from({ length: 16 }).map((_, i) => (
                <span
                  key={i}
                  className={`bulb h-2.5 w-2.5 rounded-full ${spinning || highlight ? "bulb-on" : "opacity-70"}`}
                  style={{ animationDelay: `${(i % 4) * 0.16}s` }}
                />
              ))}
            </div>

            {/* барабаны */}
            <div className={`gold-frame mt-3 rounded-[26px] p-2.5 ${highlight ? "win-glow" : ""}`}>
              <div className="relative flex gap-1.5 rounded-[20px] bg-slate-900/70 p-2 sm:gap-2.5">
                {initial.map((idx, i) => (
                  <Reel
                    key={i}
                    ref={(el) => {
                      reelRefs.current[i] = el;
                    }}
                    index={i}
                    initialIndex={idx}
                    highlight={highlight}
                    dim={false}
                    onStopping={onReelStopping}
                  />
                ))}

                {/* линия выплат */}
                <span className="pointer-events-none absolute top-1/2 -left-1.5 -translate-y-1/2 border-y-8 border-l-[14px] border-y-transparent border-l-amber-400 drop-shadow" />
                <span className="pointer-events-none absolute top-1/2 -right-1.5 -translate-y-1/2 border-y-8 border-r-[14px] border-y-transparent border-r-amber-400 drop-shadow" />
                <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-amber-300/40" />
              </div>
            </div>

            {/* строка результата */}
            <div className="mt-2 flex h-9 items-center justify-center">
              {message && (
                <p
                  key={message.id}
                  className={`fade-in rounded-full px-4 py-1 text-sm font-bold ${
                    message.win
                      ? "bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/40"
                      : "bg-white/5 text-white/55 ring-1 ring-white/10"
                  }`}
                >
                  {message.text}
                </p>
              )}
            </div>

            {/* панели счёта */}
            <div className="mt-1 grid grid-cols-3 gap-2 sm:gap-3">
              <div className="rounded-2xl border border-white/10 bg-black/40 px-3 py-2 text-center">
                <p className="text-[10px] tracking-widest text-white/40 uppercase">ставка</p>
                <p className="tabular text-xl font-black text-white">{formatChips(bet)}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/40 px-3 py-2 text-center">
                <p className="text-[10px] tracking-widest text-white/40 uppercase">выигрыш</p>
                <p
                  className={`tabular text-xl font-black transition ${
                    lastWin > 0 ? "text-emerald-300" : "text-white/30"
                  }`}
                >
                  {formatChips(lastWin)}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/40 px-3 py-2 text-center">
                <p className="text-[10px] tracking-widest text-white/40 uppercase">рекорд</p>
                <p className="tabular text-xl font-black text-amber-300">{formatChips(bestWin)}</p>
              </div>
            </div>

            {/* управление */}
            <div className="mt-3 rounded-2xl border border-white/10 bg-black/35 p-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 rounded-2xl bg-black/50 p-1.5">
                  <button
                    onClick={() => {
                      setBetIdx((i) => Math.max(0, i - 1));
                      sfx.click();
                    }}
                    disabled={spinning || betIdx === 0}
                    className="h-10 w-10 rounded-xl bg-white/10 text-xl font-black text-white transition hover:bg-white/20 disabled:opacity-30"
                  >
                    −
                  </button>
                  <div className="min-w-[86px] text-center">
                    <p className="text-[9px] tracking-widest text-white/35 uppercase">bet</p>
                    <p className="tabular text-base font-black text-amber-200">{formatChips(bet)}</p>
                  </div>
                  <button
                    onClick={() => {
                      setBetIdx((i) => Math.min(BETS.length - 1, i + 1));
                      sfx.click();
                    }}
                    disabled={spinning || betIdx === BETS.length - 1}
                    className="h-10 w-10 rounded-xl bg-white/10 text-xl font-black text-white transition hover:bg-white/20 disabled:opacity-30"
                  >
                    +
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {BETS.map((b, i) => (
                    <button
                      key={b}
                      onClick={() => {
                        setBetIdx(i);
                        sfx.click();
                      }}
                      disabled={spinning}
                      className={`tabular rounded-xl px-3 py-2 text-xs font-black transition disabled:opacity-40 ${
                        b === bet
                          ? "bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950 shadow-lg shadow-amber-900/40"
                          : "bg-white/8 text-white/60 hover:bg-white/15 hover:text-white"
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>

                <div className="ml-auto flex items-center gap-2">
                  <button
                    onClick={() => {
                      setBetIdx(BETS.length - 1);
                      sfx.click();
                    }}
                    disabled={spinning}
                    className="rounded-2xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-black tracking-wide text-white/70 uppercase transition hover:bg-white/15 disabled:opacity-40"
                  >
                    max
                  </button>
                  <button
                    onClick={() => {
                      setAuto((a) => !a);
                      sfx.click();
                    }}
                    className={`flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-black tracking-wide uppercase transition ${
                      auto
                        ? "bg-gradient-to-b from-emerald-300 to-emerald-600 text-emerald-950 shadow-lg shadow-emerald-900/40"
                        : "border border-white/15 bg-white/5 text-white/70 hover:bg-white/15"
                    }`}
                  >
                    {auto ? (
                      <>
                        <Square className="h-3 w-3" fill="currentColor" />
                        стоп
                      </>
                    ) : (
                      "авто"
                    )}
                  </button>

                  <button
                    onClick={handleSpin}
                    disabled={!canSpin}
                    aria-label="Крутить барабаны"
                    className={`btn-gold shine relative flex h-20 w-20 flex-col items-center justify-center overflow-hidden rounded-full text-amber-950 transition sm:h-24 sm:w-24 ${
                      canSpin ? "spin-ready" : "opacity-60"
                    }`}
                  >
                    {spinning ? (
                      <>
                        <RotateCw className="h-8 w-8 animate-spin" strokeWidth={2.6} />
                        <span className="mt-0.5 text-[10px] font-black tracking-widest">ЖДИ…</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-8 w-8" fill="currentColor" strokeWidth={0} />
                        <span className="mt-0.5 text-xs font-black tracking-widest">SPIN</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {broke ? (
                <button
                  onClick={refill}
                  className="btn-gold shine relative mt-3 flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl py-3 text-base font-black tracking-wide text-amber-950 uppercase"
                >
                  <Coins className="h-5 w-5" strokeWidth={2.5} />
                  Фишки кончились — получить {REFILL_AMOUNT} ₣
                </button>
              ) : balance < bet ? (
                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-center text-[11px] text-rose-200">
                  <span>Недостаточно фишек для ставки {formatChips(bet)}</span>
                  <button
                    onClick={refill}
                    className="flex items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-400/15 px-2.5 py-1 font-bold text-amber-200 transition hover:bg-amber-400/25"
                  >
                    <Coins className="h-3.5 w-3.5" />+{REFILL_AMOUNT} ₣
                  </button>
                </div>
              ) : (
                <p className="mt-2.5 text-center text-[11px] text-white/35">
                  Пробел — крутить · ↑↓ — ставка · A — автоигра · M — звук · P — выплаты
                </p>
              )}
            </div>
          </section>

          {/* ---------- история ---------- */}
          <div className="min-h-[430px]">
            <HistoryPanel history={history} stats={stats} onClear={clearHistory} />
          </div>
        </div>

        <footer className="mt-6 text-center text-[11px] leading-relaxed text-white/30">
          <span className="font-display tracking-widest text-white/40">ВЛКН</span> · Игра ведётся на
          условные фишки без реальной стоимости. Возврат игроку ≈ 95%. 18+ · играйте ответственно.
        </footer>
      </div>

      {showPaytable && <Paytable bet={bet} onClose={() => setShowPaytable(false)} />}
      {overlay && (
        <WinOverlay
          tier={overlay.tier}
          amount={overlay.amount}
          bet={overlay.bet}
          onClose={() => setOverlay(null)}
        />
      )}
    </div>
  );
}
