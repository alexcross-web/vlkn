import { Zap } from "lucide-react";
import { SYMBOL_MAP, formatChips, type SymbolId } from "@/lib/slots";
import { SymbolIcon } from "./SymbolIcon";

interface Props {
  bet: number;
  onClose: () => void;
}

const ORDER: SymbolId[] = ["diamond", "seven", "bar", "bell", "grape", "lemon", "cherry"];

export function Paytable({ bet, onClose }: Props) {
  return (
    <div
      className="fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="pop-in nice-scroll max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-amber-400/30 bg-gradient-to-b from-slate-900 to-indigo-950 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="neon-text text-xl font-black tracking-wide text-amber-200 uppercase">
            Таблица выплат
          </h2>
          <button
            onClick={onClose}
            className="rounded-full border border-white/15 px-3 py-1 text-sm text-white/60 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>

        <p className="mb-3 text-xs text-white/45">
          Выигрыш = коэффициент × текущая ставка ({formatChips(bet)} фишек). Комбинации считаются по
          центральной линии.
        </p>

        <div className="space-y-2">
          {ORDER.map((id) => {
            const def = SYMBOL_MAP[id];
            return (
              <div
                key={id}
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3 py-2"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/90 p-1">
                  <SymbolIcon id={id} className="h-full w-full" />
                </span>
                <div className="flex-1">
                  <p className="text-sm font-bold text-white">{def.label}</p>
                  <p className="text-[11px] text-white/40">3 в линию · ×{def.pay3}</p>
                </div>
                <span className="tabular rounded-lg bg-amber-400/15 px-3 py-1.5 text-sm font-black text-amber-200">
                  {formatChips(def.pay3 * bet)}
                </span>
              </div>
            );
          })}

          <div className="flex items-center gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center gap-0.5 rounded-xl bg-white/90 p-1">
              <SymbolIcon id="cherry" className="h-full w-full" />
              <SymbolIcon id="cherry" className="h-full w-full" />
            </span>
            <div className="flex-1">
              <p className="text-sm font-bold text-white">Две черешни</p>
              <p className="text-[11px] text-white/40">в любом порядке · ×1</p>
            </div>
            <span className="tabular rounded-lg bg-emerald-400/20 px-3 py-1.5 text-sm font-black text-emerald-200">
              {formatChips(bet)}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-2xl border border-white/10 bg-black/30 p-3 text-xs leading-relaxed text-white/50">
          <Zap className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <p>
            ×15 и выше — <span className="text-sky-300">Большой выигрыш</span>, ×50 и выше —{" "}
            <span className="text-fuchsia-300">Мега выигрыш</span>, ×200 и выше —{" "}
            <span className="text-amber-300">ДЖЕКПОТ</span>. Фишки условные, игра ведётся только на
            виртуальный счёт.
          </p>
        </div>
      </div>
    </div>
  );
}
