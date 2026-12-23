import { useState, type ReactNode } from "react";
import { cn } from "@/utils/cn";
import { formatMoney, formatTime, getCar, getTrack, xpForLevel } from "@/game/data";
import type { RaceResult } from "@/game/engine";
import { levelOf, type Profile, type Settings } from "@/game/profile";
import { Btn, Chip, Icon, type IconName } from "./ui";

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex gap-1 rounded-[3px] border border-white/10 bg-black/40 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex-1 px-2 py-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors",
            value === o.value ? "bg-accent/20 text-accent" : "text-white/45 hover:text-white"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SettingsPanel({
  settings,
  onChange,
  onReset,
}: {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  onReset?: () => void;
}) {
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1 font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-white/40">Camera</div>
        <Segmented
          options={[
            { label: "Chase", value: "chase" },
            { label: "Hood", value: "hood" },
            { label: "Cine", value: "cinematic" },
          ]}
          value={settings.camera}
          onChange={(v) => onChange({ camera: v as Settings["camera"] })}
        />
      </div>
      <div>
        <div className="mb-1 font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-white/40">Graphics quality</div>
        <Segmented
          options={[
            { label: "Low", value: "low" },
            { label: "Medium", value: "medium" },
            { label: "High", value: "high" },
          ]}
          value={settings.quality}
          onChange={(v) => onChange({ quality: v as Settings["quality"] })}
        />
      </div>
      <div className="flex items-center justify-between gap-3 border border-white/10 bg-black/25 px-3 py-2">
        <div>
          <div className="font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-white/80">Touch controls</div>
          <div className="text-[10px] text-white/35">Show on-screen pedals and steering</div>
        </div>
        <button
          onClick={() => onChange({ touch: !settings.touch })}
          className={cn(
            "relative h-6 w-11 rounded-full border transition-colors",
            settings.touch ? "border-accent/60 bg-accent/30" : "border-white/20 bg-white/10"
          )}
          aria-label="Toggle touch controls"
        >
          <span
            className={cn(
              "absolute top-0.5 h-[18px] w-[18px] rounded-full transition-all",
              settings.touch ? "left-[22px] bg-accent" : "left-0.5 bg-white/60"
            )}
          />
        </button>
      </div>
      <div className="flex items-center justify-between gap-3 border border-white/10 bg-black/25 px-3 py-2">
        <div>
          <div className="font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-white/80">Engine audio</div>
          <div className="text-[10px] text-white/35">Synthesised engine, tyres and wind</div>
        </div>
        <button
          onClick={() => onChange({ muted: !settings.muted })}
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-[3px] border transition-colors",
            settings.muted ? "border-danger/40 text-danger" : "border-accent/40 text-accent"
          )}
          aria-label="Toggle audio"
        >
          <Icon name={settings.muted ? "mute" : "sound"} className="h-4 w-4" />
        </button>
      </div>
      {onReset && (
        <div className="border-t border-white/10 pt-3">
          {confirmReset ? (
            <div className="flex items-center gap-2">
              <Btn size="sm" variant="danger" onClick={() => { onReset(); setConfirmReset(false); }}>
                Confirm reset
              </Btn>
              <Btn size="sm" variant="dark" onClick={() => setConfirmReset(false)}>
                Cancel
              </Btn>
            </div>
          ) : (
            <button onClick={() => setConfirmReset(true)} className="font-display text-[9px] uppercase tracking-[0.18em] text-white/30 hover:text-danger">
              Reset career progress
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, accent, icon }: { label: string; value: string; accent?: string; icon?: IconName }) {
  return (
    <div className="border border-white/8 bg-black/30 px-3 py-2">
      <div className="flex items-center gap-1 font-display text-[8px] uppercase tracking-[0.2em] text-white/35">
        {icon && <Icon name={icon} className="h-2.5 w-2.5" />}
        {label}
      </div>
      <div className="mt-0.5 font-display text-lg font-bold leading-none hud-num" style={{ color: accent ?? "#fff" }}>
        {value}
      </div>
    </div>
  );
}

export function ResultsOverlay({
  result,
  profile,
  newBestLap,
  onRematch,
  onMenu,
  onGarage,
}: {
  result: RaceResult;
  profile: Profile;
  newBestLap?: boolean;
  onRematch: () => void;
  onMenu: () => void;
  onGarage: () => void;
}) {
  const track = getTrack(result.trackId);
  const car = getCar(result.carId);
  const solo = result.total <= 1;
  const podium = result.position <= 3;
  const headline = solo ? "Time attack" : result.position === 1 ? "Victory" : podium ? "Podium finish" : "Race complete";
  const level = levelOf(profile);
  const cur = xpForLevel(level);
  const next = xpForLevel(level + 1);
  const pct = Math.min(100, Math.max(0, ((profile.xp - cur) / Math.max(1, next - cur)) * 100));

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-3 md:p-6">
      <div className="absolute inset-0 bg-ink/85 backdrop-blur-md anim-fade-in" />
      <div className="panel panel-glow clip-corner relative max-h-[94vh] w-full max-w-3xl overflow-y-auto p-4 thin-scroll anim-pop md:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Chip tone="accent">{track.name}</Chip>
              <Chip tone="muted">{result.mode === "career" ? "Career" : result.mode === "quick" ? "Quick race" : result.mode === "timetrial" ? "Time trial" : "Drift trial"}</Chip>
              {newBestLap && <Chip tone="gold">New best lap</Chip>}
            </div>
            <h2 className="mt-2 font-display text-4xl font-bold uppercase leading-none tracking-wide text-white md:text-5xl">{headline}</h2>
            <div className="mt-1 font-display text-[10px] uppercase tracking-[0.24em] text-white/40">
              {car.name} · {solo ? "Solo run" : `${result.total} cars`}
            </div>
          </div>
          <div className="shrink-0 text-right">
            {solo ? (
              <>
                <div className="font-display text-[9px] uppercase tracking-[0.2em] text-white/35">Best lap</div>
                <div className="font-display text-3xl font-bold leading-none text-accent hud-num md:text-4xl">{formatTime(result.bestLap)}</div>
              </>
            ) : (
              <>
                <div className="font-display text-[9px] uppercase tracking-[0.2em] text-white/35">Position</div>
                <div className={cn("font-display text-5xl font-bold leading-none md:text-6xl", result.position === 1 ? "text-gold text-glow-gold" : podium ? "text-accent" : "text-white/70")}>
                  P{result.position}
                </div>
                <div className="font-display text-[10px] uppercase tracking-[0.2em] text-white/35">of {result.total}</div>
              </>
            )}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-3">
          <Stat label="Total time" value={formatTime(result.totalTime)} icon="clock" />
          <Stat label="Best lap" value={result.bestLap ? formatTime(result.bestLap) : "—"} accent="#5ce1ff" icon="gauge" />
          <Stat label="Top speed" value={`${result.topSpeed} km/h`} icon="bolt" />
          <Stat label="Overtakes" value={String(result.overtakes)} icon="flag" />
          <Stat label="Drift score" value={result.driftScore.toLocaleString()} accent="#ff3ea5" icon="bolt" />
          <Stat label="Total score" value={result.score.toLocaleString()} accent="#f5c542" icon="trophy" />
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <div className="border border-white/8 bg-black/25 p-3">
            <div className="font-display text-[9px] font-semibold uppercase tracking-[0.22em] text-white/35">Score breakdown</div>
            <div className="mt-2 space-y-1.5">
              {result.breakdown.map((b) => (
                <div key={b.label} className="flex items-center justify-between gap-2 border-b border-white/5 pb-1 last:border-0">
                  <span className="text-[10px] text-white/45">{b.label}</span>
                  <span className="font-display text-xs font-semibold text-white/85 hud-num">+{b.value.toLocaleString()}</span>
                </div>
              ))}
            </div>
            {result.lapTimes.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {result.lapTimes.map((lt, i) => (
                  <span key={i} className="border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-display text-[9px] text-white/50 hud-num">
                    L{i + 1} {formatTime(lt)}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="border border-white/8 bg-black/25 p-3">
            <div className="font-display text-[9px] font-semibold uppercase tracking-[0.22em] text-white/35">Rewards</div>
            <div className="mt-2 flex items-end justify-between">
              <div>
                <div className="font-display text-[9px] uppercase tracking-[0.16em] text-white/35">Credits</div>
                <div className="font-display text-2xl font-bold leading-none text-gold hud-num">+{formatMoney(result.credits)}</div>
              </div>
              <div className="text-right">
                <div className="font-display text-[9px] uppercase tracking-[0.16em] text-white/35">XP</div>
                <div className="font-display text-2xl font-bold leading-none text-accent hud-num">+{result.xp}</div>
              </div>
            </div>
            <div className="mt-3">
              <div className="flex items-center justify-between font-display text-[9px] uppercase tracking-[0.16em] text-white/35">
                <span>Level {level}</span>
                <span>
                  {profile.xp} / {next} XP
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-accent to-gold transition-all duration-700" style={{ width: `${pct}%` }} />
              </div>
            </div>
            <div className="mt-3 border-t border-white/10 pt-2 font-display text-[9px] uppercase tracking-[0.16em] text-white/35">
              Balance <span className="text-gold">{formatMoney(profile.credits)} CR</span>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Btn variant="primary" size="lg" icon="restart" onClick={onRematch}>
            Race again
          </Btn>
          <Btn size="lg" icon="garage" onClick={onGarage}>
            Garage
          </Btn>
          <Btn size="lg" icon="home" onClick={onMenu}>
            Main menu
          </Btn>
        </div>
      </div>
    </div>
  );
}

export function PauseOverlay({
  settings,
  onChange,
  onResume,
  onRestart,
  onQuit,
  onReset,
}: {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
  onReset?: () => void;
}) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-3">
      <div className="absolute inset-0 bg-ink/80 backdrop-blur-md anim-fade-in" />
      <div className="panel panel-glow clip-corner relative w-full max-w-md overflow-y-auto p-5 anim-pop">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-display text-[9px] uppercase tracking-[0.3em] text-accent/70">Race paused</div>
            <h2 className="font-display text-4xl font-bold uppercase leading-none tracking-wide text-white">Standby</h2>
          </div>
          <Icon name="pause" className="h-8 w-8 text-white/20" />
        </div>
        <div className="mt-4 flex flex-col gap-2">
          <Btn variant="primary" size="lg" icon="play" onClick={onResume} className="w-full">
            Resume
          </Btn>
          <div className="grid grid-cols-2 gap-2">
            <Btn icon="restart" onClick={onRestart}>
              Restart
            </Btn>
            <Btn icon="home" onClick={onQuit}>
              Quit
            </Btn>
          </div>
        </div>
        <div className="mt-4 border-t border-white/10 pt-3">
          <SettingsPanel settings={settings} onChange={onChange} onReset={onReset} />
        </div>
        <div className="mt-3 font-display text-[9px] uppercase leading-relaxed tracking-[0.16em] text-white/25">
          Esc resume · R reset car · C camera · Space drift · Shift N₂O
        </div>
      </div>
    </div>
  );
}

export function Modal({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center p-3 md:p-6">
      <div className="absolute inset-0 bg-ink/85 backdrop-blur-md anim-fade-in" onClick={onClose} />
      <div className="panel panel-glow clip-corner relative max-h-[92vh] w-full max-w-2xl overflow-y-auto p-5 thin-scroll anim-pop">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl font-bold uppercase leading-none tracking-wide text-white">{title}</h2>
            {subtitle && <div className="mt-1 font-display text-[10px] uppercase tracking-[0.24em] text-accent/70">{subtitle}</div>}
          </div>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-[3px] border border-white/15 text-white/60 hover:border-accent/60 hover:text-accent" aria-label="Close">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function HowToPlay({ onClose }: { onClose: () => void }) {
  const keys: { k: string; label: string }[] = [
    { k: "W / ↑", label: "Throttle" },
    { k: "S / ↓", label: "Brake & reverse" },
    { k: "A D / ← →", label: "Steering" },
    { k: "Space", label: "Handbrake drift" },
    { k: "Shift", label: "N₂O boost" },
    { k: "C", label: "Cycle camera" },
    { k: "R", label: "Reset to track" },
    { k: "Esc / P", label: "Pause" },
  ];
  return (
    <Modal title="Controls & tips" subtitle="How to win" onClose={onClose}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center gap-2 font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-white/40">
            <Icon name="keyboard" className="h-3.5 w-3.5" /> Keyboard
          </div>
          <div className="space-y-1">
            {keys.map((k) => (
              <div key={k.k} className="flex items-center justify-between border-b border-white/5 pb-1">
                <span className="text-[11px] text-white/50">{k.label}</span>
                <span className="border border-white/15 bg-white/[0.05] px-1.5 py-0.5 font-display text-[10px] font-semibold text-white/80">{k.k}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2 font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-white/40">
            <Icon name="touch" className="h-3.5 w-3.5" /> Touch
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-white/45">
            On mobile the on-screen pedals appear automatically. Steer with the left pads, hold GAS on the right, tap DRIFT to slide and N₂O for a boost.
          </p>
        </div>
        <div className="space-y-2">
          {[
            { t: "Drift for N₂O", d: "Hold Space through a corner. Sliding recharges your nitro and adds score." },
            { t: "Brake before the apex", d: "Lift early, turn in, then get back on the power as the car straightens." },
            { t: "Watch the checkpoints", d: "Laps only count when all three sectors are cleared in order." },
            { t: "Use the whole road", d: "Kerbs are grippy but the grass is slow — stay inside the white lines." },
            { t: "Career progression", d: "Podium finishes clear events, earn credits and unlock faster machines." },
          ].map((tip) => (
            <div key={tip.t} className="border border-white/8 bg-black/25 p-2.5">
              <div className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-accent">{tip.t}</div>
              <div className="mt-0.5 text-[10px] leading-relaxed text-white/45">{tip.d}</div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

export function SettingsModal({
  settings,
  onChange,
  onClose,
  onReset,
}: {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  onClose: () => void;
  onReset?: () => void;
}) {
  return (
    <Modal title="Settings" subtitle="Tune your experience" onClose={onClose}>
      <SettingsPanel settings={settings} onChange={onChange} onReset={onReset} />
      <div className="mt-4 flex justify-end">
        <Btn variant="primary" onClick={onClose}>
          Done
        </Btn>
      </div>
    </Modal>
  );
}
