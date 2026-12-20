import type { SymbolId } from "@/lib/slots";

interface Props {
  id: SymbolId;
  className?: string;
}

/** Крупные «объёмные» иконки символов — чистый SVG, без внешних картинок */
export function SymbolIcon({ id, className = "h-full w-full" }: Props) {
  switch (id) {
    case "cherry":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden>
          <defs>
            <radialGradient id="chR" cx="35%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#ff8a9c" />
              <stop offset="55%" stopColor="#e11d48" />
              <stop offset="100%" stopColor="#7f1d3a" />
            </radialGradient>
          </defs>
          <path d="M38 34 C46 20 62 14 78 16" stroke="#3f8f3a" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M62 34 C52 22 40 20 30 26" stroke="#4ca04a" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M76 15 C86 6 96 12 94 24 C88 34 76 30 76 15 Z" fill="#54b04b" />
          <path d="M80 18 C87 13 92 17 90 24 C85 30 79 27 80 18 Z" fill="#7ed957" opacity="0.9" />
          <circle cx="30" cy="62" r="21" fill="url(#chR)" />
          <circle cx="66" cy="70" r="18" fill="url(#chR)" />
          <ellipse cx="23" cy="55" rx="7" ry="5" fill="#fff" opacity="0.55" transform="rotate(-25 23 55)" />
          <ellipse cx="60" cy="64" rx="5" ry="4" fill="#fff" opacity="0.45" transform="rotate(-25 60 64)" />
        </svg>
      );
    case "lemon":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden>
          <defs>
            <radialGradient id="lm" cx="35%" cy="28%" r="80%">
              <stop offset="0%" stopColor="#fff9b0" />
              <stop offset="55%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#a16207" />
            </radialGradient>
          </defs>
          <path d="M12 62 C4 58 6 50 14 50" stroke="#a16207" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M88 62 C96 58 94 50 86 50" stroke="#a16207" strokeWidth="5" fill="none" strokeLinecap="round" />
          <ellipse cx="50" cy="58" rx="38" ry="24" fill="url(#lm)" />
          <path d="M50 34 C36 34 24 44 24 58" stroke="#fff" strokeWidth="4" opacity="0.55" fill="none" strokeLinecap="round" />
          <ellipse cx="38" cy="49" rx="10" ry="6" fill="#fff" opacity="0.5" transform="rotate(-20 38 49)" />
        </svg>
      );
    case "grape":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden>
          <defs>
            <radialGradient id="gr" cx="35%" cy="28%" r="75%">
              <stop offset="0%" stopColor="#d8b4fe" />
              <stop offset="55%" stopColor="#9333ea" />
              <stop offset="100%" stopColor="#4c1d95" />
            </radialGradient>
          </defs>
          <path d="M50 26 C54 16 62 12 72 14" stroke="#7c4a12" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M70 12 C84 4 96 14 92 28 C82 36 68 30 70 12 Z" fill="#54b04b" />
          <circle cx="34" cy="44" r="13" fill="url(#gr)" />
          <circle cx="62" cy="44" r="13" fill="url(#gr)" />
          <circle cx="48" cy="52" r="13" fill="url(#gr)" />
          <circle cx="30" cy="68" r="12" fill="url(#gr)" />
          <circle cx="60" cy="68" r="12" fill="url(#gr)" />
          <circle cx="45" cy="80" r="12" fill="url(#gr)" />
          <ellipse cx="30" cy="39" rx="5" ry="4" fill="#fff" opacity="0.55" />
          <ellipse cx="44" cy="47" rx="5" ry="4" fill="#fff" opacity="0.4" />
        </svg>
      );
    case "bell":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden>
          <defs>
            <linearGradient id="bl" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff3b0" />
              <stop offset="45%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <rect x="43" y="8" width="14" height="10" rx="5" fill="#a16207" />
          <path d="M50 14 C30 14 24 32 24 50 C24 62 18 68 14 74 L86 74 C82 68 76 62 76 50 C76 32 70 14 50 14 Z" fill="url(#bl)" />
          <path d="M50 14 C40 16 34 30 34 50" stroke="#fff" strokeWidth="4" opacity="0.55" fill="none" strokeLinecap="round" />
          <rect x="8" y="74" width="84" height="10" rx="5" fill="url(#bl)" />
          <circle cx="50" cy="88" r="8" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
        </svg>
      );
    case "bar":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden>
          <defs>
            <linearGradient id="br" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffd7de" />
              <stop offset="45%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#881337" />
            </linearGradient>
          </defs>
          <rect x="6" y="26" width="88" height="48" rx="12" fill="url(#br)" stroke="#fecdd3" strokeWidth="3" />
          <rect x="12" y="32" width="76" height="36" rx="8" fill="none" stroke="#fff" strokeWidth="2" opacity="0.5" />
          <text
            x="50"
            y="60"
            textAnchor="middle"
            fontSize="26"
            fontWeight="900"
            fill="#fff7ed"
            stroke="#7f1d1d"
            strokeWidth="1"
            fontFamily="Georgia, serif"
            letterSpacing="2"
          >
            BAR
          </text>
        </svg>
      );
    case "seven":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden>
          <defs>
            <linearGradient id="sv" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff6b6b" />
              <stop offset="50%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#7f1d1d" />
            </linearGradient>
          </defs>
          <text
            x="50"
            y="80"
            textAnchor="middle"
            fontSize="86"
            fontWeight="900"
            fill="url(#sv)"
            stroke="#fde68a"
            strokeWidth="3"
            fontFamily="Georgia, 'Times New Roman', serif"
          >
            7
          </text>
        </svg>
      );
    case "diamond":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden>
          <defs>
            <linearGradient id="dm" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="40%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
          </defs>
          <path d="M30 20 L70 20 L90 44 L50 88 L10 44 Z" fill="url(#dm)" stroke="#e0f2fe" strokeWidth="2.5" />
          <path d="M30 20 L50 44 L10 44 Z M70 20 L90 44 L50 44 Z M10 44 L50 44 L50 88 Z M90 44 L50 44 L50 88 Z" fill="#0ea5e9" opacity="0.35" />
          <path d="M30 20 L50 44 L70 20 Z" fill="#f0f9ff" opacity="0.65" />
          <path d="M22 34 L44 30" stroke="#fff" strokeWidth="3" opacity="0.8" strokeLinecap="round" />
        </svg>
      );
  }
}
