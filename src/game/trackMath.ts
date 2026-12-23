import * as THREE from "three";
import { TRACKS, type TrackSpec } from "./data";

export interface TrackSample {
  p: THREE.Vector3;
  t: THREE.Vector3;
  r: THREE.Vector3;
  dist: number;
  curv: number;
  maxSpeed: number;
}

export interface MapProjection {
  ox: number;
  oy: number;
  s: number;
  minX: number;
  minZ: number;
}

export interface TrackData {
  spec: TrackSpec;
  curve: THREE.CatmullRomCurve3;
  samples: TrackSample[];
  count: number;
  length: number;
  segment: number;
  halfWidth: number;
  svg: string;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  map: MapProjection;
}

const cache = new Map<string, TrackData>();

export function projectToMap(track: TrackData, p: THREE.Vector3) {
  return {
    x: track.map.ox + (p.x - track.map.minX) * track.map.s,
    y: track.map.oy + (p.z - track.map.minZ) * track.map.s,
  };
}

function buildSvg(samples: TrackSample[]) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  const stride = Math.max(1, Math.floor(samples.length / 90));
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < samples.length; i += stride) {
    const p = samples[i].p;
    pts.push(p);
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
  }
  const w = Math.max(maxX - minX, 1);
  const h = Math.max(maxZ - minZ, 1);
  const pad = 8;
  const size = 100 - pad * 2;
  const s = Math.min(size / w, size / h);
  const ox = pad + (size - w * s) / 2;
  const oy = pad + (size - h * s) / 2;
  const d = pts
    .map((p, i) => `${i === 0 ? "M" : "L"}${(ox + (p.x - minX) * s).toFixed(2)},${(oy + (p.z - minZ) * s).toFixed(2)}`)
    .join(" ");
  return { d: `${d} Z`, bounds: { minX, maxX, minZ, maxZ }, map: { ox, oy, s, minX, minZ } };
}

export function getTrackData(id: string): TrackData {
  const hit = cache.get(id);
  if (hit) return hit;
  const spec = TRACKS.find((t) => t.id === id) ?? TRACKS[0];
  const cps = spec.points.map(([a, rad, y]) => {
    const ang = (a * Math.PI) / 180;
    const r = rad * spec.scale;
    return new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r);
  });
  const curve = new THREE.CatmullRomCurve3(cps, true, "catmullrom", 0.5);
  const count = 900;
  const length = curve.getLength();
  const segment = length / count;
  const samples: TrackSample[] = [];
  for (let i = 0; i < count; i++) {
    const u = i / count;
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u).normalize();
    const r = new THREE.Vector3(t.z, 0, -t.x).normalize();
    samples.push({ p, t, r, dist: i * segment, curv: 0, maxSpeed: 0 });
  }
  // curvature
  for (let i = 0; i < count; i++) {
    const a = samples[i].t;
    const b = samples[(i + 1) % count].t;
    const dot = THREE.MathUtils.clamp(a.dot(b), -1, 1);
    const ang = Math.acos(dot);
    samples[i].curv = ang / Math.max(segment, 0.001);
  }
  // smooth curvature
  const smooth = samples.map((_, i) => {
    let sum = 0, w = 0;
    for (let k = -3; k <= 3; k++) {
      const weight = 4 - Math.abs(k);
      sum += samples[(i + k + count) % count].curv * weight;
      w += weight;
    }
    return sum / w;
  });
  samples.forEach((s, i) => (s.curv = smooth[i]));

  // speed profile (racing line speed cap)
  const latAcc = 21;
  const decel = 15;
  const cap = 118;
  const speeds = samples.map((s) => Math.min(cap, Math.sqrt(latAcc / Math.max(s.curv, 1e-4))));
  for (let pass = 0; pass < 3; pass++) {
    for (let i = count - 1; i >= 0; i--) {
      const next = speeds[(i + 1) % count];
      speeds[i] = Math.min(speeds[i], Math.sqrt(next * next + 2 * decel * segment));
    }
  }
  samples.forEach((s, i) => (s.maxSpeed = speeds[i]));

  const svgInfo = buildSvg(samples);
  const data: TrackData = {
    spec,
    curve,
    samples,
    count,
    length,
    segment,
    halfWidth: spec.width / 2,
    svg: svgInfo.d,
    bounds: svgInfo.bounds,
    map: svgInfo.map,
  };
  cache.set(id, data);
  return data;
}

export function nearestIndex(track: TrackData, from: number, pos: THREE.Vector3, windowBack = 24, windowFwd = 70) {
  const n = track.count;
  let best = from;
  let bestD = Infinity;
  for (let k = -windowBack; k <= windowFwd; k++) {
    const idx = ((from + k) % n + n) % n;
    const d = track.samples[idx].p.distanceToSquared(pos);
    if (d < bestD) {
      bestD = d;
      best = idx;
    }
  }
  return best;
}

export function sampleLateral(track: TrackData, index: number, pos: THREE.Vector3): number {
  const s = track.samples[index];
  const dx = pos.x - s.p.x;
  const dz = pos.z - s.p.z;
  return dx * s.r.x + dz * s.r.z;
}

export function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/** Normalised SVG polyline path for the minimap (0..100 box). */
export function minimapPath(id: string): string {
  return getTrackData(id).svg;
}
