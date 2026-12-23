import { CARS, CAREER, getCar, getTrack, levelFromXp, type CareerEvent } from "./data";
import type { CameraMode, RaceResult } from "./engine";
import type { Quality } from "./trackFactory";

export interface Settings {
  quality: Quality;
  camera: CameraMode;
  muted: boolean;
  touch: boolean;
}

export interface Profile {
  credits: number;
  xp: number;
  ownedCars: string[];
  completed: string[];
  bestScores: Record<string, number>;
  bestLaps: Record<string, number>;
  settings: Settings;
}

const KEY = "apex-velocity-profile-v1";

export function defaultProfile(): Profile {
  return {
    credits: 24000,
    xp: 0,
    ownedCars: ["vortex"],
    completed: [],
    bestScores: {},
    bestLaps: {},
    settings: { quality: "high", camera: "chase", muted: false, touch: false },
  };
}

export function loadProfile(): Profile {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultProfile();
    const parsed = JSON.parse(raw) as Partial<Profile>;
    const base = defaultProfile();
    return {
      ...base,
      ...parsed,
      ownedCars: Array.isArray(parsed.ownedCars) && parsed.ownedCars.length ? parsed.ownedCars : base.ownedCars,
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
      bestScores: parsed.bestScores ?? {},
      bestLaps: parsed.bestLaps ?? {},
      settings: { ...base.settings, ...(parsed.settings ?? {}) },
    };
  } catch {
    return defaultProfile();
  }
}

export function saveProfile(p: Profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}

export function resetProfile(): Profile {
  const p = defaultProfile();
  saveProfile(p);
  return p;
}

export function levelOf(p: Profile): number {
  return levelFromXp(p.xp);
}

export function applyResult(profile: Profile, result: RaceResult): Profile {
  const next: Profile = {
    ...profile,
    credits: Math.max(0, profile.credits + result.credits),
    xp: Math.max(0, profile.xp + result.xp),
    completed: [...profile.completed],
    bestScores: { ...profile.bestScores },
    bestLaps: { ...profile.bestLaps },
  };
  if (result.eventId && result.position <= 3 && !next.completed.includes(result.eventId)) {
    next.completed.push(result.eventId);
  }
  const prevScore = next.bestScores[result.trackId] ?? 0;
  if (result.score > prevScore) next.bestScores[result.trackId] = result.score;
  if (result.bestLap > 0) {
    const prevLap = next.bestLaps[result.trackId] ?? Infinity;
    if (result.bestLap < prevLap) next.bestLaps[result.trackId] = result.bestLap;
  }
  return next;
}

export type EventStatus = "locked" | "available" | "completed";

export function eventStatus(profile: Profile, event: CareerEvent, index: number): EventStatus {
  if (profile.completed.includes(event.id)) return "completed";
  const level = levelOf(profile);
  const prevDone = index === 0 || profile.completed.includes(CAREER[index - 1].id);
  if (!prevDone || level < event.minLevel) return "locked";
  return "available";
}

export function lockReason(profile: Profile, event: CareerEvent, index: number): string {
  const level = levelOf(profile);
  if (index > 0 && !profile.completed.includes(CAREER[index - 1].id)) return "Clear the previous event";
  if (level < event.minLevel) return `Requires level ${event.minLevel}`;
  return "Locked";
}

export function canAfford(profile: Profile, carId: string): boolean {
  const car = getCar(carId);
  return profile.credits >= car.price;
}

export function ownsCar(profile: Profile, carId: string): boolean {
  return profile.ownedCars.includes(carId);
}

export function careerProgress(profile: Profile): number {
  return profile.completed.length / CAREER.length;
}

export function nextCar(profile: Profile) {
  return CARS.find((c) => !profile.ownedCars.includes(c.id)) ?? null;
}

export function carUnlocked(profile: Profile, carId: string): boolean {
  const car = getCar(carId);
  return levelOf(profile) >= car.level;
}

export function trackRecord(profile: Profile, trackId: string) {
  return {
    best: profile.bestLaps[trackId],
    score: profile.bestScores[trackId],
    name: getTrack(trackId).name,
  };
}
