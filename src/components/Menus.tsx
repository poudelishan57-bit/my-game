import { useMemo, useState } from "react";
import { cn } from "@/utils/cn";
import {
  CARS,
  CAREER,
  TRACKS,
  formatMoney,
  formatTime,
  getCar,
  getTrack,
  xpForLevel,
  type CareerEvent,
} from "@/game/data";
import type { RaceConfig } from "@/game/engine";
import { getTrackData } from "@/game/trackMath";
import {
  canAfford,
  carUnlocked,
  careerProgress,
  eventStatus,
  levelOf,
  lockReason,
  ownsCar,
  type Profile,
} from "@/game/profile";
import { Btn, BrandMark, Chip, Icon, ScreenHeader, StatBar, TrackThumb } from "./ui";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/* ------------------------------------------------------------------ profile bar */

export function ProfileBar({
  profile,
  muted,
  onMute,
  onSettings,
  compact,
}: {
  profile: Profile;
  muted: boolean;
  onMute: () => void;
  onSettings: () => void;
  compact?: boolean;
}) {
  const level = levelOf(profile);
  const cur = xpForLevel(level);
  const next = xpForLevel(level + 1);
  const pct = clamp((profile.xp - cur) / Math.max(1, next - cur), 0, 1);
  return (
    <div className="flex items-center justify-between gap-3">
      <BrandMark />
      <div className="flex items-center gap-1.5 sm:gap-2">
        {!compact && (
          <div className="panel clip-corner-sm hidden items-center gap-2.5 px-3 py-1.5 sm:flex">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-accent/40 bg-accent/10 font-display text-sm font-bold text-accent">
              {level}
            </div>
            <div className="w-24">
              <div className="flex justify-between font-display text-[8px] uppercase tracking-[0.18em] text-white/40">
                <span>Level</span>
                <span>{profile.xp} XP</span>
              </div>
              <div className="mt-1 h-[3px] w-full overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${pct * 100}%`, boxShadow: "0 0 8px rgba(92,225,255,0.7)" }} />
              </div>
            </div>
          </div>
        )}
        <div className="panel clip-corner-sm flex items-center gap-2 px-2.5 py-2">
          <span className="font-display text-[9px] font-semibold uppercase tracking-[0.16em] text-white/35">CR</span>
          <span className="font-display text-sm font-bold text-gold hud-num">{formatMoney(profile.credits)}</span>
        </div>
        <button
          onClick={onMute}
          className="flex h-9 w-9 items-center justify-center rounded-[3px] border border-white/12 bg-black/40 text-white/60 transition-colors hover:border-accent/50 hover:text-accent"
          aria-label="Toggle sound"
        >
          <Icon name={muted ? "mute" : "sound"} className="h-4 w-4" />
        </button>
        <button
          onClick={onSettings}
          className="flex h-9 w-9 items-center justify-center rounded-[3px] border border-white/12 bg-black/40 text-white/60 transition-colors hover:border-accent/50 hover:text-accent"
          aria-label="Settings"
        >
          <Icon name="settings" className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ main menu */

function ModeCard({
  icon,
  title,
  desc,
  onClick,
  accent = "#5ce1ff",
}: {
  icon: "clock" | "bolt" | "flag";
  title: string;
  desc: string;
  onClick: () => void;
  accent?: string;
}) {
  return (
    <button
      onClick={onClick}
      className="group panel clip-corner-sm flex items-center gap-3 p-3 text-left transition-all duration-200 hover:border-white/25 hover:bg-white/[0.04]"
    >
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] border"
        style={{ borderColor: `${accent}55`, background: `${accent}14`, color: accent }}
      >
        <Icon name={icon} className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-display text-sm font-bold uppercase tracking-[0.14em] text-white">{title}</div>
        <div className="text-[10px] leading-tight text-white/40">{desc}</div>
      </div>
      <Icon name="arrow" className="h-4 w-4 text-white/25 transition-all group-hover:translate-x-0.5 group-hover:text-white/70" />
    </button>
  );
}

export function MainMenu({
  profile,
  carId,
  muted,
  onMode,
  onNavigate,
  onMute,
  onSettings,
  onHowTo,
}: {
  profile: Profile;
  carId: string;
  muted: boolean;
  onMode: (mode: "quick" | "timetrial" | "drift") => void;
  onNavigate: (screen: "career" | "garage") => void;
  onMute: () => void;
  onSettings: () => void;
  onHowTo: () => void;
}) {
  const car = getCar(carId);
  const level = levelOf(profile);
  const completed = profile.completed.length;
  return (
    <div className="absolute inset-0 z-10 flex flex-col">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink via-ink/90 to-ink/10 md:via-ink/75 md:to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink via-ink/70 to-transparent" />
      <div className="relative flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 no-scrollbar md:p-7">
        <ProfileBar profile={profile} muted={muted} onMute={onMute} onSettings={onSettings} />

        <div className="mt-auto max-w-[560px] anim-fade-up">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Chip tone="accent">Season 2026</Chip>
            <Chip tone="muted">Level {level}</Chip>
            <Chip tone="gold">{completed}/{CAREER.length} events cleared</Chip>
          </div>
          <h1 className="font-display text-[13vw] font-bold uppercase leading-[0.82] tracking-[-0.02em] text-white sm:text-6xl md:text-7xl lg:text-8xl">
            Own the
            <br />
            <span className="bg-gradient-to-r from-accent via-[#a9f4ff] to-accent bg-clip-text text-transparent text-glow">Apex</span>
          </h1>
          <p className="mt-3 max-w-md text-xs leading-relaxed text-white/50 md:text-sm">
            Six hand-built machines. Four circuits. One championship. Drift the limit, hunt down every rival and take the crown.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <Btn variant="primary" size="lg" icon="trophy" onClick={() => onNavigate("career")}>
              Career
            </Btn>
            <Btn size="lg" icon="flag" onClick={() => onMode("quick")}>
              Quick race
            </Btn>
          </div>
          <div className="mt-2 grid max-w-[440px] grid-cols-1 gap-2 sm:grid-cols-2">
            <ModeCard icon="clock" title="Time Trial" desc="Solo · perfect lap" onClick={() => onMode("timetrial")} />
            <ModeCard icon="bolt" title="Drift Trial" desc="Solo · score the slide" accent="#ff3ea5" onClick={() => onMode("drift")} />
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <Btn size="sm" icon="garage" onClick={() => onNavigate("garage")}>
              Garage
            </Btn>
            <Btn size="sm" icon="keyboard" onClick={onHowTo}>
              Controls
            </Btn>
            <Btn size="sm" icon="settings" onClick={onSettings}>
              Settings
            </Btn>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-white/10 pt-3">
          <div className="font-display text-[9px] uppercase leading-relaxed tracking-[0.18em] text-white/30">
            <span className="text-white/55">WASD</span> / arrows drive · <span className="text-white/55">Space</span> drift ·{" "}
            <span className="text-white/55">Shift</span> N₂O · <span className="text-white/55">C</span> camera · <span className="text-white/55">R</span> reset ·{" "}
            <span className="text-white/55">Esc</span> pause
          </div>
          <div className="panel clip-corner-sm flex items-center gap-2.5 px-3 py-2">
            <div className="h-7 w-10 rounded-[2px]" style={{ background: `linear-gradient(135deg, ${car.color}, ${car.color}44)` }} />
            <div>
              <div className="font-display text-[8px] uppercase tracking-[0.2em] text-white/35">Current car</div>
              <div className="font-display text-sm font-bold uppercase leading-none tracking-wider text-white">{car.name}</div>
            </div>
            <Btn size="sm" variant="dark" onClick={() => onNavigate("garage")}>
              Change
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ garage */

export function Garage({
  profile,
  selectedId,
  onSelect,
  onBuy,
  onBack,
  onRace,
  muted,
  onMute,
  onSettings,
}: {
  profile: Profile;
  selectedId: string;
  onSelect: (id: string) => void;
  onBuy: (id: string) => void;
  onBack: () => void;
  onRace: () => void;
  muted: boolean;
  onMute: () => void;
  onSettings: () => void;
}) {
  const car = getCar(selectedId);
  const owned = ownsCar(profile, car.id);
  const unlocked = carUnlocked(profile, car.id);
  const affordable = canAfford(profile, car.id);
  const level = levelOf(profile);

  const stats = useMemo(
    () => [
      { label: "Top speed", value: clamp((car.topSpeed - 200) / 220, 0.05, 1), display: `${car.topSpeed} km/h` },
      { label: "Acceleration", value: clamp((car.accel - 5) / 7, 0.05, 1), display: `0-100 ${(27.78 / car.accel).toFixed(1)}s` },
      { label: "Grip", value: clamp((car.grip - 0.9) / 0.35, 0.05, 1), display: `${car.grip.toFixed(2)}` },
      { label: "Handling", value: clamp((car.handling - 0.9) / 0.3, 0.05, 1), display: `${Math.round(car.handling * 100)}%` },
      { label: "Braking", value: clamp((car.brake - 20) / 18, 0.05, 1), display: `${car.brake} m/s²` },
    ],
    [car]
  );

  const list = (
    <div className="flex flex-col gap-1.5">
      {CARS.map((c) => {
        const isOwned = ownsCar(profile, c.id);
        const isUnlocked = carUnlocked(profile, c.id);
        const selected = c.id === selectedId;
        return (
          <button
            key={c.id}
            onClick={() => onSelect(c.id)}
            className={cn(
              "group flex w-full items-center gap-2.5 border p-2 text-left transition-all duration-150",
              selected ? "border-accent/60 bg-accent/10" : "border-white/8 bg-black/25 hover:border-white/25 hover:bg-white/[0.04]"
            )}
          >
            <div className="relative h-9 w-12 shrink-0 overflow-hidden rounded-[2px]" style={{ background: `linear-gradient(135deg, ${c.color} 0%, ${c.color}55 60%, #05070b 100%)` }}>
              <div className="absolute inset-x-1 bottom-1.5 h-[3px] rounded-full" style={{ background: c.accent, boxShadow: `0 0 8px ${c.accent}` }} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-display text-sm font-bold uppercase leading-tight tracking-wider text-white">{c.name}</div>
              <div className="truncate font-display text-[9px] uppercase tracking-[0.14em] text-white/35">
                {c.brand} · {c.klass}
              </div>
            </div>
            {isOwned ? (
              <Icon name="check" className="h-4 w-4 shrink-0 text-accent" />
            ) : isUnlocked ? (
              <span className="shrink-0 font-display text-[10px] font-semibold text-gold">{formatMoney(c.price)}</span>
            ) : (
              <Icon name="lock" className="h-3.5 w-3.5 shrink-0 text-white/30" />
            )}
          </button>
        );
      })}
    </div>
  );

  const details = (
    <div className="flex flex-col gap-3">
      <div>
        <div className="flex items-center gap-2">
          <Chip tone="accent">{car.klass}</Chip>
          <Chip tone={owned ? "gold" : "muted"}>{owned ? "Owned" : unlocked ? "Available" : `Level ${car.level}`}</Chip>
        </div>
        <h3 className="mt-2 font-display text-3xl font-bold uppercase leading-none tracking-wide text-white">{car.name}</h3>
        <div className="mt-1 font-display text-[10px] uppercase tracking-[0.28em] text-accent/70">{car.brand}</div>
        <p className="mt-2 text-[11px] leading-relaxed text-white/45">{car.blurb}</p>
      </div>
      <div className="space-y-2 border-y border-white/10 py-3">
        {stats.map((s) => (
          <StatBar key={s.label} label={s.label} value={s.value} display={s.display} accent={car.accent} />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[
          { k: "Power", v: `${car.power} hp` },
          { k: "Weight", v: `${car.weight} kg` },
          { k: "Drive", v: car.drivetrain },
        ].map((s) => (
          <div key={s.k} className="border border-white/8 bg-black/25 px-2 py-1.5">
            <div className="font-display text-[8px] uppercase tracking-[0.18em] text-white/35">{s.k}</div>
            <div className="font-display text-xs font-semibold text-white/85">{s.v}</div>
          </div>
        ))}
      </div>
      <div className="mt-auto flex flex-col gap-2 pt-1">
        {owned ? (
          <>
            <Btn variant="primary" size="lg" icon="flag" onClick={onRace}>
              Race this car
            </Btn>
            <div className="text-center font-display text-[9px] uppercase tracking-[0.2em] text-white/30">Selected for all modes</div>
          </>
        ) : unlocked ? (
          <Btn variant="gold" size="lg" icon="bolt" disabled={!affordable} onClick={() => onBuy(car.id)}>
            {affordable ? `Buy · ${formatMoney(car.price)} CR` : `Need ${formatMoney(car.price - profile.credits)} CR`}
          </Btn>
        ) : (
          <Btn size="lg" icon="lock" disabled>
            Requires level {car.level} · you are {level}
          </Btn>
        )}
      </div>
    </div>
  );

  return (
    <div className="absolute inset-0 z-10 flex flex-col">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink/95 via-ink/45 to-ink/95" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink to-transparent" />
      <div className="relative flex min-h-0 flex-1 flex-col gap-3 p-3 md:p-6">
        <div className="flex flex-col gap-3">
          <ProfileBar profile={profile} muted={muted} onMute={onMute} onSettings={onSettings} compact />
          <ScreenHeader title="Garage" subtitle={`${profile.ownedCars.length} of ${CARS.length} machines owned`} onBack={onBack} />
        </div>

        {/* desktop */}
        <div className="hidden min-h-0 flex-1 items-stretch justify-between gap-4 md:flex">
          <div className="panel panel-glow clip-corner w-[268px] shrink-0 overflow-y-auto p-2 thin-scroll">{list}</div>
          <div className="flex-1" />
          <div className="panel panel-glow clip-corner w-[344px] shrink-0 overflow-y-auto p-4 thin-scroll">{details}</div>
        </div>

        {/* mobile */}
        <div className="flex min-h-0 flex-1 flex-col gap-2 md:hidden">
          <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {CARS.map((c) => (
              <button
                key={c.id}
                onClick={() => onSelect(c.id)}
                className={cn(
                  "flex shrink-0 items-center gap-2 border px-2 py-1.5",
                  c.id === selectedId ? "border-accent/60 bg-accent/10" : "border-white/10 bg-black/40"
                )}
              >
                <span className="h-4 w-6 rounded-[1px]" style={{ background: c.color }} />
                <span className="font-display text-[10px] font-bold uppercase tracking-wider text-white/80">{c.name}</span>
              </button>
            ))}
          </div>
          <div className="flex-1" />
          <div className="panel panel-glow clip-corner max-h-[52vh] overflow-y-auto p-3 thin-scroll">{details}</div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ career */

export function Career({
  profile,
  carId,
  onStart,
  onBack,
  onGarage,
  muted,
  onMute,
  onSettings,
}: {
  profile: Profile;
  carId: string;
  onStart: (e: CareerEvent) => void;
  onBack: () => void;
  onGarage: () => void;
  muted: boolean;
  onMute: () => void;
  onSettings: () => void;
}) {
  const level = levelOf(profile);
  const car = getCar(carId);
  const progress = careerProgress(profile);
  return (
    <div className="absolute inset-0 z-10 flex flex-col">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink via-ink/92 to-ink/40" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink to-transparent" />
      <div className="relative flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3 no-scrollbar md:p-6">
        <ProfileBar profile={profile} muted={muted} onMute={onMute} onSettings={onSettings} compact />
        <ScreenHeader
          title="Career"
          subtitle="Apex Velocity Championship"
          onBack={onBack}
          right={<Chip tone="gold">Level {level}</Chip>}
        />

        <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 thin-scroll">
            {CAREER.map((e, i) => {
              const status = eventStatus(profile, e, i);
              const track = getTrack(e.trackId);
              const locked = status === "locked";
              return (
                <div
                  key={e.id}
                  className={cn(
                    "panel clip-corner-sm flex items-stretch gap-2.5 p-2 transition-all md:gap-3 md:p-2.5",
                    status === "completed" && "border-gold/25",
                    status === "available" && "border-accent/30"
                  )}
                >
                  <div className="relative hidden w-[124px] shrink-0 overflow-hidden sm:block">
                    <TrackThumb trackId={e.trackId} showLabel={false} className="h-full w-full" />
                    <div className="absolute left-1 top-1 font-display text-[9px] font-bold text-white/70">
                      {String(i + 1).padStart(2, "0")}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1 py-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-display text-[10px] font-semibold text-white/30 sm:hidden">{String(i + 1).padStart(2, "0")}</span>
                      <h4 className="font-display text-base font-bold uppercase leading-none tracking-wider text-white md:text-lg">{e.name}</h4>
                      {status === "completed" && (
                        <Chip tone="gold">
                          <Icon name="check" className="h-2.5 w-2.5" /> Cleared
                        </Chip>
                      )}
                      {locked && (
                        <Chip tone="muted">
                          <Icon name="lock" className="h-2.5 w-2.5" /> Locked
                        </Chip>
                      )}
                    </div>
                    <div className="mt-1 font-display text-[10px] uppercase tracking-[0.14em] text-white/40">
                      {track.name} · {e.laps} laps · {e.opponents} rivals
                    </div>
                    <p className="mt-1 hidden text-[10px] leading-snug text-white/35 sm:block">{e.blurb}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, k) => (
                          <span
                            key={k}
                            className="h-1 w-3 rounded-full"
                            style={{
                              background: k < Math.round(e.difficulty * 4) ? (e.difficulty > 1 ? "#ff3b52" : "#5ce1ff") : "rgba(255,255,255,0.12)",
                            }}
                          />
                        ))}
                      </div>
                      <span className="font-display text-[10px] font-semibold text-gold">+{formatMoney(e.reward)} CR</span>
                      <span className="font-display text-[10px] text-white/35">{e.xp} XP</span>
                    </div>
                    {locked && <div className="mt-1 font-display text-[9px] uppercase tracking-[0.14em] text-danger/80">{lockReason(profile, e, i)}</div>}
                  </div>
                  <div className="flex shrink-0 flex-col items-end justify-center gap-1 pl-1">
                    <Btn
                      size="sm"
                      variant={status === "available" ? "primary" : status === "completed" ? "ghost" : "dark"}
                      disabled={locked}
                      onClick={() => onStart(e)}
                    >
                      {status === "completed" ? "Replay" : "Race"}
                    </Btn>
                    {status === "available" && <span className="font-display text-[8px] uppercase tracking-[0.16em] text-accent/70">Podium to clear</span>}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex w-full shrink-0 flex-col gap-3 lg:w-[300px]">
            <div className="panel panel-glow clip-corner p-4">
              <div className="flex items-center justify-between">
                <div className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-white/40">Championship</div>
                <Icon name="trophy" className="h-4 w-4 text-gold" />
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="font-display text-4xl font-bold leading-none text-white">{profile.completed.length}</span>
                <span className="font-display text-sm text-white/35">/ {CAREER.length}</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-accent to-gold transition-all duration-700" style={{ width: `${progress * 100}%` }} />
              </div>
              <div className="mt-3 space-y-1.5 text-[10px] text-white/45">
                <div className="flex justify-between">
                  <span>Level</span>
                  <span className="font-display font-semibold text-white/80">{level}</span>
                </div>
                <div className="flex justify-between">
                  <span>XP</span>
                  <span className="font-display font-semibold text-white/80">{profile.xp}</span>
                </div>
                <div className="flex justify-between">
                  <span>Credits</span>
                  <span className="font-display font-semibold text-gold">{formatMoney(profile.credits)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cars owned</span>
                  <span className="font-display font-semibold text-white/80">{profile.ownedCars.length}/{CARS.length}</span>
                </div>
              </div>
            </div>
            <div className="panel panel-glow clip-corner p-4">
              <div className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-white/40">Current car</div>
              <div className="mt-2 flex items-center gap-2.5">
                <div className="h-9 w-12 rounded-[2px]" style={{ background: `linear-gradient(135deg, ${car.color}, ${car.color}44)` }} />
                <div>
                  <div className="font-display text-sm font-bold uppercase leading-none tracking-wider text-white">{car.name}</div>
                  <div className="font-display text-[9px] uppercase tracking-[0.16em] text-white/35">{car.klass} · {car.drivetrain}</div>
                </div>
              </div>
              <Btn size="sm" className="mt-3 w-full" icon="garage" onClick={onGarage}>
                Change car
              </Btn>
            </div>
            <div className="panel clip-corner-sm p-3 text-[10px] leading-relaxed text-white/40">
              <span className="font-display font-semibold uppercase tracking-[0.16em] text-accent">Tip</span>
              <br />
              Finish on the podium to clear an event. Drift through corners to earn N₂O and bonus score.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ race setup */

const MODE_META: Record<"quick" | "timetrial" | "drift", { title: string; sub: string; desc: string; icon: "flag" | "clock" | "bolt" }> = {
  quick: { title: "Quick Race", sub: "Grid start · wheel to wheel", desc: "Pick a circuit, pick your rivals and fight for the win.", icon: "flag" },
  timetrial: { title: "Time Trial", sub: "Solo · beat your best lap", desc: "No traffic. Just you, the clock and the perfect line.", icon: "clock" },
  drift: { title: "Drift Trial", sub: "Solo · score the slide", desc: "Hold the slide, stack the multiplier and post a huge score.", icon: "bolt" },
};

function Segmented<T extends string | number>({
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
          key={String(o.value)}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex-1 px-2 py-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors",
            value === o.value ? "bg-accent/20 text-accent" : "text-white/45 hover:text-white"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Setup({
  mode,
  profile,
  initialCar,
  onBack,
  onGarage,
  onStart,
  muted,
  onMute,
  onSettings,
}: {
  mode: "quick" | "timetrial" | "drift";
  profile: Profile;
  initialCar: string;
  onBack: () => void;
  onGarage: () => void;
  onStart: (cfg: RaceConfig) => void;
  muted: boolean;
  onMute: () => void;
  onSettings: () => void;
}) {
  const meta = MODE_META[mode];
  const owned = CARS.filter((c) => profile.ownedCars.includes(c.id));
  const [trackId, setTrackId] = useState(TRACKS[0].id);
  const [carId, setCarId] = useState(ownsCar(profile, initialCar) ? initialCar : owned[0]?.id ?? "vortex");
  const [laps, setLaps] = useState(mode === "drift" ? 2 : 3);
  const [opponents, setOpponents] = useState(5);
  const [difficulty, setDifficulty] = useState(0.82);
  const track = getTrack(trackId);
  const bestLap = profile.bestLaps[trackId];
  const bestScore = profile.bestScores[trackId];
  const solo = mode !== "quick";

  return (
    <div className="absolute inset-0 z-10 flex flex-col">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink via-ink/90 to-ink/50" />
      <div className="relative flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3 no-scrollbar md:p-6">
        <ProfileBar profile={profile} muted={muted} onMute={onMute} onSettings={onSettings} compact />
        <ScreenHeader title={meta.title} subtitle={meta.sub} onBack={onBack} right={<Chip tone="accent">{track.name}</Chip>} />

        <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
          <div className="min-h-0 flex-1 space-y-3">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-display text-[10px] font-semibold uppercase tracking-[0.24em] text-white/40">Select circuit</span>
                <span className="font-display text-[10px] text-white/30">{track.location}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {TRACKS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTrackId(t.id)}
                    className={cn(
                      "group relative overflow-hidden border transition-all duration-200",
                      trackId === t.id ? "border-accent/70 shadow-[0_0_30px_-10px_rgba(92,225,255,0.6)]" : "border-white/10 hover:border-white/30"
                    )}
                  >
                    <TrackThumb trackId={t.id} className="aspect-[16/9] w-full" />
                    {trackId === t.id && (
                      <div className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-ink">
                        <Icon name="check" className="h-3 w-3" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="panel clip-corner-sm flex flex-wrap items-center gap-3 p-3">
              <div className="min-w-0 flex-1">
                <div className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-white/40">Circuit record</div>
                <div className="mt-1 flex flex-wrap gap-4">
                  <div>
                    <div className="font-display text-[8px] uppercase tracking-[0.18em] text-white/30">Best lap</div>
                    <div className="font-display text-sm font-semibold text-accent hud-num">{bestLap ? formatTime(bestLap) : "—"}</div>
                  </div>
                  <div>
                    <div className="font-display text-[8px] uppercase tracking-[0.18em] text-white/30">Best score</div>
                    <div className="font-display text-sm font-semibold text-gold hud-num">{bestScore ? bestScore.toLocaleString() : "—"}</div>
                  </div>
                  <div>
                    <div className="font-display text-[8px] uppercase tracking-[0.18em] text-white/30">Length</div>
                    <div className="font-display text-sm font-semibold text-white/75">~{(getTrackData(trackId).length / 1000).toFixed(2)} km</div>
                  </div>
                </div>
              </div>
              <p className="max-w-[240px] text-[10px] leading-snug text-white/35">{track.blurb}</p>
            </div>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-3 lg:w-[330px]">
            <div className="panel panel-glow clip-corner p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-white/40">Machine</span>
                <button onClick={onGarage} className="font-display text-[9px] uppercase tracking-[0.16em] text-accent hover:text-white">
                  Garage →
                </button>
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {owned.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCarId(c.id)}
                    className={cn(
                      "flex shrink-0 items-center gap-1.5 border px-2 py-1.5 transition-colors",
                      carId === c.id ? "border-accent/60 bg-accent/10" : "border-white/10 bg-black/30 hover:border-white/25"
                    )}
                  >
                    <span className="h-3.5 w-5 rounded-[1px]" style={{ background: c.color }} />
                    <span className="font-display text-[10px] font-bold uppercase tracking-wider text-white/80">{c.name}</span>
                  </button>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2">
                <div className="font-display text-xs font-bold uppercase tracking-wider text-white">{getCar(carId).name}</div>
                <div className="font-display text-[10px] text-white/40">
                  {getCar(carId).topSpeed} km/h · {getCar(carId).power} hp
                </div>
              </div>
            </div>

            <div className="panel panel-glow clip-corner space-y-3 p-3">
              <div>
                <div className="mb-1 font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-white/40">Laps</div>
                <Segmented
                  options={[
                    { label: "2", value: 2 },
                    { label: "3", value: 3 },
                    { label: "5", value: 5 },
                  ]}
                  value={laps}
                  onChange={setLaps}
                />
              </div>
              {!solo && (
                <>
                  <div>
                    <div className="mb-1 font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-white/40">Rivals</div>
                    <Segmented
                      options={[
                        { label: "3", value: 3 },
                        { label: "5", value: 5 },
                        { label: "7", value: 7 },
                      ]}
                      value={opponents}
                      onChange={setOpponents}
                    />
                  </div>
                  <div>
                    <div className="mb-1 font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-white/40">AI difficulty</div>
                    <Segmented
                      options={[
                        { label: "Rookie", value: 0.66 },
                        { label: "Pro", value: 0.84 },
                        { label: "Elite", value: 1.04 },
                      ]}
                      value={difficulty}
                      onChange={setDifficulty}
                    />
                  </div>
                </>
              )}
              {solo && (
                <div className="border border-white/10 bg-black/30 p-2 text-[10px] leading-relaxed text-white/40">
                  {mode === "timetrial"
                    ? "Solo run. Three laps against the clock — your best lap is saved to this circuit."
                    : "Solo run. Two laps of pure slide — drift score is everything."}
                </div>
              )}
              <Btn
                variant="primary"
                size="lg"
                icon={meta.icon}
                className="w-full"
                onClick={() =>
                  onStart({
                    trackId,
                    carId,
                    mode,
                    laps,
                    opponents: solo ? 0 : opponents,
                    difficulty,
                  })
                }
              >
                Start race
              </Btn>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
