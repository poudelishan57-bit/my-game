import * as THREE from "three";
import { CARS, getCar, getEvent, getTrack, THEMES, type CarSpec, type ThemePalette } from "./data";
import { getTrackData, nearestIndex, projectToMap, sampleLateral, wrapAngle, type TrackData } from "./trackMath";
import { buildCar, makeRadialTexture, type CarBuild } from "./carFactory";
import { buildWorld, createEnvTexture, type Quality, type WorldBuild } from "./trackFactory";
import { AudioEngine } from "./audio";

export type RaceMode = "career" | "quick" | "timetrial" | "drift";
export type CameraMode = "chase" | "hood" | "cinematic";

export interface RaceConfig {
  trackId: string;
  carId: string;
  mode: RaceMode;
  laps: number;
  opponents: number;
  difficulty: number;
  eventId?: string;
}

export interface RacerDot {
  id: number;
  x: number;
  y: number;
  isPlayer: boolean;
  color: string;
}

export interface Telemetry {
  speed: number;
  rpm: number;
  gear: number;
  throttle: number;
  brake: number;
  lap: number;
  laps: number;
  position: number;
  racers: number;
  lapTime: number;
  bestLap: number;
  lastLap: number;
  raceTime: number;
  drift: number;
  drifting: boolean;
  nitro: number;
  score: number;
  offTrack: boolean;
  countdown: number;
  dots: RacerDot[];
  camera: CameraMode;
  topSpeed: number;
}

export interface ScoreBreakdown {
  label: string;
  value: number;
}

export interface RaceResult {
  mode: RaceMode;
  trackId: string;
  carId: string;
  eventId?: string;
  position: number;
  total: number;
  totalTime: number;
  bestLap: number;
  lapTimes: number[];
  score: number;
  credits: number;
  xp: number;
  topSpeed: number;
  driftScore: number;
  overtakes: number;
  breakdown: ScoreBreakdown[];
}

export type GameEvent =
  | { type: "countdown"; value: number }
  | { type: "go" }
  | { type: "lap"; value: number; text?: string }
  | { type: "overtake"; position: number }
  | { type: "collision"; value: number }
  | { type: "finish"; position: number };

export interface GameCallbacks {
  onTelemetry: (t: Telemetry) => void;
  onEvent: (e: GameEvent) => void;
  onFinish: (r: RaceResult) => void;
  onPauseRequest: () => void;
}

interface Input {
  throttle: number;
  brake: number;
  steer: number;
  handbrake: boolean;
  nitro: boolean;
}

const IDLE: Input = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };
const clamp = THREE.MathUtils.clamp;

interface Racer {
  id: number;
  isPlayer: boolean;
  spec: CarSpec;
  build: CarBuild;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  heading: number;
  vLong: number;
  vLat: number;
  steerAngle: number;
  index: number;
  lap: number;
  started: boolean;
  cp: Set<number>;
  lapStart: number;
  lapTimes: number[];
  bestLap: number;
  invalidLaps: number;
  finished: boolean;
  finishTime: number;
  rank: number;
  progressFrac: number;
  aiSkill: number;
  baseSkill: number;
  aiLine: number;
  input: Input;
  onRoad: boolean;
  driftAmount: number;
  driftScore: number;
  nitro: number;
  nitroActive: boolean;
  groundY: number;
  pitch: number;
  collisionCd: number;
  stuckTime: number;
  score: number;
  topSpeedSeen: number;
}

const SHOW_THEME: ThemePalette = {
  ...THEMES.city,
  skyTop: "#04060b",
  skyHorizon: "#16202c",
  sun: "#ffffff",
  ground: "#04060a",
  accent: "#5ce1ff",
  accent2: "#ff3ea5",
  night: true,
  hemi: 0.5,
};

