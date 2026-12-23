import { useCallback, useEffect, useRef, useState } from "react";
import { GameEngine, type GameEvent, type RaceConfig, type RaceResult, type Telemetry } from "@/game/engine";
import { getCar, type CareerEvent } from "@/game/data";
import { applyResult, levelOf, loadProfile, ownsCar, resetProfile, saveProfile, type Profile } from "@/game/profile";
import { Career, Garage, MainMenu, Setup } from "@/components/Menus";
import { Hud, type Toast } from "@/components/Hud";
import { TouchControls, type TouchAction } from "@/components/TouchControls";
import { HowToPlay, PauseOverlay, ResultsOverlay, SettingsModal } from "@/components/Overlays";

type Screen = "menu" | "garage" | "career" | "setup" | "race" | "results";
type SetupMode = "quick" | "timetrial" | "drift";

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [profile, setProfile] = useState<Profile>(() => loadProfile());
  const profileRef = useRef(profile);
  const [screen, setScreen] = useState<Screen>("menu");
  const [carId, setCarId] = useState<string>(() => profile.ownedCars[0] ?? "vortex");
  const carIdRef = useRef(carId);
  const [garageBack, setGarageBack] = useState<Screen>("menu");
  const [setupMode, setSetupMode] = useState<SetupMode>("quick");
  const [telemetry, setTelemetry] = useState<Telemetry | null>(null);
  const [result, setResult] = useState<RaceResult | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [paused, setPaused] = useState(false);
  const [modal, setModal] = useState<null | "settings" | "howto">(null);
  const [hitKey, setHitKey] = useState(0);
  const [newBestLap, setNewBestLap] = useState(false);
  const [touchMode, setTouchMode] = useState(false);
  const [lastCfg, setLastCfg] = useState<RaceConfig | null>(null);
  const toastId = useRef(0);

  /* keep refs fresh */
  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);
  useEffect(() => {
    carIdRef.current = carId;
  }, [carId]);
  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  /* engine lifecycle */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const engine = new GameEngine(el);
    engineRef.current = engine;
    engine.setQuality(profileRef.current.settings.quality);
    engine.setMuted(profileRef.current.settings.muted);
    engine.setCameraMode(profileRef.current.settings.camera);
    engine.setShowroomShift(window.innerWidth > 900 ? -2.8 : 0);
    engine.showShowroom(carIdRef.current);
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* settings -> engine */
  useEffect(() => {
    const e = engineRef.current;
    if (!e) return;
    e.setQuality(profile.settings.quality);
    e.setMuted(profile.settings.muted);
    e.setCameraMode(profile.settings.camera);
  }, [profile.settings]);

  /* pause -> engine */
  useEffect(() => {
    engineRef.current?.setPaused(paused);
  }, [paused]);

  /* showroom sync */
  useEffect(() => {
    const e = engineRef.current;
    if (!e) return;
    if (screen === "race" || screen === "results") return;
    e.showShowroom(carId);
    const wide = window.innerWidth > 900;
    e.setShowroomShift(wide ? (screen === "garage" ? 0 : screen === "menu" ? -2.8 : -1.6) : 0);
  }, [carId, screen]);

  /* touch detection */
  useEffect(() => {
    const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    const hasTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
    setTouchMode(coarse || hasTouch || profile.settings.touch);
  }, [profile.settings.touch]);

  const pushToast = useCallback((text: string, sub: string | undefined, tone: Toast["tone"]) => {
    const id = ++toastId.current;
    setToasts((prev) => [...prev.slice(-2), { id, text, sub, tone }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 2300);
  }, []);

  const handleEvent = useCallback(
    (ev: GameEvent) => {
      switch (ev.type) {
        case "go":
          pushToast("GO!", undefined, "go");
          break;
        case "lap":
          pushToast(`Lap ${ev.value}`, ev.text, "accent");
          break;
        case "overtake":
          pushToast("Overtake", `P${ev.position}`, "gold");
          break;
        case "collision":
          setHitKey((k) => k + 1);
          break;
        default:
          break;
      }
    },
    [pushToast]
  );

  const finishRace = useCallback((r: RaceResult) => {
    const prevBest = profileRef.current.bestLaps[r.trackId];
    setNewBestLap(r.bestLap > 0 && (!prevBest || r.bestLap < prevBest));
    setProfile((prev) => applyResult(prev, r));
    setResult(r);
    setScreen("results");
    setPaused(false);
  }, []);

  const startRace = useCallback(
    (cfg: RaceConfig) => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.audio.unlock();
      engine.audio.click();
      setLastCfg(cfg);
      setTelemetry(null);
      setResult(null);
      setToasts([]);
      setPaused(false);
      setNewBestLap(false);
      setScreen("race");
      engine.startRace(cfg, {
        onTelemetry: (t) => setTelemetry(t),
        onEvent: handleEvent,
        onFinish: finishRace,
        onPauseRequest: () => setPaused((p) => !p),
      });
    },
    [finishRace, handleEvent]
  );

  const navigate = useCallback((s: Screen) => {
    setScreen(s);
    setModal(null);
    if (s !== "race" && s !== "results") {
      setPaused(false);
      setResult(null);
      engineRef.current?.showShowroom(carIdRef.current);
    }
  }, []);

  const openGarage = useCallback((from: Screen) => {
    setGarageBack(from);
    setScreen("garage");
  }, []);

  const selectCar = useCallback((id: string) => {
    setCarId(id);
    engineRef.current?.audio.click();
  }, []);

  const buyCar = useCallback((id: string) => {
    const car = getCar(id);
    const p = profileRef.current;
    if (ownsCar(p, id) || p.credits < car.price || levelOf(p) < car.level) return;
    setProfile((prev) => ({ ...prev, credits: prev.credits - car.price, ownedCars: [...prev.ownedCars, id] }));
    setCarId(id);
    engineRef.current?.audio.click();
  }, []);

  const updateSettings = useCallback((patch: Partial<Profile["settings"]>) => {
    setProfile((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const toggleMute = useCallback(() => {
    setProfile((prev) => ({ ...prev, settings: { ...prev.settings, muted: !prev.settings.muted } }));
    engineRef.current?.audio.unlock();
  }, []);

  const handleReset = useCallback(() => {
    const fresh = resetProfile();
    setProfile(fresh);
    setCarId("vortex");
    carIdRef.current = "vortex";
    setModal(null);
    setPaused(false);
    navigate("menu");
  }, [navigate]);

  const startCareer = useCallback(
    (e: CareerEvent) => {
      startRace({
        trackId: e.trackId,
        carId: carIdRef.current,
        mode: "career",
        laps: e.laps,
        opponents: e.opponents,
        difficulty: e.difficulty,
        eventId: e.id,
      });
    },
    [startRace]
  );

  const rematch = useCallback(() => {
    if (lastCfg) startRace(lastCfg);
    else navigate("menu");
  }, [lastCfg, navigate, startRace]);

  const quitToMenu = useCallback(() => {
    setPaused(false);
    setResult(null);
    setTelemetry(null);
    navigate("menu");
  }, [navigate]);

  const onTouch = useCallback((action: TouchAction, pressed: boolean) => {
    engineRef.current?.setTouch(action, pressed);
  }, []);

  const car = getCar(carId);

  return (
    <div className="relative h-full w-full overflow-hidden bg-ink">
      <div ref={containerRef} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-0 z-[5] vignette" />
      <div className="pointer-events-none absolute inset-0 z-[5] grain" />

      {screen === "menu" && (
        <MainMenu
          profile={profile}
          carId={carId}
          muted={profile.settings.muted}
          onMode={(m) => {
            setSetupMode(m);
            setScreen("setup");
          }}
          onNavigate={(s) => navigate(s)}
          onMute={toggleMute}
          onSettings={() => setModal("settings")}
          onHowTo={() => setModal("howto")}
        />
      )}

      {screen === "garage" && (
        <Garage
          profile={profile}
          selectedId={carId}
          onSelect={selectCar}
          onBuy={buyCar}
          onBack={() => navigate(garageBack === "garage" ? "menu" : garageBack)}
          onRace={() => {
            setSetupMode("quick");
            setScreen("setup");
          }}
          muted={profile.settings.muted}
          onMute={toggleMute}
          onSettings={() => setModal("settings")}
        />
      )}

      {screen === "career" && (
        <Career
          profile={profile}
          carId={carId}
          onStart={startCareer}
          onBack={() => navigate("menu")}
          onGarage={() => openGarage("career")}
          muted={profile.settings.muted}
          onMute={toggleMute}
          onSettings={() => setModal("settings")}
        />
      )}

      {screen === "setup" && (
        <Setup
          mode={setupMode}
          profile={profile}
          initialCar={carId}
          onBack={() => navigate("menu")}
          onGarage={() => openGarage("setup")}
          onStart={(cfg) => startRace(cfg)}
          muted={profile.settings.muted}
          onMute={toggleMute}
          onSettings={() => setModal("settings")}
        />
      )}

      {screen === "race" && telemetry && (
        <Hud
          t={telemetry}
          trackId={lastCfg?.trackId ?? "aurora"}
          carName={car.name}
          modeLabel={lastCfg?.mode === "career" ? "Career" : lastCfg?.mode === "timetrial" ? "Time trial" : lastCfg?.mode === "drift" ? "Drift trial" : "Quick race"}
          toasts={toasts}
          onPause={() => setPaused(true)}
          muted={profile.settings.muted}
          onToggleMute={toggleMute}
          touchMode={touchMode}
        />
      )}

      {screen === "race" && touchMode && !paused && <TouchControls onPress={onTouch} />}

      {screen === "race" && paused && (
        <PauseOverlay
          settings={profile.settings}
          onChange={updateSettings}
          onResume={() => setPaused(false)}
          onRestart={() => {
            setPaused(false);
            if (lastCfg) startRace(lastCfg);
          }}
          onQuit={quitToMenu}
          onReset={handleReset}
        />
      )}

      {screen === "results" && result && (
        <ResultsOverlay
          result={result}
          profile={profile}
          newBestLap={newBestLap}
          onRematch={rematch}
          onMenu={quitToMenu}
          onGarage={() => openGarage("menu")}
        />
      )}

      {modal === "settings" && (
        <SettingsModal settings={profile.settings} onChange={updateSettings} onClose={() => setModal(null)} onReset={handleReset} />
      )}
      {modal === "howto" && <HowToPlay onClose={() => setModal(null)} />}

      {hitKey > 0 && <div key={hitKey} className="pointer-events-none absolute inset-0 z-30 bg-danger/35 anim-hit" />}
    </div>
  );
}
