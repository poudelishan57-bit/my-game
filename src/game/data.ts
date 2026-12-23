export type ModelKind = "gt" | "super" | "hyper";
export type ThemeId = "coast" | "desert" | "city" | "forest";

export interface CarSpec {
  id: string;
  name: string;
  brand: string;
  klass: string;
  model: ModelKind;
  color: string;
  accent: string;
  topSpeed: number; // km/h
  accel: number; // m/s^2
  grip: number;
  handling: number;
  brake: number;
  price: number;
  level: number;
  power: number;
  weight: number;
  drivetrain: string;
  blurb: string;
}

export const CARS: CarSpec[] = [
  {
    id: "vortex",
    name: "Vortex GT",
    brand: "APEX MOTORS",
    klass: "GT",
    model: "gt",
    color: "#1f6bff",
    accent: "#7df9ff",
    topSpeed: 248,
    accel: 7.0,
    grip: 1.0,
    handling: 1.0,
    brake: 26,
    price: 0,
    level: 1,
    power: 420,
    weight: 1420,
    drivetrain: "AWD",
    blurb: "The factory team's homologation special. Balanced, forgiving and fast enough to teach you the racing line.",
  },
  {
    id: "nyx",
    name: "Nyx R",
    brand: "VANTA WORKS",
    klass: "S",
    model: "super",
    color: "#b8ff3d",
    accent: "#eaff9c",
    topSpeed: 290,
    accel: 8.3,
    grip: 1.06,
    handling: 1.03,
    brake: 28,
    price: 12000,
    level: 2,
    power: 540,
    weight: 1310,
    drivetrain: "RWD",
    blurb: "A featherweight track weapon with a screaming flat-six. Rewards precise throttle on corner exit.",
  },
  {
    id: "crimson",
    name: "Crimson V12",
    brand: "ROSSO CORSE",
    klass: "S+",
    model: "super",
    color: "#e0132f",
    accent: "#ff8a9b",
    topSpeed: 320,
    accel: 9.1,
    grip: 1.0,
    handling: 0.99,
    brake: 30,
    price: 26000,
    level: 3,
    power: 640,
    weight: 1280,
    drivetrain: "RWD",
    blurb: "Naturally aspirated theatre. Enormous power, a lively rear axle and one of the great engine notes.",
  },
  {
    id: "phantom",
    name: "Phantom X",
    brand: "AETHER DYNAMICS",
    klass: "XX",
    model: "hyper",
    color: "#dfe9f5",
    accent: "#7ce7ff",
    topSpeed: 354,
    accel: 10.1,
    grip: 1.14,
    handling: 1.08,
    brake: 32,
    price: 48000,
    level: 5,
    power: 780,
    weight: 1190,
    drivetrain: "AWD",
    blurb: "Active aero and torque-vectoring all-wheel drive. Devastatingly quick and unbelievably stable.",
  },
  {
    id: "aurum",
    name: "Aurum S",
    brand: "MAISON AURUM",
    klass: "XX+",
    model: "hyper",
    color: "#f0b93a",
    accent: "#fff3c4",
    topSpeed: 374,
    accel: 10.7,
    grip: 1.1,
    handling: 1.06,
    brake: 33,
    price: 80000,
    level: 7,
    power: 860,
    weight: 1250,
    drivetrain: "RWD",
    blurb: "Hand-built grand tourer with a twin-turbo V8. Long-legged, luxurious and brutally quick.",
  },
  {
    id: "obsidian",
    name: "Obsidian One",
    brand: "NOCTIS",
    klass: "PROTOTYPE",
    model: "hyper",
    color: "#171c27",
    accent: "#5cf2ff",
    topSpeed: 402,
    accel: 11.5,
    grip: 1.2,
    handling: 1.15,
    brake: 35,
    price: 130000,
    level: 9,
    power: 980,
    weight: 1150,
    drivetrain: "AWD",
    blurb: "The prototype that broke the lap record. Carbon monocoque, hybrid V8 and absolutely no mercy.",
  },
];

export interface ThemePalette {
  skyTop: string;
  skyHorizon: string;
  sun: string;
  sunIntensity: number;
  fog: string;
  fogNear: number;
  fogFar: number;
  ground: string;
  groundAlt: string;
  accent: string;
  accent2: string;
  ambient: string;
  hemi: number;
  night: boolean;
}

