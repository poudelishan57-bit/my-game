import { cn } from "@/utils/cn";
import { formatTime, getTrack } from "@/game/data";
import type { Telemetry } from "@/game/engine";
import { getTrackData } from "@/game/trackMath";
import { Icon } from "./ui";

export interface Toast {
  id: number;
  text: string;
  sub?: string;
  tone: "accent" | "gold" | "danger" | "go";
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function polar(cx: number, cy: number, r: number, deg: number) {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
}

function arcPath(cx: number, cy: number, r: number, from: number, to: number) {
  const [x1, y1] = polar(cx, cy, r, from);
  const [x2, y2] = polar(cx, cy, r, to);
  const large = to - from > 180 ? 1 : 0;
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

function Speedo({ t, compact }: { t: Telemetry; compact?: boolean }) {
  const size = 236;
  const cx = size / 2;
  const cy = size / 2;
  const r = 92;
  const start = 225;
  const sweep = 270;
  const pct = clamp(t.speed / Math.max(t.topSpeed, 1), 0, 1);
  const needle = start + pct * sweep;
  const [nx, ny] = polar(cx, cy, r - 24, needle);
  const [tx, ty] = polar(cx, cy, 16, needle + 180);
  const ticks = Array.from({ length: 11 }, (_, i) => {
    const deg = start + (i / 10) * sweep;
    const major = i % 2 === 0;
    const [x1, y1] = polar(cx, cy, r - 6, deg);
    const [x2, y2] = polar(cx, cy, r - (major ? 18 : 13), deg);
    return { x1, y1, x2, y2, major, i };
  });
  const leds = 16;
  return (
    <div className={cn("relative", compact ? "h-[150px] w-[150px]" : "h-[236px] w-[236px]")}>
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="speedGrad" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#5ce1ff" />
            <stop offset="55%" stopColor="#8ef0d0" />
            <stop offset="82%" stopColor="#f5c542" />
            <stop offset="100%" stopColor="#ff3b52" />
          </linearGradient>
          <filter id="needleGlow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="3.2" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle cx={cx} cy={cy} r={r + 14} fill="rgba(6,10,16,0.72)" stroke="rgba(255,255,255,0.07)" />
        <path d={arcPath(cx, cy, r, start, start + sweep)} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth={9} strokeLinecap="round" />
        <path
          d={arcPath(cx, cy, r, start, start + sweep)}
          fill="none"
          stroke="url(#speedGrad)"
          strokeWidth={9}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${pct * 100} 100`}
          style={{ filter: "drop-shadow(0 0 6px rgba(92,225,255,0.45))", transition: "stroke-dasharray 90ms linear" }}
        />
        {ticks.map((tk) => (
          <line
            key={tk.i}
            x1={tk.x1}
            y1={tk.y1}
            x2={tk.x2}
            y2={tk.y2}
            stroke={tk.major ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.2)"}
            strokeWidth={tk.major ? 1.6 : 1}
          />
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const deg = start + f * sweep;
          const [lx, ly] = polar(cx, cy, r - 32, deg);
          return (
            <text
              key={f}
              x={lx}
              y={ly + 3}
              textAnchor="middle"
              className="fill-white/35"
              style={{ fontSize: 8, fontFamily: "Rajdhani, sans-serif", fontWeight: 600, letterSpacing: "0.08em" }}
            >
              {Math.round(f * t.topSpeed)}
            </text>
          );
        })}
        <line x1={tx} y1={ty} x2={nx} y2={ny} stroke="#ffffff" strokeWidth={2.6} strokeLinecap="round" filter="url(#needleGlow)" />
        <circle cx={cx} cy={cy} r={7} fill="#0a1018" stroke="#5ce1ff" strokeWidth={1.6} />
        <circle cx={cx} cy={cy} r={2.4} fill="#5ce1ff" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-1">
        <div className="font-display text-[42px] font-bold leading-none text-white hud-num" style={{ textShadow: "0 0 24px rgba(92,225,255,0.35)" }}>
          {Math.round(t.speed)}
        </div>
        <div className="mt-0.5 font-display text-[9px] font-semibold uppercase tracking-[0.34em] text-white/40">km/h</div>
        <div className="mt-2 flex items-end gap-[2px]">
          {Array.from({ length: leds }, (_, i) => {
            const lit = i / leds < t.rpm;
            const color = i / leds > 0.86 ? "#ff3b52" : i / leds > 0.66 ? "#f5c542" : "#5ce1ff";
            return (
              <span
                key={i}
                className="block w-[3px] rounded-[1px] transition-all duration-75"
                style={{
                  height: i > leds - 5 ? 9 : 6,
                  background: lit ? color : "rgba(255,255,255,0.12)",
                  boxShadow: lit ? `0 0 6px ${color}` : "none",
                }}
              />
            );
          })}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-[26px] flex flex-col items-center">
        <div className="font-display text-[9px] uppercase tracking-[0.28em] text-white/35">Gear</div>
        <div className="font-display text-xl font-bold leading-none text-accent">{t.gear}</div>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2">
        <span className="font-display text-[8px] font-semibold uppercase tracking-[0.2em] text-white/35">N₂O</span>
        <div className="h-[4px] w-[86px] overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full transition-all duration-100"
            style={{
              width: `${t.nitro * 100}%`,
              background: "linear-gradient(90deg,#5ce1ff,#b18cff)",
              boxShadow: "0 0 10px rgba(92,225,255,0.7)",
            }}
          />
        </div>
      </div>
    </div>
  );
}

function Minimap({ trackId, t }: { trackId: string; t: Telemetry }) {
  const data = getTrackData(trackId);
  return (
    <div className="panel panel-glow clip-corner-sm relative h-[168px] w-[168px] p-2">
      <div className="absolute left-2.5 top-2 font-display text-[8px] font-semibold uppercase tracking-[0.24em] text-white/35">Circuit</div>
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <path d={data.svg} fill="none" stroke="rgba(255,255,255,0.13)" strokeWidth={7} strokeLinejoin="round" />
        <path d={data.svg} fill="none" stroke="rgba(92,225,255,0.5)" strokeWidth={1.4} strokeLinejoin="round" />
        {t.dots.map((d) =>
          d.isPlayer ? (
            <g key={d.id}>
              <circle cx={d.x} cy={d.y} r={5} fill="none" stroke="#5ce1ff" strokeWidth={0.8} className="origin-center" style={{ transformOrigin: `${d.x}px ${d.y}px`, animation: "pulseRing 1.8s ease-out infinite" }} />
              <circle cx={d.x} cy={d.y} r={2.8} fill="#ffffff" stroke="#5ce1ff" strokeWidth={1.2} />
            </g>
          ) : (
            <circle key={d.id} cx={d.x} cy={d.y} r={2.1} fill={d.color} stroke="rgba(0,0,0,0.6)" strokeWidth={0.5} />
          )
        )}
      </svg>
      <div className="absolute bottom-2 right-2.5 font-display text-[9px] font-semibold uppercase tracking-[0.18em] text-white/40">
        P{t.position}
        <span className="text-white/25">/{t.racers}</span>
      </div>
    </div>
  );
}

function TimeCell({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="min-w-[54px]">
      <div className="font-display text-[8px] font-semibold uppercase tracking-[0.24em] text-white/35">{label}</div>
      <div className={cn("font-display text-sm font-semibold leading-tight hud-num md:text-base", accent ? "text-accent" : "text-white/90")}>
        {value}
      </div>
    </div>
  );
}

export function Hud({
  t,
  trackId,
  carName,
  modeLabel,
  toasts,
  onPause,
  muted,
  onToggleMute,
  touchMode,
}: {
  t: Telemetry;
  trackId: string;
  carName: string;
  modeLabel: string;
  toasts: Toast[];
  onPause: () => void;
  muted: boolean;
  onToggleMute: () => void;
  touchMode: boolean;
}) {
  const track = getTrack(trackId);
  const speedPct = clamp(t.speed / Math.max(t.topSpeed, 1), 0, 1);
  const suffix = t.position === 1 ? "ST" : t.position === 2 ? "ND" : t.position === 3 ? "RD" : "TH";
  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none overflow-hidden">
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          background: `radial-gradient(ellipse at center, transparent ${Math.max(30, 62 - speedPct * 26)}%, rgba(2,4,8,${0.2 + speedPct * 0.45}) 100%)`,
        }}
      />
      {t.offTrack && <div className="absolute inset-0 bg-danger/10" style={{ animation: "driftPulse 0.5s ease-in-out infinite" }} />}

      {/* top bar */}
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2.5 md:p-5">
        <div className="flex flex-col gap-2">
          <div className="panel panel-glow clip-corner-sm flex items-stretch gap-3 px-3 py-2">
            <div>
              <div className="font-display text-[8px] font-semibold uppercase tracking-[0.24em] text-white/35">Position</div>
              <div className="flex items-baseline gap-0.5">
                <span className="font-display text-3xl font-bold leading-none text-white md:text-4xl">{t.position}</span>
                <span className="font-display text-[10px] font-bold text-accent">{suffix}</span>
                <span className="ml-1 font-display text-[10px] text-white/35">/{t.racers}</span>
              </div>
            </div>
            <div className="w-px bg-white/10" />
            <div>
              <div className="font-display text-[8px] font-semibold uppercase tracking-[0.24em] text-white/35">Lap</div>
              <div className="font-display text-2xl font-bold leading-none text-white md:text-3xl">
                {t.lap}
                <span className="text-sm text-white/35">/{t.laps}</span>
              </div>
            </div>
          </div>
          <div className="hidden items-center gap-2 pl-1 sm:flex">
            <span className="h-1 w-1 rounded-full bg-accent" />
            <span className="font-display text-[9px] font-semibold uppercase tracking-[0.2em] text-white/45">{carName}</span>
            <span className="text-white/20">·</span>
            <span className="font-display text-[9px] uppercase tracking-[0.2em] text-white/35">{modeLabel}</span>
          </div>
          <div className="panel clip-corner-sm flex items-center gap-2 px-2 py-1 sm:hidden">
            <span className="font-display text-[8px] font-semibold uppercase tracking-[0.18em] text-white/35">Lap</span>
            <span className="font-display text-[11px] font-semibold text-accent hud-num">{formatTime(t.lapTime)}</span>
            <span className="h-3 w-px bg-white/10" />
            <span className="font-display text-[8px] font-semibold uppercase tracking-[0.18em] text-white/35">Best</span>
            <span className="font-display text-[11px] font-semibold text-white/70 hud-num">{formatTime(t.bestLap)}</span>
          </div>
        </div>

        <div className="panel panel-glow clip-corner-sm hidden items-center gap-3 px-3 py-2 sm:flex md:gap-5 md:px-4">
          <TimeCell label="Race" value={formatTime(t.raceTime)} />
          <div className="h-7 w-px bg-white/10" />
          <TimeCell label="Lap" value={formatTime(t.lapTime)} accent />
          <div className="hidden h-7 w-px bg-white/10 md:block" />
          <div className="hidden md:block">
            <TimeCell label="Best" value={formatTime(t.bestLap)} />
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className="panel panel-glow clip-corner-sm flex items-center gap-1 p-1">
            <button
              onClick={onToggleMute}
              className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-[2px] text-white/60 transition-colors hover:bg-white/10 hover:text-accent"
              aria-label="Toggle sound"
            >
              <Icon name={muted ? "mute" : "sound"} className="h-4 w-4" />
            </button>
            <button
              onClick={onPause}
              className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-[2px] text-white/70 transition-colors hover:bg-white/10 hover:text-accent"
              aria-label="Pause"
            >
              <Icon name="pause" className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="hidden text-right md:block">
            <div className="font-display text-sm font-bold uppercase leading-none tracking-[0.14em] text-white/85">{track.name}</div>
            <div className="mt-1 font-display text-[9px] uppercase tracking-[0.22em] text-white/35">{track.location}</div>
          </div>
        </div>
      </div>

      {/* toasts */}
      <div className="absolute left-1/2 top-[86px] flex -translate-x-1/2 flex-col items-center gap-1.5 md:top-[104px]">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn(
              "anim-pop flex items-baseline gap-2 border px-4 py-1.5 backdrop-blur-md",
              toast.tone === "gold" && "border-gold/40 bg-gold/10 text-gold",
              toast.tone === "danger" && "border-danger/40 bg-danger/10 text-danger",
              toast.tone === "accent" && "border-accent/40 bg-accent/10 text-accent",
              toast.tone === "go" && "border-white/40 bg-white/15 text-white"
            )}
          >
            <span className="font-display text-lg font-bold uppercase leading-none tracking-[0.18em]">{toast.text}</span>
            {toast.sub && <span className="font-display text-[10px] font-semibold uppercase tracking-[0.2em] opacity-70">{toast.sub}</span>}
          </div>
        ))}
      </div>

      {/* countdown */}
      {t.countdown > 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="mb-2 font-display text-[10px] font-semibold uppercase tracking-[0.5em] text-white/50 md:text-xs">Get ready</div>
          <div
            key={t.countdown}
            className="font-display text-[26vw] font-bold leading-none text-white md:text-[15rem]"
            style={{ animation: "countPop 1s ease-out both", textShadow: "0 0 80px rgba(92,225,255,0.55), 0 0 24px rgba(92,225,255,0.8)" }}
          >
            {t.countdown}
          </div>
        </div>
      )}

      {t.offTrack && (
        <div className="absolute left-1/2 top-[150px] -translate-x-1/2 md:top-[180px]">
          <div className="border border-danger/60 bg-danger/15 px-4 py-1 font-display text-sm font-bold uppercase tracking-[0.3em] text-danger backdrop-blur-md">
            Off track
          </div>
        </div>
      )}

      {/* drift indicator */}
      {t.drifting && (
        <div className="absolute left-1/2 top-[46%] -translate-x-1/2 text-center" style={{ animation: "driftPulse 0.6s ease-in-out infinite" }}>
          <div className="font-display text-2xl font-bold uppercase tracking-[0.3em] text-accent text-glow md:text-4xl">Drift</div>
          <div className="font-display text-xs font-semibold tracking-[0.2em] text-white/60">+{Math.round(t.drift).toLocaleString()} PTS</div>
        </div>
      )}

      {/* bottom left minimap */}
      <div className={cn("absolute left-2.5 hidden md:left-5 md:block", touchMode ? "bottom-44" : "bottom-5")}>
        <Minimap trackId={trackId} t={t} />
      </div>

      {/* bottom right cluster */}
      <div className={cn("absolute right-2 flex flex-col items-end gap-2 md:right-5", touchMode ? "bottom-44 md:bottom-5" : "bottom-3 md:bottom-5")}>
        <div className="panel panel-glow clip-corner-sm flex items-center gap-3 px-3 py-1.5">
          <div>
            <div className="font-display text-[8px] font-semibold uppercase tracking-[0.24em] text-white/35">Score</div>
            <div className="font-display text-lg font-bold leading-none text-gold hud-num md:text-xl">{Math.round(t.score).toLocaleString()}</div>
          </div>
          <div className="w-px self-stretch bg-white/10" />
          <div>
            <div className="font-display text-[8px] font-semibold uppercase tracking-[0.24em] text-white/35">Drift</div>
            <div className="font-display text-sm font-bold leading-none text-accent hud-num">{Math.round(t.drift).toLocaleString()}</div>
          </div>
        </div>
        <div className="origin-bottom-right scale-[0.56] sm:scale-[0.78] md:scale-100">
          <Speedo t={t} />
        </div>
      </div>
    </div>
  );
}
