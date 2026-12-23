import * as THREE from "three";
import type { CarSpec, ModelKind } from "./data";

export interface CarBuild {
  group: THREE.Group;
  wheels: { pivot: THREE.Group; spin: THREE.Group; front: boolean }[];
  brakeMat: THREE.MeshStandardMaterial;
  headMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  shadow: THREE.Mesh;
  dispose: () => void;
}

export function makeRadialTexture(inner = "rgba(0,0,0,0.85)", outer = "rgba(0,0,0,0)") {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.55, inner.replace(/[\d.]+\)$/, "0.35)"));
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let shadowTexture: THREE.Texture | null = null;
function getShadowTexture() {
  if (!shadowTexture) shadowTexture = makeRadialTexture("rgba(0,0,0,0.9)", "rgba(0,0,0,0)");
  return shadowTexture;
}

interface Dims {
  L: number;
  W: number;
  H: number;
  wheelR: number;
  wheelW: number;
  wheelZ: number;
}

function dimsFor(model: ModelKind): Dims {
  switch (model) {
    case "gt":
      return { L: 4.5, W: 1.98, H: 1.3, wheelR: 0.37, wheelW: 0.33, wheelZ: 1.36 };
    case "super":
      return { L: 4.62, W: 2.02, H: 1.17, wheelR: 0.38, wheelW: 0.35, wheelZ: 1.4 };
    default:
      return { L: 4.88, W: 2.08, H: 1.1, wheelR: 0.39, wheelW: 0.37, wheelZ: 1.48 };
  }
}

