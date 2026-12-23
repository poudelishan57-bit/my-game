import * as THREE from "three";
import { THEMES, type ThemePalette, type TrackSpec } from "./data";
import type { TrackData } from "./trackMath";

export interface WorldBuild {
  group: THREE.Group;
  sun: THREE.DirectionalLight;
  sunDir: THREE.Vector3;
  theme: ThemePalette;
  dispose: () => void;
}

export type Quality = "low" | "medium" | "high";

/* ------------------------------------------------------------------ textures */

function canvas2d(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d")! };
}

function finishTex(c: HTMLCanvasElement, aniso = 8) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

export function makeAsphaltTexture() {
  const { c, ctx } = canvas2d(512, 512);
  ctx.fillStyle = "#24272c";
  ctx.fillRect(0, 0, 512, 512);
  // aggregate
  for (let i = 0; i < 26000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = Math.random();
    ctx.fillStyle = v > 0.55 ? `rgba(120,126,136,${0.05 + Math.random() * 0.16})` : `rgba(8,9,12,${0.05 + Math.random() * 0.2})`;
    const s = Math.random() * 2.4 + 0.5;
    ctx.fillRect(x, y, s, s);
  }
  // tar patches
  for (let i = 0; i < 26; i++) {
    ctx.save();
    ctx.translate(Math.random() * 512, Math.random() * 512);
    ctx.rotate(Math.random() * Math.PI);
    ctx.fillStyle = `rgba(14,15,18,${0.12 + Math.random() * 0.16})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 20 + Math.random() * 90, 6 + Math.random() * 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // long wear streaks
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(0,0,0,${0.02 + Math.random() * 0.05})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 3, 60 + Math.random() * 300);
  }
  return finishTex(c, 16);
}

function makeKerbTexture() {
  const { c, ctx } = canvas2d(64, 256);
  ctx.fillStyle = "#d8dde4";
  ctx.fillRect(0, 0, 64, 256);
  ctx.fillStyle = "#c8202f";
  ctx.fillRect(0, 0, 64, 128);
  // grime
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = `rgba(20,22,26,${Math.random() * 0.16})`;
    ctx.fillRect(Math.random() * 64, Math.random() * 256, Math.random() * 5, Math.random() * 5);
  }
  return finishTex(c);
}

function makeGroundTexture(theme: ThemePalette) {
  const { c, ctx } = canvas2d(512, 512);
  ctx.fillStyle = theme.ground;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const a = 0.02 + Math.random() * 0.1;
    ctx.fillStyle = Math.random() > 0.5 ? theme.groundAlt : "#000000";
    ctx.globalAlpha = a;
    const s = 1 + Math.random() * 6;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, s, s);
  }
  ctx.globalAlpha = 1;
  return finishTex(c, 8);
}

function makeWindowTexture(accent: string) {
  const { c, ctx } = canvas2d(128, 256);
  ctx.fillStyle = "#05060a";
  ctx.fillRect(0, 0, 128, 256);
  const cols = 8;
  const rows = 22;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const lit = Math.random();
      if (lit > 0.45) {
        const warm = Math.random() > 0.5;
        ctx.fillStyle = warm ? `rgba(255,214,160,${0.35 + Math.random() * 0.6})` : `rgba(160,225,255,${0.3 + Math.random() * 0.6})`;
        if (Math.random() > 0.86) ctx.fillStyle = accent;
        ctx.fillRect(x * 16 + 3, y * 11.6 + 3, 10, 6);
      }
    }
  }
  return finishTex(c);
}

function makeCheckerTexture() {
  const { c, ctx } = canvas2d(256, 64);
  const n = 16;
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < n; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#f2f5f8" : "#101216";
      ctx.fillRect((x * 256) / n, (y * 64) / 2, 256 / n, 32);
    }
  }
  return finishTex(c);
}

function makeBannerTexture(name: string, accent: string) {
  const { c, ctx } = canvas2d(1024, 256);
  const g = ctx.createLinearGradient(0, 0, 1024, 0);
  g.addColorStop(0, "#080b12");
  g.addColorStop(0.5, "#101722");
  g.addColorStop(1, "#080b12");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 1000, 232);
  ctx.fillStyle = accent;
  ctx.fillRect(12, 12, 1000, 8);
  ctx.fillRect(12, 236, 1000, 8);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 92px Rajdhani, Arial Black, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(name.toUpperCase(), 512, 112);
  ctx.fillStyle = accent;
  ctx.font = "600 34px Rajdhani, Arial, sans-serif";
  ctx.fillText("A P E X   V E L O C I T Y   C H A M P I O N S H I P", 512, 192);
  return finishTex(c);
}

function makeBoardTexture(label: string, accent: string) {
  const { c, ctx } = canvas2d(512, 192);
  const g = ctx.createLinearGradient(0, 0, 512, 192);
  g.addColorStop(0, "#0a0d14");
  g.addColorStop(1, "#141a26");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 192);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 12);
  ctx.fillRect(0, 180, 512, 12);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 84px Rajdhani, Arial Black, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 100);
  return finishTex(c);
}

/* ------------------------------------------------------------------ geometry */

function stripGeometry(track: TrackData, inner: number, outer: number, yOff: number, vScale: number, uScale = 1) {
  const n = track.count;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const s = track.samples[i % n];
    const dist = i === n ? track.length : s.dist;
    const v = dist * vScale;
    const ax = s.p.x + s.r.x * inner;
    const az = s.p.z + s.r.z * inner;
    const bx = s.p.x + s.r.x * outer;
    const bz = s.p.z + s.r.z * outer;
    pos.push(ax, s.p.y + yOff, az, bx, s.p.y + yOff, bz);
    uv.push(0, v, uScale, v);
    if (i < n) {
      const A = i * 2;
      const B = i * 2 + 1;
      const C = i * 2 + 2;
      const D = i * 2 + 3;
      idx.push(A, C, B, B, C, D);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function wallGeometry(track: TrackData, offset: number, height: number, vScale: number, baseY = 0.02) {
  const n = track.count;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const s = track.samples[i % n];
    const dist = i === n ? track.length : s.dist;
    const v = dist * vScale;
    const x = s.p.x + s.r.x * offset;
    const z = s.p.z + s.r.z * offset;
    pos.push(x, s.p.y + baseY, z, x, s.p.y + baseY + height, z);
    uv.push(0, v, 1, v);
    if (i < n) {
      const A = i * 2;
      const B = i * 2 + 1;
      const C = i * 2 + 2;
      const D = i * 2 + 3;
      idx.push(A, C, B, B, C, D);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const SUN_DIRS: Record<string, [number, number, number]> = {
  coast: [-0.45, 0.42, -0.78],
  desert: [0.78, 0.2, -0.6],
  city: [-0.35, 0.55, 0.75],
  forest: [0.55, 0.38, -0.72],
};

/* ------------------------------------------------------------------ world */

export function buildWorld(track: TrackData, scene: THREE.Scene, quality: Quality): WorldBuild {
  const spec: TrackSpec = track.spec;
  const theme = THEMES[spec.theme];
  const hw = track.halfWidth;
  const group = new THREE.Group();
  const disposables: (THREE.BufferGeometry | THREE.Material | THREE.Texture)[] = [];
  const trackD = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(x: T): T => {
    disposables.push(x);
    return x;
  };

  let seed = 987654321;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  scene.fog = new THREE.Fog(new THREE.Color(theme.fog), theme.fogNear, theme.fogFar);
  scene.environmentIntensity = 0.85;

  /* sky */
  const sunDir = new THREE.Vector3(...(SUN_DIRS[spec.theme] ?? [0.5, 0.4, -0.7])).normalize();
  const skyMat = trackD(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        topColor: { value: new THREE.Color(theme.skyTop) },
        horizonColor: { value: new THREE.Color(theme.skyHorizon) },
        sunColor: { value: new THREE.Color(theme.sun) },
        sunDir: { value: sunDir.clone() },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 sunColor;
        uniform vec3 sunDir;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -0.2, 1.0);
          vec3 col = mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), 0.55));
          float sd = max(dot(d, normalize(sunDir)), 0.0);
          col += sunColor * pow(sd, 420.0) * 4.0;
          col += sunColor * pow(sd, 9.0) * 0.22;
          float haze = smoothstep(0.16, -0.06, d.y);
          col = mix(col, horizonColor, haze * 0.55);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    })
  );
  const sky = new THREE.Mesh(trackD(new THREE.SphereGeometry(1400, 32, 20)), skyMat);
  sky.frustumCulled = false;
  group.add(sky);

  /* ground */
  const groundTex = trackD(makeGroundTexture(theme));
  groundTex.repeat.set(60, 60);
  const groundMat = trackD(
    new THREE.MeshStandardMaterial({
      map: groundTex,
      color: 0xffffff,
      roughness: 0.96,
      metalness: 0.02,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    })
  );
  const ground = new THREE.Mesh(trackD(stripGeometry(track, -(hw + 110), hw + 110, -0.12, 0.05, 24)), groundMat);
  ground.receiveShadow = true;
  group.add(ground);

  const baseMat = trackD(new THREE.MeshStandardMaterial({ color: new THREE.Color(theme.ground).multiplyScalar(0.7), roughness: 1 }));
  const base = new THREE.Mesh(trackD(new THREE.PlaneGeometry(4000, 4000)), baseMat);
  base.rotation.x = -Math.PI / 2;
  base.position.y = -4;
  group.add(base);

  /* road */
  const asphalt = trackD(makeAsphaltTexture());
  asphalt.repeat.set(1.4, 1);
  const roadMat = trackD(
    new THREE.MeshStandardMaterial({
      map: asphalt,
      color: 0xbfc4cc,
      roughness: 0.78,
      metalness: 0.18,
      envMapIntensity: 0.55,
    })
  );
  const road = new THREE.Mesh(trackD(stripGeometry(track, -hw, hw, 0.01, 0.085, 2.2)), roadMat);
  road.receiveShadow = true;
  group.add(road);

  /* kerbs */
  const kerbTex = trackD(makeKerbTexture());
  const kerbMat = trackD(new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.6, metalness: 0.05 }));
  for (const s of [1, -1]) {
    const kerb = new THREE.Mesh(trackD(stripGeometry(track, s * hw, s * (hw + 1.5), 0.03, 0.7)), kerbMat);
    kerb.receiveShadow = true;
    group.add(kerb);
    const line = new THREE.Mesh(
      trackD(stripGeometry(track, s * (hw - 0.5), s * (hw - 0.12), 0.025, 0.05)),
      trackD(new THREE.MeshStandardMaterial({ color: 0xe9eef4, roughness: 0.5, metalness: 0.1, emissive: 0x1a2028 }))
    );
    group.add(line);
  }

  /* start / finish line */
  const checker = trackD(makeCheckerTexture());
  const s0 = track.samples[0];
  const lineMesh = new THREE.Mesh(
    trackD(new THREE.PlaneGeometry(hw * 2, 3.2)),
    trackD(new THREE.MeshStandardMaterial({ map: checker, roughness: 0.6, metalness: 0.05 }))
  );
  lineMesh.rotation.x = -Math.PI / 2;
  lineMesh.rotation.z = Math.atan2(s0.t.x, s0.t.z);
  lineMesh.position.set(s0.p.x, s0.p.y + 0.035, s0.p.z);
  group.add(lineMesh);

  /* barriers */
  const barrierColor = spec.theme === "city" ? 0x1a1c26 : spec.theme === "desert" ? 0x6a5a48 : 0x2a3038;
  const barrierMat = trackD(
    new THREE.MeshStandardMaterial({
      color: barrierColor,
      roughness: spec.theme === "city" ? 0.45 : 0.8,
      metalness: spec.theme === "city" ? 0.4 : 0.25,
      side: THREE.DoubleSide,
    })
  );
  const glowMat = trackD(
    new THREE.MeshBasicMaterial({ color: new THREE.Color(theme.accent), toneMapped: false, side: THREE.DoubleSide })
  );
  for (const s of [1, -1]) {
    const wall = new THREE.Mesh(trackD(wallGeometry(track, s * (hw + 3.2), spec.theme === "city" ? 1.5 : 1.0, 0.09)), barrierMat);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
    const strip = new THREE.Mesh(trackD(wallGeometry(track, s * (hw + 3.2), 0.09, 0.09, spec.theme === "city" ? 1.4 : 0.9)), glowMat);
    group.add(strip);
  }

  /* start gantry */
  const gantry = new THREE.Group();
  const postMat = trackD(new THREE.MeshStandardMaterial({ color: 0x171b22, metalness: 0.8, roughness: 0.35 }));
  const postGeo = trackD(new THREE.BoxGeometry(0.6, 7.2, 0.6));
  for (const s of [1, -1]) {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(s0.p.x + s0.r.x * s * (hw + 2.6), s0.p.y + 3.6, s0.p.z + s0.r.z * s * (hw + 2.6));
    post.castShadow = true;
    gantry.add(post);
  }
  const beamYaw = Math.atan2(s0.t.x, s0.t.z);
  const beam = new THREE.Mesh(trackD(new THREE.BoxGeometry(hw * 2 + 5.6, 0.8, 0.9)), postMat);
  beam.position.set(s0.p.x, s0.p.y + 7.0, s0.p.z);
  beam.rotation.y = beamYaw;
  beam.castShadow = true;
  gantry.add(beam);
  const bannerMat = trackD(
    new THREE.MeshBasicMaterial({ map: trackD(makeBannerTexture(spec.name, theme.accent)), toneMapped: false, side: THREE.DoubleSide })
  );
  const banner = new THREE.Mesh(trackD(new THREE.PlaneGeometry(hw * 2 + 4.4, 2.1)), bannerMat);
  banner.position.set(s0.p.x - s0.t.x * 0.5, s0.p.y + 5.6, s0.p.z - s0.t.z * 0.5);
  banner.rotation.y = Math.atan2(-s0.t.x, -s0.t.z);
  gantry.add(banner);
  const beamGlow = new THREE.Mesh(trackD(new THREE.BoxGeometry(hw * 2 + 5.4, 0.09, 0.12)), glowMat);
  beamGlow.position.set(s0.p.x, s0.p.y + 6.55, s0.p.z);
  beamGlow.rotation.y = beamYaw;
  gantry.add(beamGlow);
  group.add(gantry);

  /* trackside advertising */
  const boardLabels = ["APEX", "NOCTIS", "VANTA", "AETHER", "ROSSO", "AURUM"];
  const boardMats = boardLabels.map((label, i) =>
    trackD(
      new THREE.MeshBasicMaterial({
        map: trackD(makeBoardTexture(label, i % 2 === 0 ? theme.accent : theme.accent2)),
        toneMapped: false,
        side: THREE.DoubleSide,
      })
    )
  );
  const boardGeo = trackD(new THREE.PlaneGeometry(7, 2.6));
  const step = Math.floor(track.count / 16);
  for (let i = 0; i < track.count; i += step) {
    const s = track.samples[i];
    const side = i % 2 === 0 ? 1 : -1;
    const off = side * (hw + 4.4);
    const board = new THREE.Mesh(boardGeo, boardMats[Math.floor(rnd() * boardMats.length)]);
    board.position.set(s.p.x + s.r.x * off, s.p.y + 1.5, s.p.z + s.r.z * off);
    board.rotation.y = Math.atan2(-s.r.x * side, -s.r.z * side);
    group.add(board);
  }

  /* instanced helper */
  const dummy = new THREE.Object3D();
  const makeInstanced = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    placements: { p: THREE.Vector3; s: THREE.Vector3; ry?: number; rx?: number }[],
    shadows = true
  ) => {
    const mesh = new THREE.InstancedMesh(geo, mat, placements.length);
    placements.forEach((pl, i) => {
      dummy.position.copy(pl.p);
      dummy.rotation.set(pl.rx ?? 0, pl.ry ?? 0, 0);
      dummy.scale.copy(pl.s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    mesh.frustumCulled = false;
    return mesh;
  };

  const sideOffset = (min: number, max: number) => {
    const side = rnd() > 0.5 ? 1 : -1;
    return side * (hw + min + rnd() * (max - min));
  };
  const sampleAt = (i: number) => track.samples[((i % track.count) + track.count) % track.count];

  if (spec.theme === "forest") {
    const trunkGeo = trackD(new THREE.CylinderGeometry(0.22, 0.34, 3.4, 6));
    trunkGeo.translate(0, 1.7, 0);
    const leafGeo = trackD(new THREE.ConeGeometry(1.9, 6.2, 7));
    leafGeo.translate(0, 5.0, 0);
    const leaf2Geo = trackD(new THREE.ConeGeometry(1.35, 4.4, 7));
    leaf2Geo.translate(0, 7.6, 0);
    const trunkMat = trackD(new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.95 }));
    const leafMat = trackD(new THREE.MeshStandardMaterial({ color: 0x1d3320, roughness: 0.9 }));
    const leafMat2 = trackD(new THREE.MeshStandardMaterial({ color: 0x274329, roughness: 0.9 }));
    const trunks: any[] = [], leaves: any[] = [], leaves2: any[] = [];
    const count = quality === "low" ? 150 : 300;
    for (let i = 0; i < count; i++) {
      const s = sampleAt(Math.floor(rnd() * track.count));
      const off = sideOffset(10, 100);
      const scale = 0.7 + rnd() * 1.5;
      const p = new THREE.Vector3(s.p.x + s.r.x * off, s.p.y - 0.1, s.p.z + s.r.z * off);
      const ry = rnd() * Math.PI * 2;
      trunks.push({ p, s: new THREE.Vector3(scale, scale, scale), ry });
      leaves.push({ p, s: new THREE.Vector3(scale, scale * (0.85 + rnd() * 0.5), scale), ry });
      leaves2.push({ p, s: new THREE.Vector3(scale, scale * (0.8 + rnd() * 0.4), scale), ry: ry + 0.6 });
    }
    group.add(makeInstanced(trunkGeo, trunkMat, trunks));
    group.add(makeInstanced(leafGeo, leafMat, leaves));
    group.add(makeInstanced(leaf2Geo, leafMat2, leaves2));
  } else if (spec.theme === "city") {
    const winTex = trackD(makeWindowTexture(theme.accent));
    winTex.repeat.set(1, 1);
    const towerMat = trackD(
      new THREE.MeshStandardMaterial({
        color: 0x0d0f18,
        emissive: 0xffffff,
        emissiveMap: winTex,
        emissiveIntensity: 1.5,
        roughness: 0.5,
        metalness: 0.5,
      })
    );
    const towerGeo = trackD(new THREE.BoxGeometry(1, 1, 1));
    towerGeo.translate(0, 0.5, 0);
    const towers: any[] = [];
    const count = quality === "low" ? 70 : 130;
    for (let i = 0; i < count; i++) {
      const s = sampleAt(Math.floor(rnd() * track.count));
      const off = sideOffset(26, 130);
      const w = 12 + rnd() * 22;
      const h = 22 + rnd() * 95;
      const p = new THREE.Vector3(s.p.x + s.r.x * off, s.p.y - 0.2, s.p.z + s.r.z * off);
      towers.push({ p, s: new THREE.Vector3(w, h, w * (0.7 + rnd() * 0.6)), ry: Math.atan2(s.t.x, s.t.z) + (rnd() - 0.5) * 0.4 });
    }
    group.add(makeInstanced(towerGeo, towerMat, towers));

    // street lights
    const poleGeo = trackD(new THREE.CylinderGeometry(0.14, 0.18, 8, 6));
    poleGeo.translate(0, 4, 0);
    const headGeo = trackD(new THREE.BoxGeometry(2.6, 0.2, 0.5));
    const poleMat = trackD(new THREE.MeshStandardMaterial({ color: 0x1b1f28, metalness: 0.8, roughness: 0.4 }));
    const lampMat = trackD(new THREE.MeshBasicMaterial({ color: new THREE.Color(theme.accent2), toneMapped: false }));
    const poles: any[] = [], heads: any[] = [];
    for (let i = 0; i < track.count; i += 14) {
      const s = sampleAt(i);
      const side = i % 28 === 0 ? 1 : -1;
      const off = side * (hw + 4.2);
      const p = new THREE.Vector3(s.p.x + s.r.x * off, s.p.y, s.p.z + s.r.z * off);
      const ry = Math.atan2(s.t.x, s.t.z);
      poles.push({ p, s: new THREE.Vector3(1, 1, 1), ry });
      heads.push({
        p: new THREE.Vector3(p.x - s.r.x * side * 1.2, p.y + 8, p.z - s.r.z * side * 1.2),
        s: new THREE.Vector3(1, 1, 1),
        ry,
      });
    }
    group.add(makeInstanced(poleGeo, poleMat, poles));
    group.add(makeInstanced(headGeo, lampMat, heads, false));
  } else if (spec.theme === "desert") {
    const rockGeo = trackD(new THREE.DodecahedronGeometry(1, 0));
    const rockMat = trackD(new THREE.MeshStandardMaterial({ color: 0x6b4f39, roughness: 0.95, flatShading: true }));
    const rocks: any[] = [];
    for (let i = 0; i < (quality === "low" ? 70 : 140); i++) {
      const s = sampleAt(Math.floor(rnd() * track.count));
      const off = sideOffset(8, 110);
      const sc = 1.5 + rnd() * 7;
      rocks.push({
        p: new THREE.Vector3(s.p.x + s.r.x * off, s.p.y + sc * 0.25, s.p.z + s.r.z * off),
        s: new THREE.Vector3(sc, sc * (0.5 + rnd() * 0.9), sc * (0.7 + rnd() * 0.7)),
        ry: rnd() * Math.PI * 2,
      });
    }
    group.add(makeInstanced(rockGeo, rockMat, rocks));

    const cactusGeo = trackD(new THREE.CylinderGeometry(0.45, 0.55, 6, 7));
    cactusGeo.translate(0, 3, 0);
    const cactusMat = trackD(new THREE.MeshStandardMaterial({ color: 0x33502f, roughness: 0.9 }));
    const cacti: any[] = [];
    for (let i = 0; i < 60; i++) {
      const s = sampleAt(Math.floor(rnd() * track.count));
      const off = sideOffset(12, 80);
      const sc = 0.7 + rnd() * 0.9;
      cacti.push({ p: new THREE.Vector3(s.p.x + s.r.x * off, s.p.y, s.p.z + s.r.z * off), s: new THREE.Vector3(sc, sc, sc), ry: rnd() * 6 });
    }
    group.add(makeInstanced(cactusGeo, cactusMat, cacti));

    // mesas on the horizon
    const mesaGeo = trackD(new THREE.CylinderGeometry(1, 1.25, 1, 6));
    mesaGeo.translate(0, 0.5, 0);
    const mesaMat = trackD(new THREE.MeshStandardMaterial({ color: 0x8a5a44, roughness: 1, flatShading: true }));
    const mesas: any[] = [];
    for (let i = 0; i < 26; i++) {
      const ang = (i / 26) * Math.PI * 2 + rnd() * 0.2;
      const rad = 420 + rnd() * 260;
      const h = 40 + rnd() * 110;
      mesas.push({
        p: new THREE.Vector3(Math.cos(ang) * rad, -4, Math.sin(ang) * rad),
        s: new THREE.Vector3(60 + rnd() * 90, h, 60 + rnd() * 90),
        ry: rnd() * 6,
      });
    }
    group.add(makeInstanced(mesaGeo, mesaMat, mesas, false));
  } else {
    // coast: cypress trees + distant skyline + rocks
    const trunkGeo = trackD(new THREE.CylinderGeometry(0.2, 0.3, 2.6, 6));
    trunkGeo.translate(0, 1.3, 0);
    const leafGeo = trackD(new THREE.ConeGeometry(1.5, 7.5, 7));
    leafGeo.translate(0, 5.6, 0);
    const trunkMat = trackD(new THREE.MeshStandardMaterial({ color: 0x2a2118, roughness: 1 }));
    const leafMat = trackD(new THREE.MeshStandardMaterial({ color: 0x152a22, roughness: 0.95 }));
    const trunks: any[] = [], leaves: any[] = [];
    for (let i = 0; i < (quality === "low" ? 60 : 110); i++) {
      const s = sampleAt(Math.floor(rnd() * track.count));
      const off = sideOffset(12, 95);
      const sc = 0.8 + rnd() * 1.3;
      const p = new THREE.Vector3(s.p.x + s.r.x * off, s.p.y - 0.1, s.p.z + s.r.z * off);
      trunks.push({ p, s: new THREE.Vector3(sc, sc, sc), ry: rnd() * 6 });
      leaves.push({ p, s: new THREE.Vector3(sc, sc * (0.9 + rnd() * 0.4), sc), ry: rnd() * 6 });
    }
    group.add(makeInstanced(trunkGeo, trunkMat, trunks));
    group.add(makeInstanced(leafGeo, leafMat, leaves));

    const rockGeo = trackD(new THREE.DodecahedronGeometry(1, 0));
    const rockMat = trackD(new THREE.MeshStandardMaterial({ color: 0x2b3238, roughness: 0.9, flatShading: true }));
    const rocks: any[] = [];
    for (let i = 0; i < 80; i++) {
      const s = sampleAt(Math.floor(rnd() * track.count));
      const off = sideOffset(6, 60);
      const sc = 1 + rnd() * 3.4;
      rocks.push({ p: new THREE.Vector3(s.p.x + s.r.x * off, s.p.y + sc * 0.2, s.p.z + s.r.z * off), s: new THREE.Vector3(sc, sc * 0.7, sc), ry: rnd() * 6 });
    }
    group.add(makeInstanced(rockGeo, rockMat, rocks));

    const winTex = trackD(makeWindowTexture(theme.accent));
    const skylineMat = trackD(
      new THREE.MeshStandardMaterial({ color: 0x0a1018, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 1.1, roughness: 0.6, metalness: 0.4 })
    );
    const skyGeo = trackD(new THREE.BoxGeometry(1, 1, 1));
    skyGeo.translate(0, 0.5, 0);
    const towers: any[] = [];
    for (let i = 0; i < 46; i++) {
      const ang = (i / 46) * Math.PI * 2 + rnd() * 0.1;
      const rad = 620 + rnd() * 280;
      const w = 18 + rnd() * 26;
      const h = 18 + rnd() * 48;
      towers.push({ p: new THREE.Vector3(Math.cos(ang) * rad, -4, Math.sin(ang) * rad), s: new THREE.Vector3(w, h, w), ry: rnd() * 6 });
    }
    group.add(makeInstanced(skyGeo, skylineMat, towers, false));

    // ocean
    const oceanMat = trackD(
      new THREE.MeshStandardMaterial({ color: 0x071a2a, roughness: 0.12, metalness: 0.9, envMapIntensity: 1.4 })
    );
    const ocean = new THREE.Mesh(trackD(new THREE.PlaneGeometry(3000, 3000)), oceanMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -5.5;
    group.add(ocean);
  }

  /* generic mountains for depth */
  if (spec.theme !== "desert") {
    const mtnGeo = trackD(new THREE.ConeGeometry(1, 1, 5));
    mtnGeo.translate(0, 0.5, 0);
    const mtnMat = trackD(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(theme.fog).multiplyScalar(1.25),
        roughness: 1,
        flatShading: true,
      })
    );
    const mtns: any[] = [];
    for (let i = 0; i < 34; i++) {
      const ang = (i / 34) * Math.PI * 2 + rnd() * 0.15;
      const rad = 520 + rnd() * 320;
      const h = 70 + rnd() * 190;
      mtns.push({
        p: new THREE.Vector3(Math.cos(ang) * rad, -6, Math.sin(ang) * rad),
        s: new THREE.Vector3(110 + rnd() * 130, h, 110 + rnd() * 130),
        ry: rnd() * 6,
      });
    }
    group.add(makeInstanced(mtnGeo, mtnMat, mtns, false));
  }

  /* lighting */
  const hemi = new THREE.HemisphereLight(new THREE.Color(theme.skyHorizon), new THREE.Color(theme.ground), theme.hemi);
  scene.add(hemi);
  const ambient = new THREE.AmbientLight(new THREE.Color(theme.ambient), 0.55);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(new THREE.Color(theme.sun), theme.sunIntensity);
  sun.position.copy(sunDir).multiplyScalar(140);
  sun.castShadow = true;
  const mapSize = quality === "high" ? 2048 : quality === "medium" ? 1536 : 1024;
  sun.shadow.mapSize.set(mapSize, mapSize);
  sun.shadow.camera.left = -70;
  sun.shadow.camera.right = 70;
  sun.shadow.camera.top = 70;
  sun.shadow.camera.bottom = -70;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 420;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);
  scene.add(sun.target);

  const fill = new THREE.DirectionalLight(new THREE.Color(theme.accent), theme.night ? 0.55 : 0.3);
  fill.position.set(-sunDir.x * 80, 50, -sunDir.z * 80);
  scene.add(fill);

  scene.add(group);

  return {
    group,
    sun,
    sunDir,
    theme,
    dispose: () => {
      scene.remove(group);
      scene.remove(sun);
      scene.remove(sun.target);
      scene.remove(hemi);
      scene.remove(ambient);
      scene.remove(fill);
      group.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) {
          const mat = mesh.material as THREE.Material | THREE.Material[];
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
      disposables.forEach((d) => d.dispose());
    },
  };
}

/* ------------------------------------------------------------------ environment reflections */

export function createEnvTexture(renderer: THREE.WebGLRenderer, theme: ThemePalette): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();

  const geo = new THREE.SphereGeometry(30, 32, 20);
  const pos = geo.attributes.position;
  const colors: number[] = [];
  const top = new THREE.Color(theme.skyTop);
  const horizon = new THREE.Color(theme.skyHorizon);
  const ground = new THREE.Color(theme.ground);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 30;
    if (y >= 0) tmp.copy(horizon).lerp(top, Math.pow(y, 0.6));
    else tmp.copy(horizon).lerp(ground, Math.pow(-y, 0.5));
    colors.push(tmp.r, tmp.g, tmp.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const skyMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
  envScene.add(new THREE.Mesh(geo, skyMat));

  const sunMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(theme.sun).multiplyScalar(2.6) });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 12), sunMat);
  const dir = new THREE.Vector3(...(SUN_DIRS[theme === THEMES.desert ? "desert" : theme === THEMES.city ? "city" : theme === THEMES.forest ? "forest" : "coast"] ?? [0.5, 0.4, -0.7])).normalize();
  sun.position.copy(dir).multiplyScalar(24);
  envScene.add(sun);

  const panelMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(theme.accent).multiplyScalar(1.2) });
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), panelMat);
    const a = (i / 4) * Math.PI * 2;
    p.position.set(Math.cos(a) * 22, 8, Math.sin(a) * 22);
    p.lookAt(0, 4, 0);
    envScene.add(p);
  }
  const rt = pmrem.fromScene(envScene, 0.06, 0.1, 100);
  pmrem.dispose();
  geo.dispose();
  skyMat.dispose();
  sunMat.dispose();
  panelMat.dispose();
  return rt;
}
