import { getStationById, RadioPatternId } from '../data/radioStations';

// Procedural Web Audio synthesizer for traditional Kerala folk, temple percussion & vintage radio
export class KeralaRadioSynth {
  private ctx: AudioContext | null = null;
  private radioGain: GainNode | null = null;
  private toneFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private timerId: number | null = null;
  private nextStepTime = 0;
  private stepIndex = 0;
  private phraseIndex = 0;

  private enabled = true;
  private active = false;
  private muted = false;
  private volume = 0.65;
  private stationId = 'nadanpattu-folk';
  private pattern: RadioPatternId = 'nadanpattu_folk';
  private bpm = 98;

  public attach(ctx: AudioContext, destination: AudioNode): void {
    if (this.ctx === ctx) return;
    this.ctx = ctx;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 6800;
    filter.Q.value = 0.6;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    filter.connect(gain);
    gain.connect(destination);

    this.toneFilter = filter;
    this.radioGain = gain;

    // Reusable 0.35s noise buffer for cymbals, drum transient & radio tuning sweep
    const len = Math.floor(ctx.sampleRate * 0.35);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;

    this.applyStationFilter();
    this.syncGainAndScheduler();
  }

  public setState(params: {
    enabled: boolean;
    stationId: string;
    volume: number;
    muted: boolean;
    active: boolean;
  }): void {
    const stationChanged = this.stationId !== params.stationId;
    const turnedOn = !this.enabled && params.enabled;

    this.enabled = params.enabled;
    this.stationId = params.stationId;
    this.volume = Math.max(0, Math.min(1, params.volume));
    this.muted = params.muted;
    this.active = params.active;

    const station = getStationById(params.stationId);
    this.pattern = station.patternId;
    this.bpm = station.bpm;

    if (stationChanged || turnedOn) {
      this.stepIndex = 0;
      this.applyStationFilter();
      if (this.ctx && this.enabled && !this.muted && this.active) {
        this.nextStepTime = Math.max(this.ctx.currentTime + 0.08, this.nextStepTime);
        this.playTuningBurst();
      }
    }

    this.syncGainAndScheduler();
  }

  private applyStationFilter(): void {
    if (!this.ctx || !this.toneFilter) return;
    const isAm = this.pattern === 'akashvani_retro';
    this.toneFilter.frequency.setTargetAtTime(isAm ? 2900 : 6600, this.ctx.currentTime, 0.06);
  }

  private syncGainAndScheduler(): void {
    if (!this.ctx || !this.radioGain) return;
    const shouldPlay = this.enabled && !this.muted && this.active && this.volume > 0.01;
    const targetGain = shouldPlay ? this.volume * 0.42 : 0;
    this.radioGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.09);

    if (shouldPlay && this.timerId === null) {
      this.nextStepTime = this.ctx.currentTime + 0.06;
      this.timerId = window.setInterval(this.scheduleAhead, 55);
    } else if (!shouldPlay && this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private playTuningBurst(): void {
    if (!this.ctx || !this.toneFilter || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, t);
    bp.frequency.exponentialRampToValueAtTime(2800, t + 0.14);
    bp.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.toneFilter);
    src.start(t);
    src.stop(t + 0.17);
  }

  private scheduleAhead = (): void => {
    if (!this.ctx || !this.toneFilter) return;
    if (this.ctx.state === 'suspended') return;
    const lookahead = 0.16;
    while (this.nextStepTime < this.ctx.currentTime + lookahead) {
      this.triggerStep(this.stepIndex, this.nextStepTime);
      const stepDuration = 60 / this.bpm / 4; // 16th note
      this.nextStepTime += stepDuration;
      this.stepIndex += 1;
      if (this.stepIndex % 16 === 0) {
        this.phraseIndex = (this.phraseIndex + 1) % 4;
      }
    }
  };

  private triggerStep(step: number, t: number): void {
    switch (this.pattern) {
      case 'chenda_pooram':
        this.scheduleChendaPooram(step % 16, t);
        break;
      case 'nadanpattu_folk':
        this.scheduleNadanpattu(step % 16, t);
        break;
      case 'mappila_oppana':
        this.scheduleMappilaOppana(step % 12, t);
        break;
      case 'sopana_raga':
        this.scheduleSopanaRaga(step % 16, t);
        break;
      case 'akashvani_retro':
        this.scheduleAkashvaniRetro(step % 16, t);
        break;
    }
  }

