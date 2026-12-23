import type { ReactNode } from "react";
import { cn } from "@/utils/cn";
import { THEMES } from "@/game/data";
import { getTrackData } from "@/game/trackMath";

export type IconName =
  | "play"
  | "flag"
  | "trophy"
  | "car"
  | "gauge"
  | "settings"
  | "sound"
  | "mute"
  | "back"
  | "lock"
  | "check"
  | "star"
  | "bolt"
  | "pause"
  | "restart"
  | "home"
  | "arrow"
  | "keyboard"
  | "touch"
  | "close"
  | "camera"
  | "garage"
  | "clock"
  | "shield";

const ICONS: Record<IconName, ReactNode> = {
  play: <path d="M7 4.5v15l13-7.5z" fill="currentColor" stroke="none" />,
  flag: (
    <>
      <path d="M5 21V4" />
      <path d="M5 4h11l-2 4 2 4H5" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
      <path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3" />
      <path d="M12 13v4M8 21h8M10 21v-2h4v2" />
    </>
  ),
  car: (
    <>
      <path d="M3 15l1.6-5A3 3 0 0 1 7.5 8h9a3 3 0 0 1 2.9 2L21 15" />
      <path d="M3 15h18v3h-3M3 18v-3M6 18h2M16 18h2" />
      <circle cx="7" cy="18" r="1.6" />
      <circle cx="17" cy="18" r="1.6" />
    </>
  ),
  gauge: (
    <>
      <path d="M4 17a8 8 0 1 1 16 0" />
      <path d="M12 17l4-5" />
      <circle cx="12" cy="17" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a1.7 1.7 0 0 0-1.6-1H1a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 3 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 7 4.6 1.7 1.7 0 0 0 8 3V3a2 2 0 1 1 4 0v.1A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 19.4 9v.1a1.7 1.7 0 0 0 1.6 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </>
  ),
  sound: (
    <>
      <path d="M11 5 6 9H3v6h3l5 4z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a9 9 0 0 1 0 12" />
    </>
  ),
  mute: (
    <>
      <path d="M11 5 6 9H3v6h3l5 4z" />
      <path d="M16 9l5 6M21 9l-5 6" />
    </>
  ),
  back: <path d="M15 5l-7 7 7 7" />,
  lock: (
    <>
      <rect x="4" y="10" width="16" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
  check: <path d="M4 12.5l5 5L20 6" />,
  star: <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z" />,
  bolt: <path d="M13 2 4 14h6l-1 8 9-12h-6z" />,
  pause: (
    <>
      <rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none" />
      <rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none" />
    </>
  ),
  restart: (
    <>
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
    </>
  ),
  home: (
    <>
      <path d="M4 11l8-7 8 7" />
      <path d="M6 10v10h12V10" />
    </>
  ),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  keyboard: (
    <>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
    </>
  ),
  touch: (
    <>
      <path d="M9 11V5a2 2 0 1 1 4 0v6" />
      <path d="M13 11V9a2 2 0 1 1 4 0v2M17 11a2 2 0 1 1 4 0v5a6 6 0 0 1-6 6h-2a6 6 0 0 1-5-3l-3-5a2 2 0 0 1 3-2l2 2" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  camera: (
    <>
      <path d="M3 8h3l2-2h8l2 2h3v11H3z" />
      <circle cx="12" cy="13" r="3.4" />
    </>
  ),
  garage: (
    <>
      <path d="M3 20V9l9-5 9 5v11" />
      <path d="M7 20v-6h10v6M7 14h10" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
};

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {ICONS[name]}
    </svg>
  );
}

type BtnVariant = "primary" | "ghost" | "dark" | "danger" | "gold";

export function Btn({
  children,
  onClick,
  variant = "ghost",
  size = "md",
  className,
  disabled,
  icon,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: BtnVariant;
  size?: "sm" | "md" | "lg";
  className?: string;
  disabled?: boolean;
  icon?: IconName;
}) {
  const variants: Record<BtnVariant, string> = {
    primary:
      "bg-gradient-to-r from-accent via-[#57d5f5] to-[#2f9fd0] text-[#04121a] shadow-[0_10px_40px_-12px_rgba(92,225,255,0.75)] hover:brightness-110",
    ghost: "border border-white/15 text-white/90 hover:border-accent/70 hover:text-accent bg-white/[0.02]",
    dark: "bg-white/[0.06] border border-white/10 text-white/85 hover:bg-white/[0.11] hover:text-white",
    danger: "border border-danger/50 text-danger hover:bg-danger/10",
    gold: "bg-gradient-to-r from-gold to-[#d79b1d] text-[#1a1202] shadow-[0_10px_40px_-14px_rgba(245,197,66,0.7)] hover:brightness-110",
  };
  const sizes = {
    sm: "px-3 py-1.5 text-[11px] gap-1.5",
    md: "px-5 py-2.5 text-xs gap-2",
    lg: "px-7 py-3.5 text-sm gap-2.5",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "group relative inline-flex select-none items-center justify-center overflow-hidden rounded-[3px] font-display font-semibold uppercase tracking-[0.18em] transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40",
        variants[variant],
        sizes[size],
        className
      )}
    >
      {variant === "primary" && (
        <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/45 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
      )}
      {icon && <Icon name={icon} className="h-4 w-4" />}
      <span className="relative">{children}</span>
    </button>
  );
}

