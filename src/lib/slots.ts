export type SymbolId = "cherry" | "lemon" | "grape" | "bell" | "bar" | "seven" | "diamond";

export interface SymbolDef {
  id: SymbolId;
  label: string;
  weight: number;
  pay3: number;
  /** tailwind-ish colors used for UI accents */
  from: string;
  to: string;
  ring: string;
}

export const SYMBOLS: SymbolDef[] = [
  { id: "cherry", label: "Черешня", weight: 5, pay3: 6, from: "#fb7185", to: "#be123c", ring: "#f43f5e" },
  { id: "lemon", label: "Лимон", weight: 4, pay3: 12, from: "#fde047", to: "#ca8a04", ring: "#facc15" },
  { id: "grape", label: "Виноград", weight: 3, pay3: 22, from: "#c084fc", to: "#6d28d9", ring: "#a855f7" },
  { id: "bell", label: "Колокол", weight: 2, pay3: 34, from: "#fcd34d", to: "#b45309", ring: "#f59e0b" },
  { id: "bar", label: "BAR", weight: 1, pay3: 70, from: "#fda4af", to: "#9f1239", ring: "#fb7185" },
  { id: "seven", label: "Семёрка", weight: 1, pay3: 300, from: "#fca5a5", to: "#dc2626", ring: "#ef4444" },
  { id: "diamond", label: "Алмаз", weight: 1, pay3: 1000, from: "#7dd3fc", to: "#1d4ed8", ring: "#38bdf8" },
];

export const SYMBOL_MAP: Record<SymbolId, SymbolDef> = SYMBOLS.reduce((acc, s) => {
  acc[s.id] = s;
  return acc;
}, {} as Record<SymbolId, SymbolDef>);

/** Длина барабана = сумма весов (17 позиций) */
export const STRIP_LENGTH = SYMBOLS.reduce((n, s) => n + s.weight, 0);

/** Полоса барабана — фиксированная (детерминированная) раскладка символов */
export const STRIP: SymbolId[] = (() => {
  const raw: SymbolId[] = [];
  SYMBOLS.forEach((s) => {
    for (let i = 0; i < s.weight; i++) raw.push(s.id);
  });
  // детерминированный «перемешиватель»
  let seed = 20260214;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = raw.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [raw[i], raw[j]] = [raw[j], raw[i]];
  }
  // убираем длинные повторы подряд
  for (let i = 1; i < raw.length; i++) {
    if (raw[i] === raw[i - 1] && raw[i] === raw[(i + 1) % raw.length]) {
      const swapWith = (i + 5) % raw.length;
      [raw[i], raw[swapWith]] = [raw[swapWith], raw[i]];
    }
  }
  return raw;
})();

export const BETS = [5, 10, 25, 50, 100, 250, 500];
export const START_BALANCE = 1000;
export const REFILL_AMOUNT = 500;
export const CHERRY_PAIR_PAY = 1; // x ставке за две черешни на линии

export const PAYTABLE: { symbol: SymbolId; count: 2 | 3; pay: number }[] = [
  ...SYMBOLS.map((s) => ({ symbol: s.id, count: 3 as const, pay: s.pay3 })),
  { symbol: "cherry", count: 2, pay: CHERRY_PAIR_PAY },
];

export type WinTier = "none" | "small" | "big" | "mega" | "jackpot";

export interface SpinResult {
  symbols: SymbolId[];
  win: number;
  multiplier: number;
  tier: WinTier;
  kind: "none" | "pair" | "triple";
  winSymbol: SymbolId | null;
}

export function tierOf(multiplier: number): WinTier {
  if (multiplier <= 0) return "none";
  if (multiplier >= 200) return "jackpot";
  if (multiplier >= 50) return "mega";
  if (multiplier >= 15) return "big";
  return "small";
}

export const TIER_LABEL: Record<WinTier, string> = {
  none: "",
  small: "ВЫИГРЫШ",
  big: "БОЛЬШОЙ ВЫИГРЫШ",
  mega: "МЕГА ВЫИГРЫШ",
  jackpot: "ДЖЕКПОТ!",
};

export function randomIndex(): number {
  return Math.floor(Math.random() * STRIP_LENGTH);
}

export function symbolAt(index: number): SymbolId {
  return STRIP[((index % STRIP_LENGTH) + STRIP_LENGTH) % STRIP_LENGTH];
}

export function evaluate(indices: number[], bet: number): SpinResult {
  const symbols = indices.map(symbolAt);
  const [a, b, c] = symbols;

  if (a === b && b === c) {
    const pay = SYMBOL_MAP[a].pay3;
    return {
      symbols,
      win: pay * bet,
      multiplier: pay,
      tier: tierOf(pay),
      kind: "triple",
      winSymbol: a,
    };
  }

  const cherries = symbols.filter((s) => s === "cherry").length;
  if (cherries === 2) {
    return {
      symbols,
      win: CHERRY_PAIR_PAY * bet,
      multiplier: CHERRY_PAIR_PAY,
      tier: tierOf(CHERRY_PAIR_PAY),
      kind: "pair",
      winSymbol: "cherry",
    };
  }

  return { symbols, win: 0, multiplier: 0, tier: "none", kind: "none", winSymbol: null };
}

export interface HistoryEntry {
  id: string;
  ts: number;
  bet: number;
  win: number;
  multiplier: number;
  tier: WinTier;
  symbols: SymbolId[];
  balanceAfter: number;
}

export interface Stats {
  spins: number;
  wins: number;
  wagered: number;
  won: number;
  biggest: number;
  bestMultiplier: number;
  refills: number;
  longestDry: number;
}

export const EMPTY_STATS: Stats = {
  spins: 0,
  wins: 0,
  wagered: 0,
  won: 0,
  biggest: 0,
  bestMultiplier: 0,
  refills: 0,
  longestDry: 0,
};

export function formatChips(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

export function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
