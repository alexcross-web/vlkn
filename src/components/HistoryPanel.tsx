import { useMemo, useState } from "react";
import { Gem } from "lucide-react";
import {
  EMPTY_STATS,
  formatChips,
  formatTime,
  type HistoryEntry,
  type Stats,
  type SymbolId,
} from "@/lib/slots";
import { SymbolIcon } from "./SymbolIcon";

interface Props {
  history: HistoryEntry[];
  stats: Stats;
  onClear: () => void;
}

type Filter = "all" | "wins" | "big";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Все" },
  { id: "wins", label: "Выигрыши" },
  { id: "big", label: "Крупные" },
];

function MiniSymbol({ id }: { id: SymbolId }) {
  return (
    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-white/90 p-0.5 shadow-inner">
      <SymbolIcon id={id} className="h-full w-full" />
    </span>
  );
}

function StatCard({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
      <p className="text-[10px] tracking-wider text-white/45 uppercase">{label}</p>
      <p className={`tabular text-lg font-bold ${accent ?? "text-white"}`}>{value}</p>
    </div>
  );
}

export function HistoryPanel({ history, stats, onClear }: Props) {
  const [tab, setTab] = useState<"history" | "stats">("history");
  const [filter, setFilter] = useState<Filter>("all");

  const list = useMemo(() => {
    if (filter === "wins") return history.filter((h) => h.win > 0);
    if (filter === "big") return history.filter((h) => h.multiplier >= 15);
    return history;
  }, [history, filter]);

  const net = stats.won - stats.wagered;
  const winRate = stats.spins > 0 ? (stats.wins / stats.spins) * 100 : 0;
  const rtp = stats.wagered > 0 ? (stats.won / stats.wagered) * 100 : 0;
  const s: Stats = { ...EMPTY_STATS, ...stats };

  return (
    <section className="flex h-full min-h-0 flex-col rounded-3xl border border-white/10 bg-slate-900/60 p-4 backdrop-blur-md">
      <div className="mb-3 flex gap-1 rounded-full bg-black/40 p-1 text-sm font-bold">
        {(
          [
            { id: "history", label: "История" },
            { id: "stats", label: "Статистика" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 rounded-full px-3 py-1.5 transition ${
              tab === t.id
                ? "bg-gradient-to-r from-fuchsia-500 to-indigo-500 text-white shadow-lg shadow-fuchsia-900/40"
                : "text-white/55 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "history" ? (
        <>
          <div className="mb-2 flex items-center gap-1.5">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                  filter === f.id
                    ? "border-amber-400/70 bg-amber-400/15 text-amber-200"
                    : "border-white/10 text-white/50 hover:border-white/25 hover:text-white/80"
                }`}
              >
                {f.label}
              </button>
            ))}
            <span className="ml-auto text-xs text-white/35">{list.length} записей</span>
          </div>

          <div className="nice-scroll min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
            {list.length === 0 && (
              <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 text-center text-sm text-white/40">
                <Gem className="h-8 w-8 text-sky-400/60" />
                Пока пусто — крути барабаны!
              </div>
            )}

            {list.map((h) => {
              const isWin = h.win > 0;
              return (
                <div
                  key={h.id}
                  className={`fade-in flex items-center gap-3 rounded-2xl border px-3 py-2 ${
                    isWin
                      ? h.multiplier >= 15
                        ? "border-amber-400/50 bg-amber-400/10"
                        : "border-emerald-400/35 bg-emerald-400/10"
                      : "border-white/10 bg-white/[0.03]"
                  }`}
                >
                  <div className="flex gap-1">
                    {h.symbols.map((s, i) => (
                      <MiniSymbol key={i} id={s} />
                    ))}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {isWin ? (
                        <span className="text-emerald-300">+{formatChips(h.win)}</span>
                      ) : (
                        <span className="text-white/45">мимо</span>
                      )}
                      <span className="ml-2 text-xs font-normal text-white/40">
                        ставка {formatChips(h.bet)}
                      </span>
                    </p>
                    <p className="text-[11px] text-white/35">
                      {formatTime(h.ts)} · баланс {formatChips(h.balanceAfter)}
                    </p>
                  </div>

                  {isWin && (
                    <span
                      className={`tabular rounded-lg px-2 py-1 text-xs font-black ${
                        h.multiplier >= 15
                          ? "bg-amber-400 text-amber-950"
                          : "bg-emerald-400/90 text-emerald-950"
                      }`}
                    >
                      ×{h.multiplier}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="nice-scroll min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-2">
            <StatCard label="Спинов" value={formatChips(s.spins)} />
            <StatCard label="Побед" value={formatChips(s.wins)} />
            <StatCard
              label="Частота выигрышей"
              value={`${winRate.toFixed(1)}%`}
              accent="text-sky-300"
            />
            <StatCard label="Фактический RTP" value={`${rtp.toFixed(1)}%`} accent="text-fuchsia-300" />
            <StatCard label="Всего поставлено" value={formatChips(s.wagered)} />
            <StatCard label="Всего выиграно" value={formatChips(s.won)} accent="text-emerald-300" />
            <StatCard
              label="Итог"
              value={`${net >= 0 ? "+" : ""}${formatChips(net)}`}
              accent={net >= 0 ? "text-emerald-300" : "text-rose-300"}
            />
            <StatCard label="Лучший выигрыш" value={formatChips(s.biggest)} accent="text-amber-300" />
            <StatCard
              label="Лучший множитель"
              value={s.bestMultiplier > 0 ? `×${formatChips(s.bestMultiplier)}` : "—"}
              accent="text-amber-300"
            />
            <StatCard label="Серия без выигрыша" value={formatChips(s.longestDry)} />
            <StatCard label="Пополнений" value={formatChips(s.refills)} />
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-xs leading-relaxed text-white/55">
            Всё сохраняется в браузере: фишки, история и статистика останутся после перезагрузки страницы.
            Комбинации считаются по центральной линии выплат.
          </div>

          <button
            onClick={onClear}
            className="w-full rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/20"
          >
            Очистить историю и статистику
          </button>
        </div>
      )}
    </section>
  );
}
