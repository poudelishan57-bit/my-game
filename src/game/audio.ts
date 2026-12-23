export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private engGain: GainNode | null = null;
  private engFilter: BiquadFilterNode | null = null;
  private oscA: OscillatorNode | null = null;
  private oscB: OscillatorNode | null = null;
  private whine: OscillatorNode | null = null;
  private whineGain: GainNode | null = null;
  private skidGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  muted = false;
  ready = false;

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;
    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.5;
    master.connect(ctx.destination);
    this.master = master;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 700;
    filter.Q.value = 5;
    const eg = ctx.createGain();
    eg.gain.value = 0;
    filter.connect(eg);
    eg.connect(master);
    this.engFilter = filter;
    this.engGain = eg;

    const a = ctx.createOscillator();
    a.type = "sawtooth";
    a.frequency.value = 60;
    const b = ctx.createOscillator();
    b.type = "square";
    b.frequency.value = 42;
    const bGain = ctx.createGain();
    bGain.gain.value = 0.45;
    a.connect(filter);
    b.connect(bGain);
    bGain.connect(filter);
    a.start();
    b.start();
    this.oscA = a;
    this.oscB = b;

    const whine = ctx.createOscillator();
    whine.type = "sine";
    whine.frequency.value = 500;
    const wg = ctx.createGain();
    wg.gain.value = 0;
    whine.connect(wg);
    wg.connect(master);
    whine.start();
    this.whine = whine;
    this.whineGain = wg;

    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;

    const skidSrc = ctx.createBufferSource();
    skidSrc.buffer = buf;
    skidSrc.loop = true;
    const skidFilter = ctx.createBiquadFilter();
    skidFilter.type = "bandpass";
    skidFilter.frequency.value = 2400;
    skidFilter.Q.value = 3;
    const sg = ctx.createGain();
    sg.gain.value = 0;
    skidSrc.connect(skidFilter);
    skidFilter.connect(sg);
    sg.connect(master);
    skidSrc.start();
    this.skidGain = sg;

    const windSrc = ctx.createBufferSource();
    windSrc.buffer = buf;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "lowpass";
    windFilter.frequency.value = 800;
    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start();
    this.windGain = windGain;

    this.ready = true;
  }

  private set(param: AudioParam | null, value: number, tc = 0.08) {
    if (!param || !this.ctx) return;
    param.setTargetAtTime(value, this.ctx.currentTime, tc);
  }

  setEngine(rpm: number, throttle: number, speed01: number) {
    if (!this.ctx) return;
    const f = 46 + rpm * 185;
    this.set(this.oscA?.frequency ?? null, f, 0.05);
    this.set(this.oscB?.frequency ?? null, f * 0.5, 0.05);
    this.set(this.engFilter?.frequency ?? null, 340 + rpm * 2400 + throttle * 500, 0.09);
    this.set(this.engGain?.gain ?? null, 0.028 + throttle * 0.045 + rpm * 0.02, 0.12);
    this.set(this.whine?.frequency ?? null, 520 + speed01 * 2600, 0.12);
    this.set(this.whineGain?.gain ?? null, 0.002 + speed01 * 0.012, 0.18);
    this.set(this.windGain?.gain ?? null, speed01 * speed01 * 0.07, 0.2);
  }

  setSkid(amount: number) {
    this.set(this.skidGain?.gain ?? null, Math.min(1, Math.max(0, amount)) * 0.085, 0.05);
  }

  silence() {
    this.set(this.engGain?.gain ?? null, 0, 0.1);
    this.set(this.skidGain?.gain ?? null, 0, 0.1);
    this.set(this.windGain?.gain ?? null, 0, 0.1);
    this.set(this.whineGain?.gain ?? null, 0, 0.1);
  }

  private burst(strength: number, freq: number, dur: number) {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = freq;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.02, strength), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  collision(strength = 0.3) {
    this.burst(Math.min(0.5, 0.12 + strength * 0.4), 520, 0.32);
  }

  click() {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.value = 1180;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  setMuted(m: boolean) {
    this.muted = m;
    this.set(this.master?.gain ?? null, m ? 0 : 0.5, 0.05);
  }

  dispose() {
    this.silence();
    if (this.ctx) void this.ctx.close();
    this.ctx = null;
    this.ready = false;
  }
}
