// Procedural Web Audio API synthesizer for NATTUVERSE (zero external copyrighted audio files!)
import { KeralaRadioSynth } from './radioSynth';
import type { SoundProfileId } from '../data/vehicleEcosystem';
import type { VehicleSoundProfile } from '../vehicles/vehicleRigMath';

export type AnySoundProfile = VehicleSoundProfile | SoundProfileId;

export class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineHarmOsc: OscillatorNode | null = null;
  private engineHarmGain: GainNode | null = null;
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
  private soundProfile: AnySoundProfile = 'commuter_i4';
  private previewTimer: number | null = null;

  setSoundProfile(profile: AnySoundProfile): void {
    this.soundProfile = profile;
  }

  getSoundProfile(): AnySoundProfile {
    return this.soundProfile;
  }

  setSirenActive(active: boolean): void {
    this.sirenActive = active;
    if (!active && this.sirenGain && this.ctx) {
      this.sirenGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    }
  }

  isSirenActive(): boolean {
    return this.sirenActive;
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
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      this.ctx = ctx;
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.45;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Primary + sub + upper harmonic/turbo oscillators
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 55;

      const subOsc = ctx.createOscillator();
      subOsc.type = 'triangle';
      subOsc.frequency.value = 27.5;
      const subGain = ctx.createGain();
      subGain.gain.value = 0.55;

      const harmOsc = ctx.createOscillator();
      harmOsc.type = 'sine';
      harmOsc.frequency.value = 165;
      const harmGain = ctx.createGain();
      harmGain.gain.value = 0.0;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 280;

      const eGain = ctx.createGain();
      eGain.gain.value = 0.0;

      osc.connect(filter);
      subOsc.connect(subGain);
      subGain.connect(filter);
      harmOsc.connect(harmGain);
      harmGain.connect(eGain);
      filter.connect(eGain);
      eGain.connect(master);

      osc.start();
      subOsc.start();
      harmOsc.start();

      this.engineOsc = osc;
      this.engineSubOsc = subOsc;
      this.engineHarmOsc = harmOsc;
      this.engineHarmGain = harmGain;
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

  /** Plays a short live engine/exhaust preview chirp for the Garage / Vehicle Gallery. */
  previewSound(profile: AnySoundProfile): void {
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

    if (profile === 'f1_v10') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, t0);
      osc.frequency.exponentialRampToValueAtTime(640, t0 + 0.55);
      sub.type = 'sawtooth';
      sub.frequency.setValueAtTime(330, t0);
      sub.frequency.exponentialRampToValueAtTime(960, t0 + 0.55);
      filter.frequency.value = 2600;
    } else if (profile === 'gt_v8' || profile === 'muscle_v8') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(profile === 'gt_v8' ? 74 : 46, t0);
      osc.frequency.exponentialRampToValueAtTime(profile === 'gt_v8' ? 230 : 145, t0 + 0.58);
      sub.type = 'square';
      sub.frequency.setValueAtTime(profile === 'gt_v8' ? 37 : 23, t0);
      sub.frequency.exponentialRampToValueAtTime(profile === 'gt_v8' ? 115 : 72, t0 + 0.58);
      filter.frequency.value = 680;
    } else if (profile === 'ev_hyper' || profile === 'ev_quiet') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(profile === 'ev_hyper' ? 210 : 150, t0);
      osc.frequency.exponentialRampToValueAtTime(profile === 'ev_hyper' ? 860 : 500, t0 + 0.65);
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(profile === 'ev_hyper' ? 420 : 300, t0);
      sub.frequency.exponentialRampToValueAtTime(profile === 'ev_hyper' ? 1720 : 1000, t0 + 0.65);
      filter.frequency.value = 1800;
    } else if (profile === 'auto_3w') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(52, t0);
      osc.frequency.linearRampToValueAtTime(112, t0 + 0.55);
      sub.type = 'sawtooth';
      sub.frequency.setValueAtTime(26, t0);
      sub.frequency.linearRampToValueAtTime(56, t0 + 0.55);
      filter.frequency.value = 420;
    } else if (profile === 'motocross_2t' || profile === 'motorcycle' || profile === 'scooter') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(profile === 'scooter' ? 92 : 76, t0);
      osc.frequency.exponentialRampToValueAtTime(profile === 'scooter' ? 195 : 260, t0 + 0.55);
      sub.type = 'square';
      sub.frequency.setValueAtTime(profile === 'scooter' ? 46 : 38, t0);
      sub.frequency.exponentialRampToValueAtTime(130, t0 + 0.55);
      filter.frequency.value = 880;
    } else if (
      profile === 'diesel_bus' ||
      profile === 'diesel_truck' ||
      profile === 'diesel_heavy' ||
      profile === 'diesel_suv'
    ) {
      const heavy = profile !== 'diesel_suv';
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(heavy ? 31 : 42, t0);
      osc.frequency.linearRampToValueAtTime(heavy ? 68 : 96, t0 + 0.65);
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(heavy ? 15.5 : 21, t0);
      sub.frequency.linearRampToValueAtTime(heavy ? 34 : 48, t0 + 0.65);
      filter.frequency.value = heavy ? 240 : 320;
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
      osc.frequency.setValueAtTime(profile === 'vintage_i4' ? 48 : 60, t0);
      osc.frequency.exponentialRampToValueAtTime(profile === 'turbo_coupe' ? 210 : 160, t0 + 0.58);
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(28, t0);
      sub.frequency.exponentialRampToValueAtTime(84, t0 + 0.58);
      filter.frequency.value = profile === 'turbo_coupe' ? 880 : 520;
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
    if (profile === 'diesel_heavy' || profile === 'diesel_bus' || profile === 'diesel_truck') {
      this.playAirBrakeHiss();
    }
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
    g.gain.linearRampToValueAtTime(0.068, now + 0.03);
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
    profileOverride?: AnySoundProfile
  ): void {
    if (
      !this.ctx ||
      !this.engineOsc ||
      !this.engineSubOsc ||
      !this.engineHarmOsc ||
      !this.engineHarmGain ||
      !this.engineFilter ||
      !this.engineGain ||
      !this.rainGain
    ) {
      return;
    }
    if (this.ctx.state === 'suspended' && active && !this.muted) {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    if (!active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.12);
      this.engineHarmGain.gain.setTargetAtTime(0, now, 0.08);
      if (this.sirenGain) this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
      this.rainGain.gain.setTargetAtTime(rainIntensity * 0.06, now, 0.25);
      return;
    }

    const prof: AnySoundProfile = profileOverride ?? (isEv ? 'ev_quiet' : this.soundProfile);
    const rpmNorm = Math.max(0, Math.min(1, (rpm - 900) / 5600));
    let harmVol = 0;

    if (prof === 'f1_v10') {
      // High-revving screaming Formula V10 harmonic stack
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = 'sawtooth';
      this.engineHarmOsc.type = 'triangle';
      const f = 195 + rpmNorm * 390 + speedKmh * 0.65;
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.035);
      this.engineSubOsc.frequency.setTargetAtTime(f * 1.5, now, 0.035);
      this.engineHarmOsc.frequency.setTargetAtTime(f * 2.0, now, 0.035);
      this.engineFilter.frequency.setTargetAtTime(1400 + rpmNorm * 2200, now, 0.045);
      this.engineGain.gain.setTargetAtTime(Math.min(0.105, 0.03 + speedKmh * 0.00038), now, 0.06);
      harmVol = 0.042;
    } else if (prof === 'gt_v8') {
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = 'square';
      const f = 68 + rpmNorm * 168;
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.05);
      this.engineSubOsc.frequency.setTargetAtTime(f * 0.5, now, 0.05);
      this.engineHarmOsc.frequency.setTargetAtTime(f * 1.5, now, 0.05);
      this.engineFilter.frequency.setTargetAtTime(420 + rpmNorm * 980, now, 0.06);
      this.engineGain.gain.setTargetAtTime(Math.min(0.11, 0.032 + speedKmh * 0.00048), now, 0.07);
      harmVol = 0.025;
    } else if (prof === 'muscle_v8') {
      // Deep loping American V8 rumble
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = 'square';
      const lope = speedKmh < 12 ? Math.sin(now * 18) * 3.8 : 0;
      const f = 41 + rpmNorm * 114 + lope;
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.06);
      this.engineSubOsc.frequency.setTargetAtTime(f * 0.5, now, 0.06);
      this.engineFilter.frequency.setTargetAtTime(240 + rpmNorm * 580, now, 0.07);
      this.engineGain.gain.setTargetAtTime(Math.min(0.115, 0.038 + speedKmh * 0.0005), now, 0.08);
    } else if (prof === 'turbo_coupe') {
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = 'triangle';
      this.engineHarmOsc.type = 'sine';
      const f = 54 + rpmNorm * 138;
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.055);
      this.engineSubOsc.frequency.setTargetAtTime(f * 0.5, now, 0.055);
      // Subtle turbo spool whistle above mid-RPM
      this.engineHarmOsc.frequency.setTargetAtTime(980 + rpmNorm * 1450, now, 0.08);
      this.engineFilter.frequency.setTargetAtTime(340 + rpmNorm * 720, now, 0.07);
      this.engineGain.gain.setTargetAtTime(Math.min(0.1, 0.026 + speedKmh * 0.0005), now, 0.07);
      harmVol = rpmNorm > 0.35 ? (rpmNorm - 0.35) * 0.028 : 0;
    } else if (prof === 'ev_hyper') {
      this.engineOsc.type = 'sine';
      this.engineSubOsc.type = 'triangle';
      this.engineHarmOsc.type = 'sine';
      const f = 175 + speedKmh * 6.4;
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.07);
      this.engineSubOsc.frequency.setTargetAtTime(f * 2.0, now, 0.07);
      this.engineHarmOsc.frequency.setTargetAtTime(f * 3.0, now, 0.07);
      this.engineFilter.frequency.setTargetAtTime(1200 + speedKmh * 14, now, 0.08);
      this.engineGain.gain.setTargetAtTime(Math.min(0.07, 0.012 + speedKmh * 0.00045), now, 0.09);
      harmVol = Math.min(0.022, speedKmh * 0.00018);
    } else if (prof === 'ev_quiet') {
      this.engineOsc.type = 'sine';
      this.engineSubOsc.type = 'sine';
      const f = 128 + speedKmh * 4.4;
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.08);
      this.engineSubOsc.frequency.setTargetAtTime(f * 2.0, now, 0.08);
      this.engineFilter.frequency.setTargetAtTime(900 + speedKmh * 10, now, 0.08);
      this.engineGain.gain.setTargetAtTime(Math.min(0.055, 0.008 + speedKmh * 0.0005), now, 0.1);
    } else if (prof === 'auto_3w') {
      this.engineOsc.type = 'square';
      this.engineSubOsc.type = 'sawtooth';
      const chug = Math.sin(now * 28) * 3.5;
      const f = 44 + rpmNorm * 68 + chug;
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.05);
      this.engineSubOsc.frequency.setTargetAtTime(f * 0.5, now, 0.05);
      this.engineFilter.frequency.setTargetAtTime(280 + rpmNorm * 320, now, 0.08);
      this.engineGain.gain.setTargetAtTime(Math.min(0.085, 0.024 + speedKmh * 0.0007), now, 0.08);
    } else if (prof === 'motocross_2t' || prof === 'motorcycle' || prof === 'scooter') {
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = prof === 'scooter' ? 'triangle' : 'square';
      const f =
        (prof === 'scooter' ? 84 : prof === 'motocross_2t' ? 76 : 62) +
        rpmNorm * (prof === 'scooter' ? 120 : 185);
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.045);
      this.engineSubOsc.frequency.setTargetAtTime(f * 0.5, now, 0.045);
      this.engineFilter.frequency.setTargetAtTime(460 + rpmNorm * 820, now, 0.07);
      this.engineGain.gain.setTargetAtTime(Math.min(0.088, 0.02 + speedKmh * 0.00055), now, 0.08);
    } else if (prof === 'diesel_bus' || prof === 'diesel_truck' || prof === 'diesel_heavy') {
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = 'triangle';
      const baseF = prof === 'diesel_truck' ? 28 : 32;
      const f = baseF + rpmNorm * 48;
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.09);
      this.engineSubOsc.frequency.setTargetAtTime(f * 0.5, now, 0.09);
      this.engineFilter.frequency.setTargetAtTime(160 + rpmNorm * 250, now, 0.1);
      this.engineGain.gain.setTargetAtTime(Math.min(0.125, 0.038 + speedKmh * 0.0007), now, 0.1);
    } else if (prof === 'diesel_suv') {
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = 'triangle';
      const f = 39 + rpmNorm * 70;
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.08);
      this.engineSubOsc.frequency.setTargetAtTime(f * 0.5, now, 0.08);
      this.engineFilter.frequency.setTargetAtTime(210 + rpmNorm * 340, now, 0.08);
      this.engineGain.gain.setTargetAtTime(Math.min(0.1, 0.028 + speedKmh * 0.0006), now, 0.08);
    } else if (prof === 'vintage_i4') {
      this.engineOsc.type = 'triangle';
      this.engineSubOsc.type = 'sawtooth';
      const putter = Math.sin(now * 20) * 2.2;
      const f = 42 + rpmNorm * 82 + putter;
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.08);
      this.engineSubOsc.frequency.setTargetAtTime(f * 0.5, now, 0.08);
      this.engineFilter.frequency.setTargetAtTime(240 + rpmNorm * 340, now, 0.09);
      this.engineGain.gain.setTargetAtTime(Math.min(0.085, 0.022 + speedKmh * 0.00055), now, 0.09);
    } else if (prof === 'police_v6') {
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = 'triangle';
      const f = 54 + rpmNorm * 130;
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.06);
      this.engineSubOsc.frequency.setTargetAtTime(f * 0.5, now, 0.06);
      this.engineFilter.frequency.setTargetAtTime(320 + rpmNorm * 620, now, 0.07);
      this.engineGain.gain.setTargetAtTime(Math.min(0.1, 0.026 + speedKmh * 0.00052), now, 0.08);
    } else {
      // Modern petrol commuter I4
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = 'triangle';
      const f = 48 + rpmNorm * 116;
      this.engineOsc.frequency.setTargetAtTime(f, now, 0.07);
      this.engineSubOsc.frequency.setTargetAtTime(f * 0.5, now, 0.07);
      this.engineFilter.frequency.setTargetAtTime(290 + rpmNorm * 580, now, 0.08);
      this.engineGain.gain.setTargetAtTime(Math.min(0.095, 0.024 + speedKmh * 0.00058), now, 0.08);
    }

    this.engineHarmGain.gain.setTargetAtTime(harmVol, now, 0.08);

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
    const heavy =
      this.soundProfile === 'diesel_heavy' ||
      this.soundProfile === 'diesel_bus' ||
      this.soundProfile === 'diesel_truck';
    const bike =
      this.soundProfile === 'motocross_2t' ||
      this.soundProfile === 'motorcycle' ||
      this.soundProfile === 'scooter';
    const freqs = heavy
      ? [185, 233]
      : this.soundProfile === 'police_v6'
        ? [440, 554]
        : bike
          ? [520, 620]
          : this.soundProfile === 'auto_3w'
            ? [420, 510]
            : this.soundProfile === 'vintage_i4'
              ? [310, 390]
              : [392, 494];
    for (const freq of freqs) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = heavy ? 'sawtooth' : 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.02);
      gain.gain.linearRampToValueAtTime(0.001, now + (heavy ? 0.36 : 0.28));
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + (heavy ? 0.38 : 0.3));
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