export const THEMES: Record<ThemeId, ThemePalette> = {
  coast: {
    skyTop: "#03060f",
    skyHorizon: "#0e3a58",
    sun: "#a8e6ff",
    sunIntensity: 1.5,
    fog: "#08182a",
    fogNear: 110,
    fogFar: 640,
    ground: "#08120f",
    groundAlt: "#11211f",
    accent: "#5ce1ff",
    accent2: "#ff2d6f",
    ambient: "#3d6488",
    hemi: 0.8,
    night: true,
  },
  desert: {
    skyTop: "#231034",
    skyHorizon: "#ff8a4a",
    sun: "#ffd9a0",
    sunIntensity: 2.5,
    fog: "#7c4a42",
    fogNear: 150,
    fogFar: 720,
    ground: "#4a3526",
    groundAlt: "#5f4630",
    accent: "#ffb347",
    accent2: "#ff5a3c",
    ambient: "#8a5a44",
    hemi: 0.7,
    night: false,
  },
  city: {
    skyTop: "#04030c",
    skyHorizon: "#241a46",
    sun: "#b58cff",
    sunIntensity: 1.1,
    fog: "#0b0918",
    fogNear: 80,
    fogFar: 520,
    ground: "#090910",
    groundAlt: "#14121f",
    accent: "#ff3ea5",
    accent2: "#4de3ff",
    ambient: "#4a3a86",
    hemi: 0.62,
    night: true,
  },
  forest: {
    skyTop: "#16232c",
    skyHorizon: "#b9d3d6",
    sun: "#ffe9c9",
    sunIntensity: 2.0,
    fog: "#9db6b8",
    fogNear: 95,
    fogFar: 580,
    ground: "#1d2a1c",
    groundAlt: "#2b3a26",
    accent: "#8fe3a8",
    accent2: "#ffd166",
    ambient: "#6a8a86",
    hemi: 0.8,
    night: false,
  },
};

export interface TrackSpec {
  id: string;
  name: string;
  location: string;
  theme: ThemeId;
  width: number;
  laps: number;
  scale: number;
  difficulty: number;
  points: [number, number, number][];
  blurb: string;
}

export const TRACKS: TrackSpec[] = [
  {
    id: "aurora",
    name: "Aurora Bay",
    location: "Coastal Circuit · Night",
    theme: "coast",
    width: 18,
    laps: 3,
    scale: 205,
    difficulty: 1,
    blurb: "Fast, flowing sweepers carved into the cliffs above the bay. Wide lines, huge commitment.",
    points: [
      [0, 1.0, 0], [24, 1.14, 0.6], [48, 1.08, 1.1], [72, 0.86, 1.3], [96, 0.74, 1.0],
      [120, 0.88, 0.4], [144, 1.12, 0], [168, 1.02, -0.3], [192, 0.84, -0.5], [216, 0.8, -0.2],
      [240, 0.96, 0.2], [264, 1.16, 0.6], [288, 1.1, 0.8], [312, 0.92, 0.6], [336, 0.86, 0.3],
    ],
  },
  {
    id: "cinder",
    name: "Cinder Ridge",
    location: "High Desert · Sunset",
    theme: "desert",
    width: 17,
    laps: 3,
    scale: 238,
    difficulty: 2,
    blurb: "A sun-baked mountain pass with a blind crest, a long right-hander and a savage hairpin.",
    points: [
      [0, 1.05, 0], [20, 1.2, 0.5], [40, 1.1, 1.2], [62, 0.92, 1.8], [84, 0.7, 2.0],
      [104, 0.62, 1.6], [124, 0.78, 0.9], [146, 1.0, 0.3], [170, 1.18, 0], [194, 1.05, -0.4],
      [218, 0.8, -0.6], [242, 0.68, -0.3], [266, 0.86, 0.2], [290, 1.12, 0.6], [314, 1.16, 0.7],
      [338, 1.02, 0.3],
    ],
  },
  {
    id: "neon",
    name: "Neon District",
    location: "City Street Circuit · Night",
    theme: "city",
    width: 15,
    laps: 3,
    scale: 182,
    difficulty: 3,
    blurb: "Concrete walls, tight chicanes and zero margin. The hardest circuit on the calendar.",
    points: [
      [0, 1.0, 0], [18, 1.14, 0], [36, 0.95, 0], [54, 0.8, 0], [72, 0.88, 0], [90, 1.12, 0],
      [108, 1.03, 0], [126, 0.82, 0], [144, 0.74, 0], [162, 0.9, 0], [180, 1.12, 0],
      [198, 1.04, 0], [216, 0.84, 0], [234, 0.76, 0], [252, 0.94, 0], [270, 1.16, 0],
      [288, 1.06, 0], [306, 0.86, 0], [324, 0.8, 0], [342, 0.9, 0],
    ],
  },
  {
    id: "evergreen",
    name: "Evergreen Pass",
    location: "Alpine Forest · Dawn",
    theme: "forest",
    width: 17,
    laps: 4,
    scale: 252,
    difficulty: 4,
    blurb: "Elevation changes, misty straights and downhill braking zones. Where champions are made.",
    points: [
      [0, 1.0, 0], [26, 1.16, 1.5], [52, 1.06, 3.2], [78, 0.86, 4.6], [104, 0.74, 5.4],
      [130, 0.9, 4.4], [156, 1.12, 2.6], [182, 1.04, 1.0], [208, 0.84, 0], [234, 0.78, 0.8],
      [260, 0.96, 2.0], [286, 1.18, 3.2], [312, 1.08, 3.0], [338, 0.9, 1.4],
    ],
  },
];

