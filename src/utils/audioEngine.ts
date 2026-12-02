/**
 * Web Audio API sound design, intro autoplay management, session volume state,
 * and interactive UI sound hierarchy.
 */

export type SfxKind = 'cta' | 'project' | 'nav' | 'social' | '3d' | 'control';

export interface AudioStateSnapshot {
  playing: boolean;
  muted: boolean;
  volume: number;
  source: 'none' | 'synth' | 'file';
  unlocked: boolean;
}

const SESSION_VOLUME_KEY = 'kaif_audio_volume';
const SESSION_MUTED_KEY = 'kaif_audio_muted';

function readSessionVolume(): number {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return 0.78;
    const raw = window.sessionStorage.getItem(SESSION_VOLUME_KEY);
    if (!raw) return 0.78;
    const parsed = Number.parseFloat(raw);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) return parsed;
  } catch {
    // ignore storage restrictions
  }
  return 0.78;
}

function readSessionMuted(): boolean {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return false;
    return window.sessionStorage.getItem(SESSION_MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

function persistSessionAudio(volume: number, muted: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    window.sessionStorage.setItem(SESSION_VOLUME_KEY, String(volume));
    window.sessionStorage.setItem(SESSION_MUTED_KEY, muted ? '1' : '0');
  } catch {
    // ignore storage restrictions
  }
}

class CinematicAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private sfxBus: GainNode | null = null;
  private customAudio: HTMLAudioElement | null = null;
  private ambientCleanup: (() => void) | null = null;
  private introDroneCleanup: (() => void) | null = null;

  private muted = readSessionMuted();
  private volume = readSessionVolume();
  private playingAmbient = false;
  private introDroneActive = false;
  private introDroneDisposeTimer: number | null = null;
  private unlockPromise: Promise<boolean> | null = null;
  private autoplayPromise: Promise<boolean> | null = null;
  private startingAmbientPromise: Promise<boolean> | null = null;
  private activeSource: 'none' | 'synth' | 'file' = 'none';
  private activeSfxVoices = 0;
  private lastClickSfxAt = 0;
  private lastSnapshotKey = '';
  private listeners = new Set<(snapshot: AudioStateSnapshot) => void>();

  public subscribe(listener: (snapshot: AudioStateSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): AudioStateSnapshot {
    return {
      playing: this.playingAmbient,
      muted: this.muted,
      volume: this.volume,
      source: this.activeSource,
      unlocked: this.ctx?.state === 'running',
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    const key = `${snap.playing}|${snap.muted}|${snap.volume}|${snap.source}|${snap.unlocked}`;
    if (key === this.lastSnapshotKey) return;
    this.lastSnapshotKey = key;
    this.listeners.forEach((fn) => fn(snap));
  }

  private initGraph(): { ctx: AudioContext; master: GainNode; sfx: GainNode } | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.ctx.onstatechange = () => {
        this.emit();
      };
    }

    if (!this.limiter) {
      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.setValueAtTime(-9, this.ctx.currentTime);
      this.limiter.knee.setValueAtTime(12, this.ctx.currentTime);
      this.limiter.ratio.setValueAtTime(10, this.ctx.currentTime);
      this.limiter.attack.setValueAtTime(0.002, this.ctx.currentTime);
      this.limiter.release.setValueAtTime(0.12, this.ctx.currentTime);
      this.limiter.connect(this.ctx.destination);
    }

    if (!this.masterGain) {
      this.masterGain = this.ctx.createGain();
      const target = this.muted ? 0 : this.volume * 0.95;
      this.masterGain.gain.setValueAtTime(target, this.ctx.currentTime);
      this.masterGain.connect(this.limiter);
    }

    if (!this.sfxBus) {
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.setValueAtTime(1.0, this.ctx.currentTime);
      this.sfxBus.connect(this.masterGain);
    }

    return { ctx: this.ctx, master: this.masterGain, sfx: this.sfxBus };
  }

  private ensureContext(allowResume = true): { ctx: AudioContext; master: GainNode; sfx: GainNode } | null {
    const graph = this.initGraph();
    if (!graph) return null;
    if (allowResume && graph.ctx.state === 'suspended') {
      graph.ctx.resume().catch(() => {});
    }
    return graph;
  }

  private primeSilentUnlockBuffer(ctx: AudioContext): void {
    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Ignore if browser rejects buffer start while suspended
    }
  }

  public tryAutoplayContext(): Promise<boolean> {
    if (this.autoplayPromise) return this.autoplayPromise;
    const graph = this.initGraph();
    if (!graph) return Promise.resolve(false);
    if (graph.ctx.state === 'running') {
      this.emit();
      return Promise.resolve(true);
    }

    this.autoplayPromise = (async () => {
      try {
        this.primeSilentUnlockBuffer(graph.ctx);
        await Promise.race([
          graph.ctx.resume(),
          new Promise<void>((resolve) => window.setTimeout(resolve, 180)),
        ]);
      } catch {
        // Autoplay blocked by browser policy
      }
      const running = (graph.ctx.state as AudioContextState) === 'running';
      this.emit();
      this.autoplayPromise = null;
      return running;
    })();

    return this.autoplayPromise;
  }

  public unlockContext(): Promise<boolean> {
    const graph = this.initGraph();
    if (!graph) return Promise.resolve(false);
    if (graph.ctx.state === 'running') {
      this.emit();
      return Promise.resolve(true);
    }

    // Always kick silent buffer + resume synchronously inside the current user gesture call stack
    this.primeSilentUnlockBuffer(graph.ctx);
    const resumeCall = graph.ctx.resume().catch(() => {});

    if (this.unlockPromise) return this.unlockPromise;

    this.unlockPromise = (async () => {
      try {
        await Promise.race([
          resumeCall,
          new Promise<void>((resolve) => window.setTimeout(resolve, 300)),
        ]);
      } catch {
        // ignore
      }
      const running = (graph.ctx.state as AudioContextState) === 'running';
      this.emit();
      this.unlockPromise = null;
      return running;
    })();

    return this.unlockPromise;
  }

  private syncMasterGain(): void {
    const effective = this.muted ? 0 : this.volume;
    if (this.customAudio) {
      // Balance background music below sharp UI sound effects
      this.customAudio.volume = Math.max(0, Math.min(1, effective * 0.45));
    }
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(effective * 0.95, this.ctx.currentTime, 0.045);
    }
  }

  public setVolume(nextVolume: number): void {
    this.volume = Math.max(0, Math.min(1, Number(nextVolume.toFixed(2))));
    if (this.volume > 0 && this.muted) {
      this.muted = false;
    }
    persistSessionAudio(this.volume, this.muted);
    this.syncMasterGain();
    this.emit();
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    persistSessionAudio(this.volume, this.muted);
    this.syncMasterGain();
    this.emit();
  }

  private trackVoice(durationSec: number): boolean {
    if (this.activeSfxVoices >= 6) return false;
    this.activeSfxVoices += 1;
    window.setTimeout(() => {
      this.activeSfxVoices = Math.max(0, this.activeSfxVoices - 1);
    }, Math.ceil(durationSec * 1000) + 40);
    return true;
  }

  // --- Intro 5-Stage Cinematic Sound Design (Highest Priority in Hierarchy) ---

  public playIntroDeepImpact(): void {
    if (this.muted) return;
    const audio = this.ensureContext();
    if (!audio || audio.ctx.state !== 'running') return;
    const { ctx, sfx } = audio;
    const now = ctx.currentTime;

    // Deep sub-bass drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(108, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 1.25);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.72, now + 0.025);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
    sub.connect(subGain);
    subGain.connect(sfx);
    sub.start(now);
    sub.stop(now + 1.6);

    // Subtle dark brass/harmonic swell
    const swell = ctx.createOscillator();
    const swellFilter = ctx.createBiquadFilter();
    const swellGain = ctx.createGain();
    swell.type = 'sawtooth';
    swell.frequency.setValueAtTime(73.42, now);
    swellFilter.type = 'lowpass';
    swellFilter.frequency.setValueAtTime(260, now);
    swellFilter.frequency.exponentialRampToValueAtTime(85, now + 1.2);
    swellGain.gain.setValueAtTime(0.001, now);
    swellGain.gain.linearRampToValueAtTime(0.18, now + 0.04);
    swellGain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
    swell.connect(swellFilter);
    swellFilter.connect(swellGain);
    swellGain.connect(sfx);
    swell.start(now);
    swell.stop(now + 1.3);
  }

  public startIntroDrone(): void {
    if (this.playingAmbient) return;
    if (this.introDroneActive && this.ctx?.state === 'running') return;

    this.stopIntroDrone(true);
    const audio = this.ensureContext(false);
    if (!audio || audio.ctx.state !== 'running') return;
    const { ctx, master } = audio;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.linearRampToValueAtTime(520, now + 3.4);

    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.001, now);
    droneGain.gain.linearRampToValueAtTime(0.24, now + 0.9);
    filter.connect(droneGain);
    droneGain.connect(master);

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(73.42, now); // D2
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(110.0, now); // A2
    osc2.detune.setValueAtTime(7, now);
    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(146.83, now); // D3

    osc1.connect(filter);
    osc2.connect(filter);
    osc3.connect(filter);
    osc1.start(now);
    osc2.start(now);
    osc3.start(now);

    this.introDroneActive = true;

    const disposeNodes = () => {
      [osc1, osc2, osc3].forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore
        }
      });
      try {
        filter.disconnect();
        droneGain.disconnect();
      } catch {
        // ignore
      }
    };

    this.introDroneCleanup = () => {
      this.introDroneActive = false;
      if (this.introDroneDisposeTimer !== null) {
        window.clearTimeout(this.introDroneDisposeTimer);
        this.introDroneDisposeTimer = null;
      }
      try {
        const t = ctx.currentTime;
        droneGain.gain.setTargetAtTime(0.0001, t, 0.18);
        this.introDroneDisposeTimer = window.setTimeout(() => {
          this.introDroneDisposeTimer = null;
          disposeNodes();
        }, 520);
      } catch {
        disposeNodes();
      }
    };
  }

  public stopIntroDrone(immediate = false): void {
    this.introDroneActive = false;
    if (this.introDroneDisposeTimer !== null) {
      window.clearTimeout(this.introDroneDisposeTimer);
      this.introDroneDisposeTimer = null;
    }
    if (this.introDroneCleanup) {
      this.introDroneCleanup();
      this.introDroneCleanup = null;
    }
    if (immediate && this.ctx) {
      // Nothing else needed; cleanup stops oscillators smoothly without stacking
    }
  }

  public playScanWhoosh(): void {
    if (this.muted) return;
    const audio = this.ensureContext();
    if (!audio || audio.ctx.state !== 'running') return;
    const { ctx, sfx } = audio;
    const now = ctx.currentTime;

    // Sweeping laser beam filter noise
    const bufferSize = Math.floor(ctx.sampleRate * 1.65);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.Q.setValueAtTime(4.2, now);
    bandpass.frequency.setValueAtTime(160, now);
    bandpass.frequency.exponentialRampToValueAtTime(2200, now + 1.15);
    bandpass.frequency.exponentialRampToValueAtTime(340, now + 1.6);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.55);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.62);

    noise.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(sfx);
    noise.start(now);
    noise.stop(now + 1.64);

    // Subtle rising scanner tone
    const scanOsc = ctx.createOscillator();
    const scanGain = ctx.createGain();
    scanOsc.type = 'sine';
    scanOsc.frequency.setValueAtTime(220, now);
    scanOsc.frequency.exponentialRampToValueAtTime(660, now + 1.3);
    scanGain.gain.setValueAtTime(0.001, now);
    scanGain.gain.linearRampToValueAtTime(0.09, now + 0.5);
    scanGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.45);
    scanOsc.connect(scanGain);
    scanGain.connect(sfx);
    scanOsc.start(now);
    scanOsc.stop(now + 1.5);
  }

  public playLogoMetallicImpact(): void {
    if (this.muted) return;
    const audio = this.ensureContext();
    if (!audio || audio.ctx.state !== 'running') return;
    const { ctx, sfx } = audio;
    const now = ctx.currentTime;

    // Punchy cinematic low hit
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(155, now);
    sub.frequency.exponentialRampToValueAtTime(30, now + 1.05);
    subGain.gain.setValueAtTime(0.78, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
    sub.connect(subGain);
    subGain.connect(sfx);
    sub.start(now);
    sub.stop(now + 1.45);

    // Sharp transient crack for metallic precision
    const snap = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snap.type = 'triangle';
    snap.frequency.setValueAtTime(1120, now);
    snap.frequency.exponentialRampToValueAtTime(180, now + 0.08);
    snapGain.gain.setValueAtTime(0.32, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    snap.connect(snapGain);
    snapGain.connect(sfx);
    snap.start(now);
    snap.stop(now + 0.12);

    // Metallic chrome harmonic chord (D5 - A5 - E6 - B6)
    const partials = [293.66, 440, 659.25, 987.77, 1318.5];
    partials.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((idx - 2) * 8, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.15 / (idx + 1), now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 2.3);
      osc.connect(gain);
      gain.connect(sfx);
      osc.start(now);
      osc.stop(now + 2.35);
    });
  }

  public playEnterTransition(): void {
    this.stopIntroDrone();
    if (this.muted) return;
    const audio = this.ensureContext();
    if (!audio || audio.ctx.state !== 'running') return;
    const { ctx, sfx } = audio;
    const now = ctx.currentTime;

    [146.83, 220, 293.66, 440].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11 / (i * 0.4 + 1), now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.4);
      osc.connect(gain);
      gain.connect(sfx);
      osc.start(now);
      osc.stop(now + 1.45);
    });
  }

  // --- Click-Only Interactive UI SFX Hierarchy (Zero Hover Audio) ---

  public playClickSfx(kind: SfxKind): void {
    if (this.muted || this.volume <= 0) return;
    const nowMs = performance.now();
    if (nowMs - this.lastClickSfxAt < 75) return;

    const audio = this.ensureContext(true);
    if (!audio) return;
    const { ctx, sfx } = audio;
    if (ctx.state === 'suspended') {
      this.primeSilentUnlockBuffer(ctx);
      ctx.resume().catch(() => {});
    }
    if (this.activeSfxVoices >= 4) return;
    if (!this.trackVoice(0.22)) return;

    this.lastClickSfxAt = nowMs;
    const t = ctx.currentTime;

    if (kind === 'cta') {
      // Important CTA: punchy low transient + decisive chrome fifth confirmation
      const low = ctx.createOscillator();
      const lowGain = ctx.createGain();
      low.type = 'sine';
      low.frequency.setValueAtTime(230, t);
      low.frequency.exponentialRampToValueAtTime(66, t + 0.13);
      lowGain.gain.setValueAtTime(0.46, t);
      lowGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      low.connect(lowGain);
      lowGain.connect(sfx);
      low.start(t);
      low.stop(t + 0.16);

      const hi = ctx.createOscillator();
      const hiGain = ctx.createGain();
      hi.type = 'triangle';
      hi.frequency.setValueAtTime(587.33, t);
      hi.frequency.setValueAtTime(880, t + 0.042);
      hiGain.gain.setValueAtTime(0.27, t);
      hiGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.19);
      hi.connect(hiGain);
      hiGain.connect(sfx);
      hi.start(t);
      hi.stop(t + 0.2);
      return;
    }

    if (kind === 'project') {
      // Project opening / card click: distinctive soft futuristic activation bloom
      const base = ctx.createOscillator();
      const shimmer = ctx.createOscillator();
      const gain = ctx.createGain();
      base.type = 'sine';
      shimmer.type = 'triangle';
      base.frequency.setValueAtTime(329.63, t);
      base.frequency.exponentialRampToValueAtTime(493.88, t + 0.13);
      shimmer.frequency.setValueAtTime(659.25, t);
      shimmer.frequency.exponentialRampToValueAtTime(987.77, t + 0.14);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.28, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.19);
      base.connect(gain);
      shimmer.connect(gain);
      gain.connect(sfx);
      base.start(t);
      shimmer.start(t);
      base.stop(t + 0.2);
      shimmer.stop(t + 0.2);
      return;
    }

    if (kind === 'nav') {
      // Navigation: ultra-clean precision interface click
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(980, t);
      osc.frequency.exponentialRampToValueAtTime(620, t + 0.048);
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      osc.connect(gain);
      gain.connect(sfx);
      osc.start(t);
      osc.stop(t + 0.06);
      return;
    }

    if (kind === '3d') {
      // Interactive 3D pulse click
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      overtone.type = 'triangle';
      osc.frequency.setValueAtTime(310, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.16);
      overtone.frequency.setValueAtTime(930, t);
      overtone.frequency.exponentialRampToValueAtTime(620, t + 0.14);
      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.18);
      osc.connect(gain);
      overtone.connect(gain);
      gain.connect(sfx);
      osc.start(t);
      overtone.start(t);
      osc.stop(t + 0.19);
      overtone.stop(t + 0.19);
      return;
    }

    if (kind === 'social') {
      // Contact icon click: crisp metallic chime tick
      const chime = ctx.createOscillator();
      const gain = ctx.createGain();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(784, t);
      chime.frequency.setValueAtTime(1174.66, t + 0.032);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.12);
      chime.connect(gain);
      gain.connect(sfx);
      chime.start(t);
      chime.stop(t + 0.13);
      return;
    }

    // Normal button ('control'): crisp subtle mechanical + digital click
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(360, t);
    body.frequency.exponentialRampToValueAtTime(125, t + 0.055);
    bodyGain.gain.setValueAtTime(0.3, t);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, t + 0.068);
    body.connect(bodyGain);
    bodyGain.connect(sfx);
    body.start(t);
    body.stop(t + 0.075);

    const ping = ctx.createOscillator();
    const pingGain = ctx.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(1080, t);
    pingGain.gain.setValueAtTime(0.18, t);
    pingGain.gain.exponentialRampToValueAtTime(0.001, t + 0.052);
    ping.connect(pingGain);
    pingGain.connect(sfx);
    ping.start(t);
    ping.stop(t + 0.06);
  }

  // --- Main Portfolio Ambient Soundscape ---

  public startAmbientMusic(customTrackUrl?: string): Promise<boolean> {
    if (this.playingAmbient) return Promise.resolve(true);
    if (this.startingAmbientPromise) return this.startingAmbientPromise;

    this.stopIntroDrone();

    // Begin synchronous user-gesture unlock before any async work
    const unlockTask = this.unlockContext();

    this.startingAmbientPromise = (async () => {
      try {
        if (customTrackUrl) {
          try {
            const headRes = await fetch(customTrackUrl, { method: 'HEAD' });
            const contentType = headRes.headers.get('content-type') || '';
            if (headRes.ok && contentType.startsWith('audio/')) {
              const audioEl = new Audio(customTrackUrl);
              audioEl.loop = true;
              audioEl.volume = this.muted ? 0 : this.volume * 0.45;
              await audioEl.play();
              this.customAudio = audioEl;
              this.playingAmbient = true;
              this.activeSource = 'file';
              this.emit();
              return true;
            }
          } catch {
            // Fall through cleanly to procedural ambient synthesizer
          }
        }

        const unlocked = await unlockTask;
        if (!unlocked || this.playingAmbient) {
          return this.playingAmbient;
        }

        const audio = this.initGraph();
        if (!audio || audio.ctx.state !== 'running') return false;
        const { ctx, master } = audio;
        const now = ctx.currentTime;

    // Balanced underneath interactive SFX (0.36 max bus)
    const ambientBus = ctx.createGain();
    ambientBus.gain.setValueAtTime(0.001, now);
    ambientBus.gain.linearRampToValueAtTime(0.36, now + 1.6);
    ambientBus.connect(master);

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(420, now);
    padFilter.Q.setValueAtTime(0.9, now);
    padFilter.connect(ambientBus);

    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.frequency.setValueAtTime(0.08, now);
    lfoDepth.gain.setValueAtTime(175, now);
    lfo.connect(lfoDepth);
    lfoDepth.connect(padFilter.frequency);
    lfo.start(now);

    const voices = [
      { freq: 73.42, type: 'sine' as OscillatorType, level: 0.34, detune: 0 }, // D2 sub
      { freq: 110.0, type: 'triangle' as OscillatorType, level: 0.2, detune: -4 }, // A2
      { freq: 146.83, type: 'triangle' as OscillatorType, level: 0.16, detune: 5 }, // D3
      { freq: 174.61, type: 'sine' as OscillatorType, level: 0.12, detune: -3 }, // F3
      { freq: 329.63, type: 'sine' as OscillatorType, level: 0.08, detune: 4 }, // E4
    ];

    const oscs: OscillatorNode[] = [];
    const voiceGains: GainNode[] = [];

    voices.forEach((v) => {
      const osc = ctx.createOscillator();
      osc.type = v.type;
      osc.frequency.setValueAtTime(v.freq, now);
      osc.detune.setValueAtTime(v.detune, now);
      const vg = ctx.createGain();
      vg.gain.setValueAtTime(v.level, now);
      osc.connect(vg);
      vg.connect(padFilter);
      osc.start(now);
      oscs.push(osc);
      voiceGains.push(vg);
    });

    const bellNotes = [587.33, 659.25, 440.0, 523.25, 392.0];
    let stepIndex = 0;
    const bellTimer = window.setInterval(() => {
      if (!this.playingAmbient || this.muted || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      const freq = bellNotes[stepIndex % bellNotes.length];
      stepIndex += 1;

      const bellOsc = ctx.createOscillator();
      const bellGain = ctx.createGain();
      bellOsc.type = 'sine';
      bellOsc.frequency.setValueAtTime(freq, t);
      bellGain.gain.setValueAtTime(0.0001, t);
      bellGain.gain.linearRampToValueAtTime(0.075, t + 0.12);
      bellGain.gain.exponentialRampToValueAtTime(0.0002, t + 3.2);
      bellOsc.connect(bellGain);
      bellGain.connect(ambientBus);
      bellOsc.start(t);
      bellOsc.stop(t + 3.3);
    }, 3400);

    this.ambientCleanup = () => {
      window.clearInterval(bellTimer);
      try {
        const stopAt = ctx.currentTime;
        ambientBus.gain.setTargetAtTime(0.0001, stopAt, 0.22);
        window.setTimeout(() => {
          oscs.forEach((o) => {
            try {
              o.stop();
              o.disconnect();
            } catch {
              // ignore
            }
          });
          voiceGains.forEach((g) => {
            try {
              g.disconnect();
            } catch {
              // ignore
            }
          });
          try {
            lfo.stop();
            lfo.disconnect();
            lfoDepth.disconnect();
            padFilter.disconnect();
            ambientBus.disconnect();
          } catch {
            // ignore
          }
        }, 600);
      } catch {
        // ignore
      }
    };

        this.playingAmbient = true;
        this.activeSource = 'synth';
        this.syncMasterGain();
        this.emit();
        return true;
      } finally {
        this.startingAmbientPromise = null;
      }
    })();

    return this.startingAmbientPromise;
  }

  public stopAmbientMusic(): void {
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio.currentTime = 0;
      this.customAudio = null;
    }
    if (this.ambientCleanup) {
      this.ambientCleanup();
      this.ambientCleanup = null;
    }
    this.playingAmbient = false;
    this.activeSource = 'none';
    this.emit();
  }
}

export const audioEngine = new CinematicAudioEngine();
