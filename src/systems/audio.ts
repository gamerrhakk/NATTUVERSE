// Procedural Web Audio API synthesizer for NATTUVERSE: Kerala (zero external audio files!)
import { KeralaRadioSynth } from './radioSynth';
import type { SoundProfileId } from '../data/vehicleEcosystem';

export class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private radio = new KeralaRadioSynth();
  private radioEnabled = true;
  private radioStationId = 'nadanpattu-folk';
  private radioVolume = 0.65;
  private radioActive = false;
  private muted = false;
  private unlocked = false;
  private lastBellTime = 0;
  private lastBrakeHissTime = 0;
  private sirenActive = false;
  private soundProfile: SoundProfileId = 'auto_3w';
  private previewTimer: number | null = null;

  setSoundProfile(profile: SoundProfileId): void {
    this.soundProfile = profile;
  }

  setSirenActive(active: boolean): void {
    this.sirenActive = active;
    if (!active && this.sirenGain && this.ctx) {
      this.sirenGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    }
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.45, this.ctx.currentTime, 0.08);
    }
    this.radio.setState({
      enabled: this.radioEnabled,
      stationId: this.radioStationId,
      volume: this.radioVolume,
      muted: this.muted,
      active: this.radioActive,
    });
  }

  setRadioState(enabled: boolean, stationId: string, volume: number, active: boolean): void {
    this.radioEnabled = enabled;
    this.radioStationId = stationId;
    this.radioVolume = volume;
    this.radioActive = active;
    this.radio.setState({
      enabled,
      stationId,
      volume,
      muted: this.muted,
      active,
    });
  }

  unlock(): void {
    if (this.unlocked) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      this.ctx = ctx;
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.45;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Primary + harmonic engine oscillators
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 55;
      const subOsc = ctx.createOscillator();
      subOsc.type = 'triangle';
      subOsc.frequency.value = 27.5;
      const subGain = ctx.createGain();
      subGain.gain.value = 0.55;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      const eGain = ctx.createGain();
      eGain.gain.value = 0.0;
      osc.connect(filter);
      subOsc.connect(subGain);
      subGain.connect(filter);
      filter.connect(eGain);
      eGain.connect(master);
      osc.start();
      subOsc.start();
      this.engineOsc = osc;
      this.engineSubOsc = subOsc;
      this.engineFilter = filter;
      this.engineGain = eGain;

      // Emergency siren oscillator (pulsed in update)
      const siren = ctx.createOscillator();
      siren.type = 'triangle';
      siren.frequency.value = 660;
      const sGain = ctx.createGain();
      sGain.gain.value = 0;
      siren.connect(sGain);
      sGain.connect(master);
      siren.start();
      this.sirenOsc = siren;
      this.sirenGain = sGain;

      // Reusable filtered white-noise buffer (monsoon rain & air brakes)
      const bufSize = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buf;

      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = buf;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 950;
      rainFilter.Q.value = 0.65;
      const rGain = ctx.createGain();
      rGain.gain.value = 0;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rGain);
      rGain.connect(master);
      rainSrc.start();
      this.rainGain = rGain;

      this.radio.attach(ctx, master);
      this.radio.setState({
        enabled: this.radioEnabled,
        stationId: this.radioStationId,
        volume: this.radioVolume,
        muted: this.muted,
        active: this.radioActive,
      });

      this.unlocked = true;
    } catch {
      // Ignore Web Audio blocks cleanly
    }
  }

  /** Plays a short live preview chirp for the Vehicle Gallery. */
  previewSound(profile: SoundProfileId): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const prev = this.soundProfile;
    this.soundProfile = profile;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    if (profile === 'ev_quiet') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, t0);
      osc.frequency.exponentialRampToValueAtTime(520, t0 + 0.65);
      sub.type = 'sine';
      sub.frequency.setValueAtTime(320, t0);
      sub.frequency.exponentialRampToValueAtTime(1040, t0 + 0.65);
      filter.frequency.value = 1400;
    } else if (profile === 'auto_3w') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(52, t0);
      osc.frequency.linearRampToValueAtTime(112, t0 + 0.55);
      sub.type = 'sawtooth';
      sub.frequency.setValueAtTime(26, t0);
      sub.frequency.linearRampToValueAtTime(56, t0 + 0.55);
      filter.frequency.value = 420;
    } else if (profile === 'motorcycle' || profile === 'scooter') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(profile === 'scooter' ? 92 : 68, t0);
      osc.frequency.exponentialRampToValueAtTime(profile === 'scooter' ? 195 : 210, t0 + 0.55);
      sub.type = 'square';
      sub.frequency.setValueAtTime(profile === 'scooter' ? 46 : 34, t0);
      sub.frequency.exponentialRampToValueAtTime(105, t0 + 0.55);
      filter.frequency.value = 780;
    } else if (profile === 'diesel_heavy' || profile === 'diesel_suv') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(profile === 'diesel_heavy' ? 32 : 42, t0);
      osc.frequency.linearRampToValueAtTime(profile === 'diesel_heavy' ? 68 : 96, t0 + 0.65);
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(profile === 'diesel_heavy' ? 16 : 21, t0);
      sub.frequency.linearRampToValueAtTime(48, t0 + 0.65);
      filter.frequency.value = 260;
    } else if (profile === 'emergency') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, t0);
      osc.frequency.linearRampToValueAtTime(980, t0 + 0.32);
      osc.frequency.linearRampToValueAtTime(640, t0 + 0.64);
      sub.type = 'sine';
      sub.frequency.value = 320;
      filter.frequency.value = 1800;
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(60, t0);
      osc.frequency.exponentialRampToValueAtTime(165, t0 + 0.58);
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(30, t0);
      sub.frequency.exponentialRampToValueAtTime(82, t0 + 0.58);
      filter.frequency.value = 540;
    }

    filter.type = 'lowpass';
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.linearRampToValueAtTime(0.14, t0 + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.72);
    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t0);
    sub.start(t0);
    osc.stop(t0 + 0.76);
    sub.stop(t0 + 0.76);
    if (profile === 'diesel_heavy') this.playAirBrakeHiss();
    if (this.previewTimer) window.clearTimeout(this.previewTimer);
    this.previewTimer = window.setTimeout(() => {
      this.soundProfile = prev;
    }, 800);
  }

  playAirBrakeHiss(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuf || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastBrakeHissTime < 1.8) return;
    this.lastBrakeHissTime = now;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2600;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.065, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.36);
  }

  update(
    rpm: number,
    speedKmh: number,
    isEv: boolean,
    rainIntensity: number,
    active: boolean,
    profileOverride?: SoundProfileId
  ): void {
    if (!this.ctx || !this.engineOsc || !this.engineSubOsc || !this.engineFilter || !this.engineGain || !this.rainGain) return;
    if (this.ctx.state === 'suspended' && active && !this.muted) {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    if (!active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.12);
      if (this.sirenGain) this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
      this.rainGain.gain.setTargetAtTime(rainIntensity * 0.06, now, 0.25);
      return;
    }

    const prof: SoundProfileId = profileOverride ?? (isEv ? 'ev_quiet' : this.soundProfile);
    const rpmNorm = Math.max(0, Math.min(1, (rpm - 900) / 5600));

    if (prof === 'ev_quiet') {
      this.engineOsc.type = 'sine';
      this.engineSubOsc.type = 'sine';
      const f = 128 + speedKmh * 4.4;
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.08);
      this.engineSubOsc.frequency.setTargetAtTime(f * 2.0, now, 0.08);
      this.engineFilter.frequency.setTargetAtTime(900 + speedKmh * 10, now, 0.08);
      this.engineGain.gain.setTargetAtTime(Math.min(0.055, 0.008 + speedKmh * 0.0005), now, 0.1);
    } else if (prof === 'auto_3w') {
      // Iconic Kerala 3-wheeler putt-putt chug
      this.engineOsc.type = 'square';
      this.engineSubOsc.type = 'sawtooth';
      const chug = Math.sin(now * 28) * 3.5;
      const f = 44 + rpmNorm * 68 + chug;
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.05);
      this.engineSubOsc.frequency.setTargetAtTime(f * 0.5, now, 0.05);
      this.engineFilter.frequency.setTargetAtTime(280 + rpmNorm * 320, now, 0.08);
      this.engineGain.gain.setTargetAtTime(Math.min(0.085, 0.024 + speedKmh * 0.0007), now, 0.08);
    } else if (prof === 'motorcycle' || prof === 'scooter') {
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = prof === 'scooter' ? 'triangle' : 'square';
      const f = (prof === 'scooter' ? 84 : 62) + rpmNorm * (prof === 'scooter' ? 120 : 148);
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.05);
      this.engineSubOsc.frequency.setTargetAtTime(f * 0.5, now, 0.05);
      this.engineFilter.frequency.setTargetAtTime(420 + rpmNorm * 720, now, 0.08);
      this.engineGain.gain.setTargetAtTime(Math.min(0.085, 0.02 + speedKmh * 0.00055), now, 0.08);
    } else if (prof === 'diesel_heavy') {
      // Deep turbo-diesel rumble for Kerala lorries & buses
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = 'triangle';
      const f = 31 + rpmNorm * 48;
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.09);
      this.engineSubOsc.frequency.setTargetAtTime(f * 0.5, now, 0.09);
      this.engineFilter.frequency.setTargetAtTime(165 + rpmNorm * 260, now, 0.1);
      this.engineGain.gain.setTargetAtTime(Math.min(0.12, 0.036 + speedKmh * 0.0007), now, 0.1);
    } else if (prof === 'diesel_suv') {
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = 'triangle';
      const f = 39 + rpmNorm * 70;
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.08);
      this.engineSubOsc.frequency.setTargetAtTime(f * 0.5, now, 0.08);
      this.engineFilter.frequency.setTargetAtTime(210 + rpmNorm * 340, now, 0.08);
      this.engineGain.gain.setTargetAtTime(Math.min(0.1, 0.028 + speedKmh * 0.0006), now, 0.08);
    } else {
      // Warm petrol car / coupe
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = 'triangle';
      const f = 48 + rpmNorm * 116;
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.07);
      this.engineSubOsc.frequency.setTargetAtTime(f * 0.5, now, 0.07);
      this.engineFilter.frequency.setTargetAtTime(290 + rpmNorm * 580, now, 0.08);
      this.engineGain.gain.setTargetAtTime(Math.min(0.095, 0.024 + speedKmh * 0.00058), now, 0.08);
    }

    // Pulsing hi-lo / wail emergency siren when enabled
    if (this.sirenOsc && this.sirenGain) {
      if (this.sirenActive && !this.muted) {
        const wail = 690 + Math.sin(now * 6.2) * 260;
        this.sirenOsc.frequency.setTargetAtTime(wail, now, 0.03);
        this.sirenGain.gain.setTargetAtTime(0.075, now, 0.05);
      } else {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }

    this.rainGain.gain.setTargetAtTime(rainIntensity * 0.18, now, 0.25);
  }

  playHorn(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs =
      this.soundProfile === 'diesel_heavy'
        ? [196, 247]
        : this.soundProfile === 'motorcycle' || this.soundProfile === 'scooter'
          ? [520, 620]
          : this.soundProfile === 'auto_3w'
            ? [420, 510]
            : [392, 494];
    for (const freq of freqs) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = this.soundProfile === 'diesel_heavy' ? 'sawtooth' : 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.02);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  }

  playCrossingBell(elapsed: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    if (elapsed - this.lastBellTime < 0.72) return;
    this.lastBellTime = elapsed;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 1120;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  playChime(variant: 'discover' | 'mission'): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = variant === 'mission' ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
    notes.forEach((n, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.value = n;
      const t0 = now + idx * 0.08;
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.14, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t0);
      osc.stop(t0 + 0.58);
    });
  }

  dispose(): void {
    this.radio.dispose();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