function profileGeometry(points: [number, number][], depth: number, bevel: number) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) shape.lineTo(points[i][0], points[i][1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Narrow the nose and tail in plan view for a sculpted supercar silhouette. */
function taperPlan(geo: THREE.BufferGeometry, noseStart: number, noseEnd: number, noseAmount: number, tailStart: number, tailAmount: number) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    let f = 1;
    if (z > noseStart) f *= 1 - noseAmount * Math.min(1, (z - noseStart) / Math.max(0.001, noseEnd - noseStart));
    if (z < -tailStart) f *= 1 - tailAmount * Math.min(1, (-z - tailStart) / 0.7);
    const y = pos.getY(i);
    const yf = y > 0.55 ? 1 - Math.min(0.16, (y - 0.55) * 0.3) : 1;
    pos.setX(i, pos.getX(i) * f * yf);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function buildCar(spec: CarSpec, opts: { ai?: boolean } = {}): CarBuild {
  const d = dimsFor(spec.model);
  const disposables: (THREE.BufferGeometry | THREE.Material | THREE.Texture)[] = [];
  const track = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const paint = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(spec.color),
      metalness: 0.45,
      roughness: 0.3,
      clearcoat: 0.7,
      clearcoatRoughness: 0.06,
      envMapIntensity: 0.85,
    })
  );
  const carbon = track(new THREE.MeshStandardMaterial({ color: 0x101318, metalness: 0.5, roughness: 0.42, envMapIntensity: 1.0 }));
  const rubber = track(new THREE.MeshStandardMaterial({ color: 0x0a0b0d, metalness: 0.15, roughness: 0.88 }));
  const rimMat = track(new THREE.MeshStandardMaterial({ color: 0xb6c0cc, metalness: 1, roughness: 0.2, envMapIntensity: 1.6 }));
  const darkMetal = track(new THREE.MeshStandardMaterial({ color: 0x2a2f37, metalness: 0.9, roughness: 0.32, envMapIntensity: 1.1 }));
  const glass = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x080d13,
      metalness: 0.6,
      roughness: 0.04,
      transparent: true,
      opacity: 0.9,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.1,
      side: THREE.DoubleSide,
    })
  );
  const headMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xeaf9ff,
      emissive: new THREE.Color(0xc9f2ff),
      emissiveIntensity: 3.6,
      metalness: 0.1,
      roughness: 0.15,
      toneMapped: false,
    })
  );
  const brakeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x400308,
      emissive: new THREE.Color(0xff1b32),
      emissiveIntensity: 1.2,
      metalness: 0.3,
      roughness: 0.3,
      toneMapped: false,
    })
  );
  const accentMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.accent),
      emissive: new THREE.Color(spec.accent),
      emissiveIntensity: 1.6,
      metalness: 0.6,
      roughness: 0.28,
      toneMapped: false,
    })
  );

  const Ls = d.L / 4.62;
  const Hs = d.H / 1.17;
  const bodyDepth = d.W * 0.8;
  const bodyHalf = bodyDepth / 2;

  /* ---- main body (tapered in plan view) ---- */
  const bodyPts: [number, number][] = (
    [
      [-2.3, 0.3], [-2.32, 0.52], [-2.14, 0.68], [-1.62, 0.8], [-0.8, 0.85],
      [0.3, 0.8], [1.2, 0.76], [1.86, 0.7], [2.16, 0.52], [2.25, 0.34],
      [2.1, 0.2], [1.4, 0.16], [-1.5, 0.16], [-2.16, 0.22],
    ] as [number, number][]
  ).map(([x, y]) => [x * Ls, y * Hs]);
  const bodyGeo = track(taperPlan(profileGeometry(bodyPts, bodyDepth, 0.06), 0.9 * Ls, 2.3 * Ls, 0.22, 1.5 * Ls, 0.2));
  const body = new THREE.Mesh(bodyGeo, paint);
  body.castShadow = true;
  body.receiveShadow = true;
  bodyGroup.add(body);

  /* ---- glass canopy ---- */
  const canopyPts: [number, number][] = (
    [
      [-1.32, 0.84], [-0.7, 1.06], [0.0, 1.1], [0.62, 0.96], [1.06, 0.74], [0.5, 0.72], [-0.6, 0.74],
    ] as [number, number][]
  ).map(([x, y]) => [x * Ls, y * Hs]);
  const canopyGeo = track(taperPlan(profileGeometry(canopyPts, d.W * 0.56, 0.045), 0.4 * Ls, 1.05 * Ls, 0.14, 0.9 * Ls, 0.06));
  const canopy = new THREE.Mesh(canopyGeo, glass);
  canopy.castShadow = true;
  bodyGroup.add(canopy);


  /* ---- aero & body details ---- */
  const splitter = new THREE.Mesh(track(new THREE.BoxGeometry(d.W * 0.9, 0.06, 0.5)), carbon);
  splitter.position.set(0, 0.1, d.L * 0.46);
  splitter.castShadow = true;
  bodyGroup.add(splitter);

  const diffuser = new THREE.Mesh(track(new THREE.BoxGeometry(d.W * 0.82, 0.18, 0.4)), carbon);
  diffuser.position.set(0, 0.16, -d.L * 0.47);
  bodyGroup.add(diffuser);
  for (let i = -2; i <= 2; i++) {
    const fin = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 0.16, 0.34)), darkMetal);
    fin.position.set(i * d.W * 0.14, 0.18, -d.L * 0.48);
    bodyGroup.add(fin);
  }

  for (const sx of [1, -1]) {
    const skirt = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.1, d.L * 0.46)), carbon);
    skirt.position.set(sx * (bodyHalf + 0.02), 0.14, 0);
    bodyGroup.add(skirt);
    const strip = new THREE.Mesh(track(new THREE.BoxGeometry(0.025, 0.03, d.L * 0.34)), accentMat);
    strip.position.set(sx * (bodyHalf + 0.065), 0.2, -0.1);
    bodyGroup.add(strip);
    // side intake
    const intake = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.16, 0.5)), carbon);
    intake.position.set(sx * (bodyHalf + 0.01), 0.46, -0.62 * Ls);
    bodyGroup.add(intake);
  }

  /* ---- lights ---- */
  for (const sx of [1, -1]) {
    const hl = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.07, 0.09)), headMat);
    hl.position.set(sx * d.W * 0.26, 0.56 * Hs, d.L * 0.455);
    hl.rotation.y = sx * 0.22;
    hl.rotation.z = sx * -0.08;
    bodyGroup.add(hl);
    const drl = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.14, 0.08)), accentMat);
    drl.position.set(sx * d.W * 0.35, 0.48 * Hs, d.L * 0.44);
    drl.rotation.y = sx * 0.3;
    bodyGroup.add(drl);
  }
  const grille = new THREE.Mesh(track(new THREE.BoxGeometry(d.W * 0.46, 0.14, 0.07)), carbon);
  grille.position.set(0, 0.3 * Hs, d.L * 0.472);
  bodyGroup.add(grille);
  const lip = new THREE.Mesh(track(new THREE.BoxGeometry(d.W * 0.62, 0.03, 0.1)), accentMat);
  lip.position.set(0, 0.2 * Hs, d.L * 0.465);
  bodyGroup.add(lip);

  // hood vent
  const vent = new THREE.Mesh(track(new THREE.BoxGeometry(d.W * 0.3, 0.02, 0.44)), carbon);
  vent.position.set(0, 0.79 * Hs, 0.9 * Ls);
  bodyGroup.add(vent);

  const tail = new THREE.Mesh(track(new THREE.BoxGeometry(d.W * 0.78, 0.06, 0.06)), brakeMat);
  tail.position.set(0, 0.72 * Hs, -d.L * 0.487);
  bodyGroup.add(tail);
  for (const sx of [1, -1]) {
    const tl = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.12, 0.07)), brakeMat);
    tl.position.set(sx * d.W * 0.34, 0.68 * Hs, -d.L * 0.482);
    bodyGroup.add(tl);
    const ex = new THREE.Mesh(track(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 12)), darkMetal);
    ex.rotation.x = Math.PI / 2;
    ex.position.set(sx * 0.22, 0.24, -d.L * 0.5);
    bodyGroup.add(ex);
  }

  /* ---- rear wing ---- */
  if (spec.model !== "gt") {
    const wingY = spec.model === "hyper" ? 0.98 : 0.94;
    const wing = new THREE.Mesh(track(new THREE.BoxGeometry(d.W * 0.86, 0.05, 0.32)), carbon);
    wing.position.set(0, wingY * Hs, -d.L * 0.4);
    wing.rotation.x = -0.14;
    wing.castShadow = true;
    bodyGroup.add(wing);
    for (const sx of [1, -1]) {
      const support = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.24, 0.13)), carbon);
      support.position.set(sx * d.W * 0.27, (wingY - 0.13) * Hs, -d.L * 0.4);
      bodyGroup.add(support);
    }
    const wingGlow = new THREE.Mesh(track(new THREE.BoxGeometry(d.W * 0.82, 0.018, 0.028)), accentMat);
    wingGlow.position.set(0, (wingY + 0.035) * Hs, -d.L * 0.4 + 0.16);
    bodyGroup.add(wingGlow);
  }

  /* ---- mirrors ---- */
  for (const sx of [1, -1]) {
    const stalk = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.025, 0.035)), carbon);
    stalk.position.set(sx * (bodyHalf + 0.06), 0.82 * Hs, 0.42 * Ls);
    bodyGroup.add(stalk);
    const mir = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.06, 0.14)), paint);
    mir.position.set(sx * (bodyHalf + 0.14), 0.84 * Hs, 0.42 * Ls);
    bodyGroup.add(mir);
  }

  /* ---- wheels ---- */
  const wheels: CarBuild["wheels"] = [];
  const R = d.wheelR;
  const WW = d.wheelW;
  const tireGeo = track(new THREE.TorusGeometry(R * 0.79, R * 0.26, 10, 26));
  tireGeo.rotateY(Math.PI / 2);
  const barrelGeo = track(new THREE.CylinderGeometry(R * 0.6, R * 0.6, WW * 0.62, 20));
  barrelGeo.rotateZ(Math.PI / 2);
  const spokeGeo = track(new THREE.BoxGeometry(0.05, R * 1.08, R * 0.17));
  const hubGeo = track(new THREE.CylinderGeometry(R * 0.16, R * 0.16, 0.06, 12));
  hubGeo.rotateZ(Math.PI / 2);
  const ringGeo = track(new THREE.TorusGeometry(R * 0.6, 0.014, 6, 26));
  ringGeo.rotateY(Math.PI / 2);
  const archGeo = track(new THREE.TorusGeometry(R * 1.2, 0.07, 6, 22, Math.PI));
  archGeo.rotateY(Math.PI / 2);

  for (const sz of [1, -1]) {
    for (const sx of [1, -1]) {
      const pivot = new THREE.Group();
      pivot.position.set(sx * (d.W / 2 - 0.13), R, sz * d.wheelZ);
      const spin = new THREE.Group();
      pivot.add(spin);

      const tire = new THREE.Mesh(tireGeo, rubber);
      tire.castShadow = true;
      spin.add(tire);
      const barrel = new THREE.Mesh(barrelGeo, darkMetal);
      spin.add(barrel);
      for (let i = 0; i < 5; i++) {
        const spoke = new THREE.Mesh(spokeGeo, rimMat);
        spoke.position.x = sx * WW * 0.36;
        spoke.rotation.x = (i * Math.PI * 2) / 5;
        spin.add(spoke);
      }
      const hub = new THREE.Mesh(hubGeo, accentMat);
      hub.position.x = sx * WW * 0.44;
      spin.add(hub);
      const ring = new THREE.Mesh(ringGeo, accentMat);
      ring.position.x = sx * WW * 0.46;
      spin.add(ring);

      const arch = new THREE.Mesh(archGeo, carbon);
      arch.position.set(sx * (bodyHalf + 0.015), R, sz * d.wheelZ);
      bodyGroup.add(arch);

      bodyGroup.add(pivot);
      wheels.push({ pivot, spin, front: sz > 0 });
    }
  }

  /* ---- contact shadow ---- */
  const shadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(d.L * 1.2, d.W * 1.7)),
    track(
      new THREE.MeshBasicMaterial({
        map: getShadowTexture(),
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        color: 0x000000,
      })
    )
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  shadow.renderOrder = 1;
  group.add(shadow);

  accentMat.emissiveIntensity = 0.9;
  if (opts.ai) accentMat.emissiveIntensity = 0.55;

  return {
    group,
    wheels,
    brakeMat,
    headMat,
    accentMat,
    shadow,
    dispose: () => {
      disposables.forEach((x) => x.dispose());
    },
  };
}