export function StatBar({
  label,
  value,
  display,
  accent = "#5ce1ff",
}: {
  label: string;
  value: number;
  display?: string;
  accent?: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <span className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-white/45">{label}</span>
        <span className="font-display text-xs font-semibold text-white/85 hud-num">{display ?? `${Math.round(value * 100)}`}</span>
      </div>
      <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${Math.max(2, Math.min(100, value * 100))}%`, background: `linear-gradient(90deg, ${accent}55, ${accent})`, boxShadow: `0 0 12px ${accent}66` }}
        />
      </div>
    </div>
  );
}

export function TrackThumb({ trackId, className, showLabel = true }: { trackId: string; className?: string; showLabel?: boolean }) {
  const data = getTrackData(trackId);
  const theme = THEMES[data.spec.theme];
  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{ background: `radial-gradient(120% 130% at 25% 15%, ${theme.skyHorizon}66 0%, ${theme.skyTop} 45%, #04060a 100%)` }}
    >
      <div className="absolute inset-0 opacity-40" style={{ background: `linear-gradient(180deg, transparent 40%, ${theme.fog}88 100%)` }} />
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full p-1">
        <path d={data.svg} fill="none" stroke="rgba(0,0,0,0.55)" strokeWidth={8} strokeLinejoin="round" />
        <path d={data.svg} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={4} strokeLinejoin="round" />
        <path d={data.svg} fill="none" stroke={theme.accent} strokeWidth={1.6} strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 3px ${theme.accent})` }} />
      </svg>
      {showLabel && (
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/85 to-transparent p-2.5">
          <div>
            <div className="font-display text-sm font-bold uppercase leading-none tracking-wider text-white">{data.spec.name}</div>
            <div className="mt-0.5 text-[9px] uppercase tracking-[0.16em] text-white/45">{data.spec.location}</div>
          </div>
          <div className="flex gap-0.5">
            {Array.from({ length: data.spec.difficulty }).map((_, i) => (
              <span key={i} className="h-1.5 w-1.5 rounded-full" style={{ background: theme.accent }} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function Chip({ children, tone = "accent", className }: { children: ReactNode; tone?: "accent" | "gold" | "danger" | "muted"; className?: string }) {
  const tones = {
    accent: "border-accent/30 bg-accent/10 text-accent",
    gold: "border-gold/30 bg-gold/10 text-gold",
    danger: "border-danger/30 bg-danger/10 text-danger",
    muted: "border-white/15 bg-white/5 text-white/60",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-[2px] border px-2 py-[3px] font-display text-[9px] font-semibold uppercase tracking-[0.18em]", tones[tone], className)}>
      {children}
    </span>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
      <div className="flex items-center gap-3">
        {onBack && (
          <button
            onClick={onBack}
            className="flex h-9 w-9 items-center justify-center rounded-[3px] border border-white/15 text-white/70 transition-colors hover:border-accent/60 hover:text-accent"
            aria-label="Back"
          >
            <Icon name="back" className="h-4 w-4" />
          </button>
        )}
        <div>
          <h2 className="font-display text-2xl font-bold uppercase leading-none tracking-[0.12em] text-white md:text-3xl">{title}</h2>
          {subtitle && <p className="mt-1 text-[10px] uppercase tracking-[0.28em] text-accent/70">{subtitle}</p>}
        </div>
      </div>
      {right && <div className="flex items-center gap-2">{right}</div>}
    </div>
  );
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="relative flex h-9 w-9 items-center justify-center">
        <svg viewBox="0 0 40 40" className="absolute inset-0 h-full w-full">
          <path d="M20 2 36 11v18L20 38 4 29V11z" fill="none" stroke="rgba(92,225,255,0.55)" strokeWidth="1.4" />
          <path d="M20 8 31 14v12L20 32 9 26V14z" fill="rgba(92,225,255,0.07)" stroke="rgba(92,225,255,0.25)" strokeWidth="0.8" />
        </svg>
        <span className="font-display text-lg font-bold italic leading-none text-accent text-glow">A</span>
      </div>
      <div className="leading-none">
        <div className="font-display text-base font-bold uppercase tracking-[0.24em] text-white">Apex</div>
        <div className="mt-1 font-display text-[9px] font-medium uppercase tracking-[0.42em] text-accent/80">Velocity</div>
      </div>
    </div>
  );
}