export interface CareerEvent {
  id: string;
  name: string;
  trackId: string;
  laps: number;
  opponents: number;
  difficulty: number;
  reward: number;
  xp: number;
  minLevel: number;
  blurb: string;
}

export const CAREER: CareerEvent[] = [
  { id: "e1", name: "Rookie Induction", trackId: "aurora", laps: 2, opponents: 3, difficulty: 0.62, reward: 4000, xp: 120, minLevel: 1, blurb: "Learn the racing line. Keep it clean and finish on the podium." },
  { id: "e2", name: "Bay Sprint", trackId: "aurora", laps: 3, opponents: 4, difficulty: 0.72, reward: 6500, xp: 180, minLevel: 1, blurb: "The bay regulars want a word. Defend the inside line." },
  { id: "e3", name: "Dust Devil", trackId: "cinder", laps: 3, opponents: 5, difficulty: 0.8, reward: 9000, xp: 260, minLevel: 2, blurb: "Heat, dust and a blind crest. Brake earlier than you think." },
  { id: "e4", name: "Ridge Runner", trackId: "cinder", laps: 4, opponents: 5, difficulty: 0.9, reward: 13000, xp: 340, minLevel: 3, blurb: "A longer race rewards tyre management and late braking." },
  { id: "e5", name: "Neon Opener", trackId: "neon", laps: 3, opponents: 6, difficulty: 0.95, reward: 17000, xp: 420, minLevel: 4, blurb: "First night race. Walls are close and the grid is ruthless." },
  { id: "e6", name: "City Circuit", trackId: "neon", laps: 4, opponents: 6, difficulty: 1.02, reward: 23000, xp: 520, minLevel: 5, blurb: "The district championship. No room for error." },
  { id: "e7", name: "Forest Ascent", trackId: "evergreen", laps: 4, opponents: 7, difficulty: 1.08, reward: 30000, xp: 640, minLevel: 6, blurb: "Mist on the straights, ice in the shadows. Master the elevation." },
  { id: "e8", name: "Apex Championship", trackId: "evergreen", laps: 5, opponents: 7, difficulty: 1.16, reward: 48000, xp: 900, minLevel: 8, blurb: "The title decider. Everything you have, all of it." },
];

export const getCar = (id: string): CarSpec => CARS.find((c) => c.id === id) ?? CARS[0];
export const getTrack = (id: string): TrackSpec => TRACKS.find((t) => t.id === id) ?? TRACKS[0];
export const getEvent = (id: string): CareerEvent | undefined => CAREER.find((e) => e.id === id);

export function formatTime(seconds: number, withMs = true): string {
  if (!isFinite(seconds) || seconds <= 0) return withMs ? "0:00.000" : "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);
  return withMs
    ? `${m}:${s.toString().padStart(2, "0")}.${ms.toString().padStart(3, "0")}`
    : `${m}:${s.toString().padStart(2, "0")}`;
}

export function formatMoney(n: number): string {
  return n.toLocaleString("en-US");
}

export function levelFromXp(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(Math.max(0, xp) / 60)) + 1);
}

export function xpForLevel(level: number): number {
  return Math.pow(level - 1, 2) * 60;
}