  private scheduleChendaPooram(s: number, t: number): void {
    // Deep Chenda Valanthala thump
    if (s === 0 || s === 4 || s === 8 || s === 10 || s === 12) {
      this.playDrum(t, 128, 58, 0.24, s === 0 ? 0.42 : 0.3);
    }
    // Sharp Edanthala stick cracks (Chempada / Pandi groove)
    if (s === 2 || s === 3 || s === 6 || s === 7 || s === 11 || s === 14 || s === 15) {
      this.playStickHit(t, s === 15 ? 0.26 : 0.19);
    }
    // Ilathalam bronze cymbals
    if (s === 0 || s === 4 || s === 8 || s === 12) {
      this.playIlathalam(t, s === 0 ? 0.16 : 0.11);
    }
    // Periodic Kombu brass horn call every 2nd bar
    if (this.phraseIndex % 2 === 1 && (s === 0 || s === 6)) {
      const freq = s === 0 ? 196 : 293.66;
      this.playBrassKombu(t, freq, 0.48, 0.14);
    }
  }

  private scheduleNadanpattu(s: number, t: number): void {
    // Vanchipattu wooden oar clack + warm Udukku hourglass drum
    if (s === 0 || s === 6 || s === 8 || s === 14) {
      this.playDrum(t, 165, 96, 0.16, 0.25);
    }
    if (s === 4 || s === 12) {
      this.playWoodTap(t, 0.18);
    }
    if (s === 2 || s === 10) {
      this.playUdukkuSweep(t, 0.14);
    }
    // Mohanam pentatonic bamboo flute melody (C4 D4 E4 G4 A4 C5)
    const melodyA = [523.25, 0, 587.33, 0, 659.25, 0, 783.99, 659.25, 587.33, 0, 523.25, 0, 440, 0, 523.25, 0];
    const melodyB = [659.25, 0, 783.99, 0, 880, 0, 783.99, 659.25, 587.33, 0, 659.25, 0, 523.25, 0, 392, 0];
    const line = this.phraseIndex % 2 === 0 ? melodyA : melodyB;
    const freq = line[s];
    if (freq > 0) {
      this.playFluteNote(t, freq, 0.26, 0.16);
    }
    if (s === 0) {
      this.playDroneTone(t, 130.81, 0.85, 0.09);
    }
  }

  private scheduleMappilaOppana(s: number, t: number): void {
    // 6/8 Malabar Duff frame-drum & clapping rhythm
    if (s === 0 || s === 6) {
      this.playDrum(t, 150, 82, 0.18, 0.34);
    }
    if (s === 3 || s === 5 || s === 9 || s === 11) {
      this.playDuffRim(t, s === 3 || s === 9 ? 0.2 : 0.13);
    }
    // Harmonium + Oud plucked Hijaz/Malabar motif (D4 Eb4 F#4 G4 A4 Bb4 D5)
    const melodyA = [587.33, 0, 466.16, 440, 0, 392, 369.99, 0, 392, 440, 0, 311.13];
    const melodyB = [440, 0, 466.16, 587.33, 0, 466.16, 440, 0, 392, 369.99, 0, 293.66];
    const freq = (this.phraseIndex % 2 === 0 ? melodyA : melodyB)[s];
    if (freq > 0) {
      this.playPluckedString(t, freq, 0.24, 0.17);
    }
    if (s === 0 || s === 6) {
      const chordRoot = this.phraseIndex % 2 === 0 ? 146.83 : 196;
      this.playHarmoniumChord(t, chordRoot, chordRoot * 1.5, 0.38, 0.09);
    }
  }

  private scheduleSopanaRaga(s: number, t: number): void {
    // Continuous gentle Tanpura fifth drone
    if (s === 0) {
      this.playDroneTone(t, 130.81, 1.4, 0.08);
      this.playDroneTone(t, 196.0, 1.4, 0.06);
    }
    // Idakka expressive bending drum
    if (s === 0 || s === 6 || s === 12) {
      this.playIdakka(t, s === 0 ? 0.22 : 0.15);
    }
    if (s === 8) {
      this.playIlathalam(t, 0.07);
    }
    // Meditative Veena / Flute Mohanam phrases
    const notes = [261.63, 0, 329.63, 0, 392.0, 0, 440.0, 0, 523.25, 0, 440.0, 0, 392.0, 329.63, 293.66, 0];
    const altNotes = [329.63, 0, 392.0, 0, 440.0, 0, 523.25, 0, 587.33, 0, 523.25, 0, 440.0, 392.0, 329.63, 0];
    const f = (this.phraseIndex % 2 === 0 ? notes : altNotes)[s];
    if (f > 0) {
      this.playFluteNote(t, f, 0.42, 0.14);
    }
  }