export class GameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private lastTime = 0;
  private watchdog = 0;
  private raf = 0;
  private disposed = false;
  private mode: "showroom" | "race" = "showroom";
  private quality: Quality = "high";
  cameraMode: CameraMode = "chase";
  private paused = false;
  readonly audio = new AudioEngine();

  /* showroom */
  private showScene!: THREE.Scene;
  private showCamera!: THREE.PerspectiveCamera;
  private showCar: CarBuild | null = null;
  private showCarGroup = new THREE.Group();
  private showCarId = "";
  private showT = 0;
  private showRingMat!: THREE.MeshBasicMaterial;
  private showEnv: THREE.WebGLRenderTarget | null = null;
  private raceEnv: THREE.WebGLRenderTarget | null = null;
  private showShift = 0;

  /* race */
  private scene: THREE.Scene | null = null;
  private camera!: THREE.PerspectiveCamera;
  private world: WorldBuild | null = null;
  private track!: TrackData;
  private racers: Racer[] = [];
  private player!: Racer;
  private cfg: RaceConfig = { trackId: "aurora", carId: "vortex", mode: "quick", laps: 3, opponents: 5, difficulty: 0.7 };
  private cb: GameCallbacks = { onTelemetry: () => {}, onEvent: () => {}, onFinish: () => {}, onPauseRequest: () => {} };
  private raceState: "countdown" | "racing" | "finished" = "countdown";
  private countdown = 3.2;
  private lastCount = 4;
  private raceTime = 0;
  private finishTimer = 0;
  private pendingResult: RaceResult | null = null;
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private camAngle = 0;
  private shake = 0;
  private telemetryTimer = 0;
  private prevRank = 1;
  private overtakes = 0;
  private skidPool: { sprite: THREE.Sprite; mat: THREE.SpriteMaterial; life: number; maxLife: number; vel: THREE.Vector3 }[] = [];
  private skidCursor = 0;
  private skidTimer = 0;
  private keys = new Set<string>();
  private touch = { left: false, right: false, throttle: false, brake: false, drift: false, nitro: false };
  private resizeObs: ResizeObserver | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    const canvas = this.renderer.domElement;
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none";
    container.appendChild(canvas);

    this.initShowroom();
    this.onResize();
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    this.resizeObs = new ResizeObserver(() => this.onResize());
    this.resizeObs.observe(container);
    this.lastTime = performance.now();
    this.loop();
    this.watchdog = window.setInterval(() => {
      if (this.disposed) return;
      if (performance.now() - this.lastTime > 110) this.tick(performance.now());
    }, 90);
  }

  /* ---------------------------------------------------------------- showroom */

  private initShowroom() {
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x04060b, 16, 62);
    this.showScene = scene;
    this.showCamera = new THREE.PerspectiveCamera(36, 1, 0.1, 240);
    this.showCamera.position.set(0, 3.4, 9.4);

    this.showEnv = createEnvTexture(this.renderer, SHOW_THEME);
    scene.environment = this.showEnv.texture;
    scene.environmentIntensity = 0.8;

    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0d141c,
      metalness: 0.95,
      roughness: 0.18,
      envMapIntensity: 1.3,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(70, 72), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const platMat = new THREE.MeshStandardMaterial({ color: 0x0b0e14, metalness: 0.95, roughness: 0.28, envMapIntensity: 1.2 });
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.7, 0.36, 72), platMat);
    plat.position.y = 0.18;
    plat.receiveShadow = true;
    plat.castShadow = true;
    scene.add(plat);

    this.showRingMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(SHOW_THEME.accent), toneMapped: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6.45, 0.045, 8, 120), this.showRingMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.37;
    scene.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(8.4, 0.02, 6, 120), this.showRingMat);
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = 0.02;
    scene.add(ring2);

    const grid = new THREE.GridHelper(90, 45, new THREE.Color(SHOW_THEME.accent), new THREE.Color(0x101820));
    const gridMat = grid.material as THREE.LineBasicMaterial;
    gridMat.transparent = true;
    gridMat.opacity = 0.16;
    grid.position.y = 0.005;
    scene.add(grid);

    const backdrop = new THREE.Mesh(
      new THREE.CylinderGeometry(46, 46, 34, 48, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x05070c, metalness: 0.6, roughness: 0.6, side: THREE.BackSide })
    );
    backdrop.position.y = 12;
    scene.add(backdrop);

    const stripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(SHOW_THEME.accent2), toneMapped: false });
    const stripGeo = new THREE.BoxGeometry(0.12, 16, 0.12);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const strip = new THREE.Mesh(stripGeo, stripMat);
      strip.position.set(Math.cos(a) * 40, 8, Math.sin(a) * 40);
      strip.rotation.y = -a;
      scene.add(strip);
    }

    scene.add(new THREE.AmbientLight(0xffffff, 0.32));
    const hemi = new THREE.HemisphereLight(0xbcd8ee, 0x0d141c, 0.65);
    scene.add(hemi);

    const key = new THREE.SpotLight(0xffffff, 330, 80, 0.7, 0.75, 1.6);
    key.position.set(6, 11, 7);
    key.target.position.set(0, 0.6, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0008;
    scene.add(key);
    scene.add(key.target);

    const rim = new THREE.SpotLight(new THREE.Color(SHOW_THEME.accent), 240, 80, 0.7, 0.8, 1.6);
    rim.position.set(-8, 6.5, -7);
    rim.target.position.set(0, 0.7, 0);
    scene.add(rim);
    scene.add(rim.target);

    const rim2 = new THREE.SpotLight(new THREE.Color(SHOW_THEME.accent2), 170, 80, 0.7, 0.85, 1.6);
    rim2.position.set(8, 5, -8);
    rim2.target.position.set(0, 0.7, 0);
    scene.add(rim2);
    scene.add(rim2.target);

    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(6, 14, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -9;
    sun.shadow.camera.right = 9;
    sun.shadow.camera.top = 9;
    sun.shadow.camera.bottom = -9;
    sun.shadow.bias = -0.0006;
    scene.add(sun);

    const glowTex = makeRadialTexture("rgba(120,225,255,0.55)", "rgba(120,225,255,0)");
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(15, 15),
      new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.375;
    scene.add(glow);

    scene.add(this.showCarGroup);
  }

  showShowroom(carId: string) {
    if (this.mode !== "showroom") {
      this.disposeRace();
      this.mode = "showroom";
    }
    this.paused = false;
    this.audio.silence();
    if (this.showCarId !== carId) this.setShowroomCar(carId);
  }

  setShowroomShift(v: number) {
    this.showShift = v;
  }

  setShowroomCar(carId: string) {
    const spec = getCar(carId);
    if (this.showCar) {
      this.showCarGroup.remove(this.showCar.group);
      this.showCar.dispose();
      this.showCar = null;
    }
    const build = buildCar(spec);
    build.group.position.y = 0.37;
    build.group.rotation.order = "YXZ";
    this.showCarGroup.add(build.group);
    this.showCar = build;
    this.showCarId = carId;
    this.showRingMat.color.set(spec.accent);
  }

  private updateShowroom(dt: number) {
    this.showT += dt;
    const a = this.showT * 0.14;
    const radius = 10.4;
    this.showCamera.position.set(Math.sin(a) * radius, 3.9 + Math.sin(this.showT * 0.35) * 0.3, Math.cos(a) * radius);
    const shift = this.showCamera.aspect > 1.15 ? this.showShift : 0;
    this.showCamera.lookAt(shift, 1.0, 0);
    if (this.showCar) this.showCar.group.rotation.y = this.showT * 0.2;
  }

  /* ---------------------------------------------------------------- race setup */

  startRace(cfg: RaceConfig, cb: GameCallbacks) {
    this.audio.unlock();
    this.disposeRace();
    this.cfg = cfg;
    this.cb = cb;
    this.paused = false;
    this.mode = "race";
    const track = getTrackData(cfg.trackId);
    this.track = track;
    const spec = getTrack(cfg.trackId);
    const theme = THEMES[spec.theme];

    const scene = new THREE.Scene();
    this.scene = scene;
    this.raceEnv = createEnvTexture(this.renderer, theme);
    scene.environment = this.raceEnv.texture;
    scene.environmentIntensity = 0.9;
    this.camera = new THREE.PerspectiveCamera(64, 1, 0.1, 3200);
    this.world = buildWorld(track, scene, this.quality);

    this.racers = [];
    this.overtakes = 0;
    this.raceTime = 0;
    this.countdown = 3.4;
    this.lastCount = 4;
    this.raceState = "countdown";
    this.finishTimer = 0;
    this.pendingResult = null;
    this.shake = 0;
    this.camAngle = 0;

    const playerSpec = getCar(cfg.carId);
    const solo = cfg.mode === "timetrial" || cfg.mode === "drift";
    const opponents = solo ? 0 : cfg.opponents;
    const slots = opponents + 1;
    const palette = ["#ff2d4b", "#ffd166", "#4de3ff", "#b18cff", "#ff7a3d", "#7dffb0", "#ff5ad1", "#eef3f8"];

    for (let slot = 0; slot < slots; slot++) {
      const isPlayer = slot === slots - 1;
      const rSpec: CarSpec = isPlayer
        ? playerSpec
        : this.makeAiSpec(slot, playerSpec, cfg.difficulty, palette[slot % palette.length]);
      const back = 9 + slot * 7.5;
      const idx = (((track.count - Math.round(back / track.segment)) % track.count) + track.count) % track.count;
      const s = track.samples[idx];
      const lat = (slot % 2 === 0 ? -1 : 1) * track.halfWidth * 0.34;
      const pos = s.p.clone().addScaledVector(s.r, lat);
      const heading = Math.atan2(s.t.x, s.t.z);
      const build = buildCar(rSpec, { ai: !isPlayer });
      build.group.rotation.order = "YXZ";
      scene.add(build.group);

      const racer: Racer = {
        id: slot,
        isPlayer,
        spec: rSpec,
        build,
        pos,
        vel: new THREE.Vector3(),
        heading,
        vLong: 0,
        vLat: 0,
        steerAngle: 0,
        index: idx,
        lap: 0,
        started: false,
        cp: new Set(),
        lapStart: 0,
        lapTimes: [],
        bestLap: 0,
        invalidLaps: 0,
        finished: false,
        finishTime: 0,
        rank: slot + 1,
        progressFrac: 0,
        aiSkill: 0,
        baseSkill: 0.8 + cfg.difficulty * 0.22 + (Math.random() - 0.5) * 0.03,
        aiLine: (Math.random() - 0.5) * track.halfWidth * 0.5,
        input: { ...IDLE },
        onRoad: true,
        driftAmount: 0,
        driftScore: 0,
        nitro: 0.6,
        nitroActive: false,
        groundY: s.p.y,
        pitch: 0,
        collisionCd: 0,
        stuckTime: 0,
        score: 0,
        topSpeedSeen: 0,
      };
      racer.aiSkill = racer.baseSkill;
      this.racers.push(racer);
      if (isPlayer) this.player = racer;
    }

    // headlights for night races
    if (theme.night && this.quality === "high") {
      const pb = this.player.build;
      for (const sx of [-1, 1]) {
        const light = new THREE.SpotLight(0xdff2ff, 120, 110, 0.4, 0.6, 1.4);
        light.position.set(sx * 0.62, 0.72, 2.1);
        const tgt = new THREE.Object3D();
        tgt.position.set(sx * 1.6, 0.1, 34);
        pb.group.add(light);
        pb.group.add(tgt);
        light.target = tgt;
      }
    }

    this.initSkids(scene);
    this.prevRank = this.racers.length;
    this.updateVisuals(0);
    const p = this.player;
    const fwd = new THREE.Vector3(Math.sin(p.heading), 0, Math.cos(p.heading));
    this.camPos.copy(p.pos).addScaledVector(fwd, -8).add(new THREE.Vector3(0, 3.2, 0));
    this.camLook.copy(p.pos).addScaledVector(fwd, 12);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.onResize();
    this.emitTelemetry();
  }

  private makeAiSpec(slot: number, player: CarSpec, difficulty: number, color: string): CarSpec {
    const base = CARS[Math.min(CARS.length - 1, Math.max(0, Math.round(difficulty * 3) + (slot % 2)))];
    const perf = 0.9 + difficulty * 0.16 + (Math.random() - 0.5) * 0.03;
    return {
      ...base,
      id: `ai-${slot}`,
      name: "Rival",
      color,
      accent: "#ffffff",
      topSpeed: player.topSpeed * perf,
      accel: player.accel * (0.9 + difficulty * 0.12),
      grip: player.grip * (0.96 + difficulty * 0.05),
      handling: player.handling,
      brake: player.brake,
    };
  }

  private initSkids(scene: THREE.Scene) {
    this.skidPool = [];
    const tex = makeRadialTexture("rgba(226,234,242,0.5)", "rgba(226,234,242,0)");
    for (let i = 0; i < 40; i++) {
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, color: 0xdde6ef });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      scene.add(sprite);
      this.skidPool.push({ sprite, mat, life: 0, maxLife: 1, vel: new THREE.Vector3() });
    }
  }

  /* ---------------------------------------------------------------- input */

  private onKeyDown = (e: KeyboardEvent) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    this.keys.add(e.code);
    if (e.code === "KeyC") this.cycleCamera();
    if (e.code === "Escape" || e.code === "KeyP") this.cb.onPauseRequest();
    if (e.code === "KeyR") this.respawnPlayer();
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onBlur = () => {
    this.keys.clear();
    this.releaseTouch();
  };

  setTouch(action: "left" | "right" | "throttle" | "brake" | "drift" | "nitro", pressed: boolean) {
    this.touch[action] = pressed;
  }

  releaseTouch() {
    this.touch = { left: false, right: false, throttle: false, brake: false, drift: false, nitro: false };
  }

  private playerInput(): Input {
    const k = this.keys;
    const t = this.touch;
    let throttle = k.has("KeyW") || k.has("ArrowUp") ? 1 : 0;
    let brake = k.has("KeyS") || k.has("ArrowDown") ? 1 : 0;
    // ---------------------------------------------------------------------------
    // STEERING SIGN CONVENTION (root cause of the A/D inversion)
    // `heading` is defined so that forward = (sin h, 0, cos h). Increasing `heading`
    // therefore rotates the car toward its local +X axis. The chase camera sits behind
    // the car and looks along +forward with +Y up, so screen-right = forward x up = -X:
    // local +X is the car's LEFT as it appears on screen.
    // The whole simulation shares this convention:
    //   steerAngle = steer * ...   ->  yawRate = (v / wheelbase) * tan(steerAngle)
    //   heading += yawRate * dt    ->  POSITIVE steer always yaws toward local +X (LEFT)
    //   front wheels: pivot.rotation.y = steerAngle  (positive = wheels point LEFT)
    //   AI: steer = f(wrapAngle(desiredHeading - heading))  (same convention)
    // Because the physics/AI/wheel layers are internally consistent, the player input
    // boundary must map LEFT -> +1 and RIGHT -> -1. Mapping D -> +1 (as before) made
    // every player input turn the car the opposite way from its label.
    // ---------------------------------------------------------------------------
    let steer =
      (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0) - (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0);
    let handbrake = k.has("Space");
    let nitro = k.has("ShiftLeft") || k.has("ShiftRight");
    if (t.throttle) throttle = 1;
    if (t.brake) brake = 1;
    if (t.left) steer += 1;
    if (t.right) steer -= 1;
    if (t.drift) handbrake = true;
    if (t.nitro) nitro = true;
    return { throttle, brake, steer: clamp(steer, -1, 1), handbrake, nitro };
  }

  respawnPlayer() {
    if (this.mode !== "race" || !this.player) return;
    const p = this.player;
    const idx = nearestIndex(this.track, p.index, p.pos, 30, 30);
    const s = this.track.samples[idx];
    p.pos.copy(s.p);
    p.pos.y = s.p.y;
    p.vel.set(0, 0, 0);
    p.vLong = 0;
    p.vLat = 0;
    p.heading = Math.atan2(s.t.x, s.t.z);
    p.index = idx;
  }

  cycleCamera() {
    const order: CameraMode[] = ["chase", "hood", "cinematic"];
    this.cameraMode = order[(order.indexOf(this.cameraMode) + 1) % order.length];
  }

  setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
  }

  setPaused(p: boolean) {
    this.paused = p;
    if (p) this.audio.silence();
  }

  isPaused() {
    return this.paused;
  }

  setQuality(q: Quality) {
    this.quality = q;
    const dpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(q === "low" ? 1 : q === "medium" ? Math.min(dpr, 1.5) : Math.min(dpr, 2));
    this.onResize();
  }

  setMuted(m: boolean) {
    this.audio.setMuted(m);
  }

  /* ---------------------------------------------------------------- race loop */

  private updateRace(dt: number) {
    if (this.raceState === "countdown") {
      this.countdown -= dt;
      const c = Math.ceil(this.countdown);
      if (c !== this.lastCount && c > 0) {
        this.lastCount = c;
        this.cb.onEvent({ type: "countdown", value: c });
      }
      if (this.countdown <= 0) {
        this.raceState = "racing";
        this.raceTime = 0;
        this.cb.onEvent({ type: "go" });
      }
    } else if (this.raceState === "racing") {
      this.raceTime += dt;
    }

    const active = this.raceState === "racing";
    for (const r of this.racers) {
      const prevIndex = r.index;
      r.input = active ? (r.isPlayer ? this.playerInput() : this.aiInput(r, dt)) : { ...IDLE };
      if (active) this.stepRacer(r, dt);
      this.updateProgress(r, prevIndex);
    }

    if (active) {
      this.resolveCollisions();
      this.updateRanking();
      this.updateRubberBand(dt);
    }

    if (this.raceState === "finished") {
      this.finishTimer -= dt;
      if (this.finishTimer <= 0 && this.pendingResult) {
        const res = this.pendingResult;
        this.pendingResult = null;
        this.cb.onFinish(res);
      }
    }

    this.updateVisuals(dt);
    this.updateCamera(dt);
    this.updateEffects(dt);
    this.updateAudio();

    if (this.world) {
      const p = this.player;
      this.world.sun.position.copy(p.pos).addScaledVector(this.world.sunDir, 150);
      this.world.sun.target.position.copy(p.pos);
      this.world.sun.target.updateMatrixWorld();
    }

    this.telemetryTimer += dt;
    if (this.telemetryTimer >= 0.05) {
      this.telemetryTimer = 0;
      this.emitTelemetry();
    }
  }

  private stepRacer(r: Racer, dt: number) {
    const track = this.track;
    const lat = sampleLateral(track, r.index, r.pos);
    const onRoad = Math.abs(lat) < track.halfWidth + 0.9;
    r.onRoad = onRoad;
    const inp = r.input;
    const speedAbs = Math.abs(r.vLong);
    const topMs = r.spec.topSpeed / 3.6;

    r.nitroActive = inp.nitro && r.nitro > 0.02 && speedAbs > 4;
    if (r.nitroActive) r.nitro = Math.max(0, r.nitro - dt * 0.3);
    else r.nitro = Math.min(1, r.nitro + dt * 0.03 + (r.driftAmount > 3 ? dt * 0.08 : 0));

    const boost = r.nitroActive ? 1.24 : 1;
    const topSpeed = topMs * boost * (onRoad ? 1 : 0.45);
    const accel = r.spec.accel * (r.nitroActive ? 1.75 : 1) * (onRoad ? 1 : 0.6);

    const fwd = new THREE.Vector3(Math.sin(r.heading), 0, Math.cos(r.heading));
    // This axis is the car's local +X, i.e. its LEFT side on screen (the chase camera looks
    // along +fwd with +Y up, so screen-right = fwd x up = -localX). It is named `right` for
    // legacy reasons; only its magnitude matters for lateral-slip/drift, so behaviour is
    // unaffected. The steering sign contract lives in playerInput().
    const right = new THREE.Vector3(Math.cos(r.heading), 0, -Math.sin(r.heading));
    let vLong = r.vel.dot(fwd);
    const vLat = r.vel.dot(right);

    if (inp.throttle > 0.01) {
      const desired = topSpeed * inp.throttle;
      if (vLong < desired) vLong += accel * inp.throttle * Math.max(0, 1 - vLong / Math.max(desired, 1)) * dt;
    }
    if (inp.brake > 0.01) {
      if (vLong > 0.6) vLong -= r.spec.brake * inp.brake * dt;
      else vLong = Math.max(vLong - accel * 0.45 * inp.brake * dt, -8);
    }
    if (inp.throttle < 0.01 && inp.brake < 0.01) {
      vLong -= Math.sign(vLong) * (0.8 + 0.0016 * vLong * vLong) * dt;
    }
    if (!onRoad) vLong -= Math.sign(vLong) * 5 * dt;
    if (Math.abs(vLong) > topSpeed) vLong -= (vLong - Math.sign(vLong) * topSpeed) * Math.min(1, dt * 4);

    r.vel.copy(fwd).multiplyScalar(vLong).addScaledVector(right, vLat);

    const steerMax = 0.52 / (1 + Math.abs(vLong) * 0.052);
    const steerAngle = inp.steer * steerMax * r.spec.handling;
    r.steerAngle = steerAngle;
    let yawRate = (vLong / 2.75) * Math.tan(steerAngle);
    const latMax = (onRoad ? 21 : 10) * r.spec.grip * (inp.handbrake ? 0.45 : 1);
    const yawCap = latMax / Math.max(Math.abs(vLong), 7);
    yawRate = clamp(yawRate, -yawCap, yawCap);
    if (inp.handbrake) yawRate *= 1.3;
    // POSITIVE steer -> POSITIVE yaw -> heading increases -> car rotates toward local +X
    // which is its LEFT on screen. Keep this in sync with playerInput() and the AI steering.
    // The sign(vLong) factor keeps the yaw direction tied to the steering input (arcade
    // convention) rather than flipping when the car is reversing.
    r.heading += yawRate * dt * (vLong >= 0 ? 1 : -1);

    const fwd2 = new THREE.Vector3(Math.sin(r.heading), 0, Math.cos(r.heading));
    const right2 = new THREE.Vector3(Math.cos(r.heading), 0, -Math.sin(r.heading));
    const nLong = r.vel.dot(fwd2);
    let nLat = r.vel.dot(right2);
    const grip = (inp.handbrake ? 1.9 : onRoad ? 9.5 : 3.6) * r.spec.grip;
    nLat *= Math.exp(-grip * dt);
    r.vel.copy(fwd2).multiplyScalar(nLong).addScaledVector(right2, nLat);
    r.vLong = nLong;
    r.vLat = nLat;
    r.driftAmount = Math.abs(nLat);
    r.topSpeedSeen = Math.max(r.topSpeedSeen, Math.abs(nLong) * 3.6);

    if (r.driftAmount > 3.2 && Math.abs(nLong) > 9) {
      if (r.isPlayer) {
        const pts = r.driftAmount * Math.abs(nLong) * dt * 2.2;
        r.driftScore += pts;
        r.score += pts;
        r.nitro = Math.min(1, r.nitro + dt * 0.05);
      }
    }
    r.pos.addScaledVector(r.vel, dt);

    r.index = nearestIndex(track, r.index, r.pos, 14, 46);
    const s = track.samples[r.index];
    r.pos.y = s.p.y;
    const lat2 = sampleLateral(track, r.index, r.pos);
    const wall = track.halfWidth + 3.0;
    if (Math.abs(lat2) > wall) {
      const sign = Math.sign(lat2);
      const over = Math.abs(lat2) - wall;
      r.pos.addScaledVector(s.r, -sign * over);
      const outward = r.vel.dot(s.r) * sign;
      if (outward > 0) r.vel.addScaledVector(s.r, -sign * outward * 1.4);
      r.vel.multiplyScalar(0.9);
      if (r.isPlayer && r.collisionCd <= 0 && Math.abs(outward) > 3) {
        r.collisionCd = 0.7;
        this.shake = Math.min(1.2, this.shake + Math.abs(outward) * 0.05);
        this.cb.onEvent({ type: "collision", value: Math.abs(outward) });
        this.audio.collision(Math.min(1, Math.abs(outward) / 22));
      }
    }
    if (r.collisionCd > 0) r.collisionCd -= dt;
  }

  private updateProgress(r: Racer, prevIndex: number) {
    const track = this.track;
    const n = track.count;
    const idx = r.index;
    const s = track.samples[idx];
    const along = (r.pos.x - s.p.x) * s.t.x + (r.pos.z - s.p.z) * s.t.z;
    r.progressFrac = clamp(along / track.segment, -0.6, 0.6);

    if (this.raceState !== "racing") return;

    for (let c = 1; c <= 3; c++) {
      const cIdx = Math.floor((n * c) / 4);
      if (Math.abs(idx - cIdx) < 9) r.cp.add(c);
    }

    if (prevIndex > n * 0.75 && idx < n * 0.25) {
      if (!r.started) {
        r.started = true;
        r.lapStart = this.raceTime;
        r.cp.clear();
        if (r.isPlayer) this.cb.onEvent({ type: "lap", value: 1 });
      } else if (this.raceTime - r.lapStart > 6) {
        const valid = r.cp.size >= 3;
        r.lap += 1;
        const lapTime = this.raceTime - r.lapStart;
        r.lapTimes.push(lapTime);
        if (valid) r.bestLap = r.bestLap === 0 ? lapTime : Math.min(r.bestLap, lapTime);
        else r.invalidLaps += 1;
        r.lapStart = this.raceTime;
        r.cp.clear();
        if (r.isPlayer) {
          r.score += 180;
          this.cb.onEvent({ type: "lap", value: r.lap + 1, text: valid ? "" : "LAP INVALID" });
        }
        if (r.lap >= this.cfg.laps && !r.finished) {
          r.finished = true;
          r.finishTime = this.raceTime;
          if (r.isPlayer) this.completeRace();
        }
      }
    } else if (prevIndex < n * 0.25 && idx > n * 0.75) {
      if (r.lap > 0) r.lap -= 1;
      r.started = false;
    }
  }

  private progressOf(r: Racer) {
    const base = r.started ? r.lap + 1 : 0;
    return base * this.track.count + r.index + r.progressFrac;
  }

  private aiInput(r: Racer, dt: number): Input {
    const track = this.track;
    const speed = Math.abs(r.vLong);
    const lookDist = 13 + speed * 0.55;
    const aheadIdx = (r.index + Math.round(lookDist / track.segment)) % track.count;
    const ahead = track.samples[aheadIdx];
    const target = ahead.p.clone().addScaledVector(ahead.r, r.aiLine);

    let desired = Math.atan2(target.x - r.pos.x, target.z - r.pos.z);
    let diff = wrapAngle(desired - r.heading);
    let steer = clamp(diff * 2.6, -1, 1);

    // avoid cars directly ahead
    for (const o of this.racers) {
      if (o === r) continue;
      const dx = o.pos.x - r.pos.x;
      const dz = o.pos.z - r.pos.z;
      const fwdDot = dx * Math.sin(r.heading) + dz * Math.cos(r.heading);
      if (fwdDot > 0.5 && fwdDot < 15) {
        const latDot = dx * Math.cos(r.heading) - dz * Math.sin(r.heading);
        if (Math.abs(latDot) < 3.2) steer += latDot > 0 ? -0.4 : 0.4;
      }
    }
    steer = clamp(steer, -1, 1);

    let targetSpeed = Infinity;
    for (let k = 0; k < 10; k++) {
      targetSpeed = Math.min(targetSpeed, track.samples[(r.index + k * 2) % track.count].maxSpeed);
    }
    targetSpeed = Math.min(targetSpeed * r.aiSkill, (r.spec.topSpeed / 3.6) * 0.99);

    let throttle = 0;
    let brake = 0;
    if (r.vLong < targetSpeed - 1.5) throttle = 1;
    else if (r.vLong > targetSpeed + 1.5) brake = clamp((r.vLong - targetSpeed) / 7, 0, 1);
    else throttle = 0.5;

    const handbrake = Math.abs(diff) > 0.9 && speed > 16;
    if (!r.onRoad) throttle = Math.min(throttle, 0.8);

    // stuck recovery
    if (speed < 2 && this.raceState === "racing") r.stuckTime += dt;
    else r.stuckTime = 0;
    if (r.stuckTime > 1.6) {
      const s = track.samples[r.index];
      r.pos.copy(s.p);
      r.vel.set(0, 0, 0);
      r.vLong = 0;
      r.heading = Math.atan2(s.t.x, s.t.z);
      r.stuckTime = 0;
    }

    return { throttle, brake, steer, handbrake, nitro: false };
  }

  private resolveCollisions() {
    const minDist = 2.5;
    for (let i = 0; i < this.racers.length; i++) {
      for (let j = i + 1; j < this.racers.length; j++) {
        const a = this.racers[i];
        const b = this.racers[j];
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > minDist || dist < 0.0001) continue;
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = minDist - dist;
        a.pos.x -= nx * overlap * 0.5;
        a.pos.z -= nz * overlap * 0.5;
        b.pos.x += nx * overlap * 0.5;
        b.pos.z += nz * overlap * 0.5;
        const rel = (b.vel.x - a.vel.x) * nx + (b.vel.z - a.vel.z) * nz;
        if (rel < 0) {
          const imp = -rel * 0.65;
          a.vel.x -= nx * imp;
          a.vel.z -= nz * imp;
          b.vel.x += nx * imp;
          b.vel.z += nz * imp;
          a.vel.multiplyScalar(0.94);
          b.vel.multiplyScalar(0.94);
          if ((a.isPlayer || b.isPlayer) && a.collisionCd <= 0) {
            const p = a.isPlayer ? a : b;
            p.collisionCd = 0.5;
            this.shake = Math.min(1.1, this.shake + Math.abs(rel) * 0.05);
            this.cb.onEvent({ type: "collision", value: Math.abs(rel) });
            this.audio.collision(Math.min(1, Math.abs(rel) / 20));
          }
        }
      }
    }
  }

  private updateRanking() {
    const order = [...this.racers].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return this.progressOf(b) - this.progressOf(a);
    });
    order.forEach((r, i) => (r.rank = i + 1));
    const p = this.player;
    if (this.raceState === "racing" && p.rank < this.prevRank) {
      const gained = this.prevRank - p.rank;
      this.overtakes += gained;
      p.score += 150 * gained;
      this.cb.onEvent({ type: "overtake", position: p.rank });
    }
    this.prevRank = p.rank;
  }

  private updateRubberBand(dt: number) {
    if (!this.player) return;
    const pProgress = this.progressOf(this.player);
    for (const r of this.racers) {
      if (r.isPlayer) continue;
      const diff = (pProgress - this.progressOf(r)) * this.track.segment;
      const target = r.baseSkill + clamp(diff / 500, -0.05, 0.09);
      r.aiSkill += (target - r.aiSkill) * Math.min(1, dt * 0.6);
    }
  }

  private completeRace() {
    const p = this.player;
    if (this.raceState === "finished") return;
    this.raceState = "finished";
    this.finishTimer = 2.6;
    this.audio.silence();
    p.finished = true;
    p.finishTime = this.raceTime;
    this.updateRanking();
    const position = p.rank;
    const total = this.racers.length;
    const posBonus = [1200, 850, 600, 420, 300, 220, 160, 120][position - 1] ?? 80;
    const driftPoints = Math.round(p.driftScore);
    const lapBonus = p.lapTimes.length * 180;
    const cleanBonus = p.invalidLaps === 0 ? 400 : 0;
    const overtakePts = this.overtakes * 150;
    const score = Math.round(posBonus + driftPoints + overtakePts + lapBonus + cleanBonus);
    const event = this.cfg.eventId ? getEvent(this.cfg.eventId) : undefined;
    const posFactor = position === 1 ? 1 : position === 2 ? 0.72 : position === 3 ? 0.52 : 0.32;
    let credits = 0;
    let xp = 0;
    if (this.cfg.mode === "career" && event) {
      credits = Math.round(event.reward * posFactor);
      xp = Math.round(event.xp * (position === 1 ? 1.25 : posFactor));
    } else if (this.cfg.mode === "quick") {
      credits = Math.round(1800 + posBonus * 1.5);
      xp = Math.round(140 + posBonus / 4);
    } else {
      credits = Math.round(900 + score / 25);
      xp = Math.round(90 + score / 30);
    }
    this.pendingResult = {
      mode: this.cfg.mode,
      trackId: this.cfg.trackId,
      carId: this.cfg.carId,
      eventId: this.cfg.eventId,
      position,
      total,
      totalTime: this.raceTime,
      bestLap: p.bestLap,
      lapTimes: [...p.lapTimes],
      score,
      credits,
      xp,
      topSpeed: Math.round(p.topSpeedSeen),
      driftScore: Math.round(p.driftScore),
      overtakes: this.overtakes,
      breakdown: [
        { label: "Finish position", value: posBonus },
        { label: "Drift & slides", value: driftPoints },
        { label: `Overtakes ×${this.overtakes}`, value: overtakePts },
        { label: "Laps completed", value: lapBonus },
        { label: "Clean race bonus", value: cleanBonus },
      ],
    };
    this.cb.onEvent({ type: "finish", position });
  }

  private updateVisuals(dt: number) {
    for (const r of this.racers) {
      const s = this.track.samples[r.index];
      r.groundY = s.p.y;
      const g = r.build.group;
      g.position.set(r.pos.x, s.p.y + 0.01, r.pos.z);
      const targetPitch = -Math.asin(clamp(s.t.y, -1, 1));
      r.pitch += (targetPitch - r.pitch) * Math.min(1, dt * 6 + 0.1);
      g.rotation.y = r.heading;
      g.rotation.x = r.pitch;
      const roll = clamp(-r.vLat * 0.012 - r.input.steer * 0.03 * clamp(Math.abs(r.vLong) / 30, 0, 1), -0.09, 0.09);
      g.rotation.z += (roll - g.rotation.z) * Math.min(1, dt * 8 + 0.1);
      for (const w of r.build.wheels) {
        if (w.front) w.pivot.rotation.y = r.steerAngle;
        w.spin.rotation.x += (r.vLong / 0.36) * dt;
      }
      r.build.brakeMat.emissiveIntensity = r.input.brake > 0.1 ? 4.5 : 1.1;
      r.build.headMat.emissiveIntensity = r.nitroActive ? 5 : 3.2;
    }
  }

  private updateCamera(dt: number) {
    if (!this.camera || !this.player) return;
    const p = this.player;
    const fwd = new THREE.Vector3(Math.sin(p.heading), 0, Math.cos(p.heading));
    const right = new THREE.Vector3(Math.cos(p.heading), 0, -Math.sin(p.heading));
    const speed01 = clamp(Math.abs(p.vLong) / (p.spec.topSpeed / 3.6), 0, 1);
    const cam = this.camera;
    let targetFov = 64;
    const finishedOrbit = this.raceState === "finished";

    if (this.cameraMode === "hood" && !finishedOrbit) {
      const desired = p.pos.clone().addScaledVector(fwd, 0.3).add(new THREE.Vector3(0, 1.2, 0));
      cam.position.lerp(desired, 1 - Math.exp(-24 * dt));
      this.camLook.lerp(p.pos.clone().addScaledVector(fwd, 45).add(new THREE.Vector3(0, 1.35, 0)), 1 - Math.exp(-16 * dt));
      targetFov = 72 + speed01 * 14;
    } else if (this.cameraMode === "cinematic" || finishedOrbit) {
      this.camAngle += dt * (finishedOrbit ? 0.45 : 0.22);
      const radius = finishedOrbit ? 10 : 12;
      const desired = p.pos
        .clone()
        .add(new THREE.Vector3(Math.sin(this.camAngle) * radius, finishedOrbit ? 3.4 : 4.8, Math.cos(this.camAngle) * radius));
      cam.position.lerp(desired, 1 - Math.exp(-3.5 * dt));
      this.camLook.lerp(p.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 1 - Math.exp(-6 * dt));
      targetFov = finishedOrbit ? 46 : 54;
    } else {
      const back = 8.5 + speed01 * 2.6;
      const height = 3.35 + speed01 * 1.0;
      const driftOff = clamp(-p.vLat * 0.06, -1.8, 1.8);
      const desired = p.pos
        .clone()
        .addScaledVector(fwd, -back)
        .addScaledVector(right, driftOff)
        .add(new THREE.Vector3(0, height, 0));
      cam.position.lerp(desired, 1 - Math.exp(-8 * dt));
      const lookTarget = p.pos.clone().addScaledVector(fwd, 9 + speed01 * 15).add(new THREE.Vector3(0, 1.15, 0));
      this.camLook.lerp(lookTarget, 1 - Math.exp(-9 * dt));
      targetFov = 63 + speed01 * 15;
    }

    this.shake = Math.max(0, this.shake - dt * 2.4);
    const shakeAmt = this.shake * 0.35 + (p.onRoad ? 0 : Math.min(0.14, Math.abs(p.vLong) * 0.004));
    if (shakeAmt > 0.001) {
      cam.position.x += (Math.random() - 0.5) * shakeAmt;
      cam.position.y += (Math.random() - 0.5) * shakeAmt;
      cam.position.z += (Math.random() - 0.5) * shakeAmt;
    }
    if (cam.position.y < p.pos.y + 0.95) cam.position.y = p.pos.y + 0.95;
    cam.lookAt(this.camLook);
    cam.fov += (targetFov - cam.fov) * (1 - Math.exp(-4 * dt));
    cam.updateProjectionMatrix();
  }

  private updateEffects(dt: number) {
    const p = this.player;
    if (!p) return;
    if (this.raceState === "racing" && p.driftAmount > 3.4 && Math.abs(p.vLong) > 11) {
      this.skidTimer += dt;
      if (this.skidTimer > 0.035) {
        this.skidTimer = 0;
        const fwd = new THREE.Vector3(Math.sin(p.heading), 0, Math.cos(p.heading));
        const right = new THREE.Vector3(Math.cos(p.heading), 0, -Math.sin(p.heading));
        for (const sx of [-1, 1]) {
          const pos = p.pos
            .clone()
            .addScaledVector(fwd, -1.35)
            .addScaledVector(right, sx * 0.85);
          pos.y = p.groundY + 0.22;
          this.spawnSkid(pos);
        }
      }
    }
    for (const s of this.skidPool) {
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.sprite.visible = false;
        s.mat.opacity = 0;
        continue;
      }
      s.sprite.position.addScaledVector(s.vel, dt);
      s.vel.multiplyScalar(0.95);
      s.vel.y += 0.5 * dt;
      const t = 1 - s.life / s.maxLife;
      s.sprite.scale.setScalar(1.4 + t * 3.4);
      s.mat.opacity = (1 - t) * 0.3;
    }
  }

  private spawnSkid(pos: THREE.Vector3) {
    if (!this.skidPool.length) return;
    const slot = this.skidPool[this.skidCursor % this.skidPool.length];
    this.skidCursor++;
    slot.life = 1.05;
    slot.maxLife = 1.05;
    slot.sprite.visible = true;
    slot.sprite.position.copy(pos);
    slot.sprite.scale.setScalar(1.4);
    slot.mat.opacity = 0.3;
    slot.vel.set((Math.random() - 0.5) * 1.6, 0.5 + Math.random() * 0.6, (Math.random() - 0.5) * 1.6);
  }

  private updateAudio() {
    if (!this.audio.ready) return;
    if (this.raceState !== "racing" || this.paused) {
      this.audio.setSkid(0);
      return;
    }
    const p = this.player;
    const speed01 = clamp(Math.abs(p.vLong) / (p.spec.topSpeed / 3.6), 0, 1);
    const gearSpan = p.spec.topSpeed / 3.6 / 6;
    const gear = clamp(Math.floor(Math.abs(p.vLong) / gearSpan) + 1, 1, 6);
    const rpm = clamp(0.2 + 0.8 * ((Math.abs(p.vLong) - (gear - 1) * gearSpan) / gearSpan), 0.15, 1);
    this.audio.setEngine(rpm, p.input.throttle, speed01);
    this.audio.setSkid(clamp((p.driftAmount - 2) / 10, 0, 1) + (p.onRoad ? 0 : 0.3));
  }

  private emitTelemetry() {
    if (!this.player || !this.cb) return;
    const p = this.player;
    const speedAbs = Math.abs(p.vLong);
    const topMs = p.spec.topSpeed / 3.6;
    const gearSpan = topMs / 6;
    const gear = clamp(Math.floor(speedAbs / gearSpan) + 1, 1, 6);
    const rpm = clamp(0.2 + 0.78 * ((speedAbs - (gear - 1) * gearSpan) / gearSpan) + p.input.throttle * 0.05, 0.12, 1);
    const dots: RacerDot[] = this.racers.map((r) => {
      const m = projectToMap(this.track, r.pos);
      return { id: r.id, x: m.x, y: m.y, isPlayer: r.isPlayer, color: r.spec.color };
    });
    this.cb.onTelemetry({
      speed: speedAbs * 3.6,
      rpm,
      gear,
      throttle: p.input.throttle,
      brake: p.input.brake,
      lap: Math.min(p.lap + 1, this.cfg.laps),
      laps: this.cfg.laps,
      position: p.rank,
      racers: this.racers.length,
      lapTime: p.started ? this.raceTime - p.lapStart : this.raceTime,
      bestLap: p.bestLap,
      lastLap: p.lapTimes.length ? p.lapTimes[p.lapTimes.length - 1] : 0,
      raceTime: this.raceTime,
      drift: p.driftScore,
      drifting: p.driftAmount > 3.2 && Math.abs(p.vLong) > 8,
      nitro: p.nitro,
      score: Math.round(p.score),
      offTrack: !p.onRoad,
      countdown: this.raceState === "countdown" ? Math.max(1, Math.ceil(this.countdown)) : 0,
      dots,
      camera: this.cameraMode,
      topSpeed: p.spec.topSpeed,
    });
  }

  /* ---------------------------------------------------------------- loop */

  private tick(now: number) {
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    if (this.mode === "showroom") {
      this.updateShowroom(dt);
      this.renderer.render(this.showScene, this.showCamera);
    } else if (this.scene) {
      if (!this.paused) this.updateRace(dt);
      this.renderer.render(this.scene, this.camera);
    }
  }

  private loop = () => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    this.tick(performance.now());
  };

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    const aspect = w / Math.max(h, 1);
    this.showCamera.aspect = aspect;
    this.showCamera.updateProjectionMatrix();
    if (this.camera) {
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
    }
  };

  private disposeRace() {
    if (this.scene) {
      for (const r of this.racers) {
        this.scene.remove(r.build.group);
        r.build.dispose();
      }
      this.racers = [];
      if (this.world) this.world.dispose();
      this.world = null;
      this.scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh || (o as THREE.Sprite).isSprite) {
          const mat = mesh.material as THREE.Material | THREE.Material[];
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
      this.raceEnv?.dispose();
      this.raceEnv = null;
      this.scene = null;
    }
    this.skidPool = [];
    this.pendingResult = null;
    this.audio.silence();
  }

  destroy() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.clearInterval(this.watchdog);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    this.resizeObs?.disconnect();
    this.disposeRace();
    if (this.showCar) {
      this.showCarGroup.remove(this.showCar.group);
      this.showCar.dispose();
    }
    this.showEnv?.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