  private scheduleAkashvaniRetro(s: number, t: number): void {
    // Classic Mridangam groove + nostalgia mandolin melody
    if (s === 0 || s === 6 || s === 10) {
      this.playDrum(t, 118, 72, 0.15, 0.24);
    }
    if (s === 4 || s === 12 || s === 14) {
      this.playStickHit(t, 0.12);
    }
    const retroA = [349.23, 0, 440.0, 523.25, 0, 493.88, 440.0, 0, 392.0, 0, 440.0, 392.0, 349.23, 0, 329.63, 0];
    const retroB = [523.25, 0, 587.33, 659.25, 0, 587.33, 523.25, 0, 440.0, 0, 493.88, 440.0, 392.0, 0, 349.23, 0];
    const f = (this.phraseIndex % 2 === 0 ? retroA : retroB)[s];
    if (f > 0) {
      this.playPluckedString(t, f, 0.22, 0.18);
    }
    if (s === 0 || s === 8) {
      const base = this.phraseIndex % 2 === 0 ? 174.61 : 196.0;
      this.playHarmoniumChord(t, base, base * 1.25, 0.46, 0.08);
    }
  }

  private playDrum(t: number, fStart: number, fEnd: number, dur: number, amp: number): void {
    if (!this.ctx || !this.toneFilter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(fStart, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, fEnd), t + dur * 0.75);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.toneFilter);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private playStickHit(t: number, amp: number): void {
    if (!this.ctx || !this.toneFilter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(430, t);
    osc.frequency.exponentialRampToValueAtTime(210, t + 0.06);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    osc.connect(g);
    g.connect(this.toneFilter);
    osc.start(t);
    osc.stop(t + 0.085);
  }

  private playWoodTap(t: number, amp: number): void {
    if (!this.ctx || !this.toneFilter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, t);
    osc.frequency.exponentialRampToValueAtTime(480, t + 0.045);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    osc.connect(g);
    g.connect(this.toneFilter);
    osc.start(t);
    osc.stop(t + 0.065);
  }

  private playUdukkuSweep(t: number, amp: number): void {
    if (!this.ctx || !this.toneFilter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195, t);
    osc.frequency.exponentialRampToValueAtTime(280, t + 0.09);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g);
    g.connect(this.toneFilter);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  private playIdakka(t: number, amp: number): void {
    if (!this.ctx || !this.toneFilter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(145, t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(215, t + 0.22);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.014);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(g);
    g.connect(this.toneFilter);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  private playDuffRim(t: number, amp: number): void {
    if (!this.ctx || !this.toneFilter || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 3400;
    hp.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.toneFilter);
    src.start(t);
    src.stop(t + 0.08);
  }

  private playIlathalam(t: number, amp: number): void {
    if (!this.ctx || !this.toneFilter || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 4600;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.toneFilter);
    src.start(t);
    src.stop(t + 0.15);
  }

  private playBrassKombu(t: number, freq: number, dur: number, amp: number): void {
    if (!this.ctx || !this.toneFilter) return;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 0.94, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.12);
    lp.type = 'lowpass';
    lp.frequency.value = 950;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.09);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.toneFilter);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  private playFluteNote(t: number, freq: number, dur: number, amp: number): void {
    if (!this.ctx || !this.toneFilter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.045);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.toneFilter);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  private playPluckedString(t: number, freq: number, dur: number, amp: number): void {
    if (!this.ctx || !this.toneFilter) return;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, t);
    lp.frequency.exponentialRampToValueAtTime(700, t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.toneFilter);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private playHarmoniumChord(t: number, f1: number, f2: number, dur: number, amp: number): void {
    if (!this.ctx || !this.toneFilter) return;
    for (const freq of [f1, f2]) {
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      lp.type = 'lowpass';
      lp.frequency.value = 680;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.toneFilter);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    }
  }

  private playDroneTone(t: number, freq: number, dur: number, amp: number): void {
    if (!this.ctx || !this.toneFilter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.16);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.toneFilter);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  public dispose(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.ctx = null;
    this.radioGain = null;
    this.toneFilter = null;
    this.noiseBuffer = null;
  }
}
