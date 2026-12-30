import type { EraId, WeatherIntensity, WeatherKind } from '../types/game';

type MusicTimbre =
  | 'harp'
  | 'lyre'
  | 'brass'
  | 'marimba'
  | 'oud'
  | 'tagelharpa'
  | 'lute'
  | 'koto'
  | 'guzheng'
  | 'harpsichord'
  | 'clockwork'
  | 'synth_space';

type PercussionStyle =
  | 'frame_drum'
  | 'wood_drum'
  | 'war_drum'
  | 'cathedral_bell'
  | 'bamboo'
  | 'steam_tick'
  | 'radar_ping'
  | 'none';

interface EraMusicProfile {
  freqs: number[];
  melody: (number | null)[];
  harmony: (number | null)[];
  stepMs: number;
  gain: number;
  timbre: MusicTimbre;
  percussion: PercussionStyle;
  percPattern: number[];
  droneMult: number;
}

const ERA_MUSIC_PROFILES: Record<EraId, EraMusicProfile> = {
  // Ancient Egypt: Hijaz/Phrygian-dominant temple harp & desert frame drum
  egypt: {
    freqs: [196.0, 207.65, 246.94, 261.63, 293.66, 311.13, 392.0],
    melody: [0, 2, 3, 2, 4, null, 3, 2, 5, 4, 3, 2, 1, 2, 0, null],
    harmony: [0, null, null, null, 2, null, null, null, 3, null, null, null, 0, null, null, null],
    stepMs: 470,
    gain: 0.044,
    timbre: 'harp',
    percussion: 'frame_drum',
    percPattern: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0],
    droneMult: 0.5,
  },
  // First Temple (Solomon): Warm Judean harp psalm in Phrygian-Dorian mode with soft frame drum
  first_temple: {
    freqs: [196.0, 220.0, 233.08, 261.63, 293.66, 329.63, 392.0],
    melody: [0, 2, 3, 4, 3, 2, 1, null, 2, 4, 5, 6, 4, 3, 1, 0],
    harmony: [0, null, null, null, 4, null, null, null, 2, null, null, null, 0, null, null, null],
    stepMs: 440,
    gain: 0.045,
    timbre: 'harp',
    percussion: 'frame_drum',
    percPattern: [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0],
    droneMult: 0.5,
  },
  // Classical Greece: Bright Dorian lyre & airy shepherd melody
  greece: {
    freqs: [220.0, 246.94, 261.63, 293.66, 329.63, 392.0, 440.0],
    melody: [0, 2, 4, 3, 5, 4, 2, null, 3, 5, 6, 5, 4, 2, 1, 0],
    harmony: [0, null, null, null, 3, null, null, null, 4, null, null, null, 2, null, null, null],
    stepMs: 420,
    gain: 0.046,
    timbre: 'lyre',
    percussion: 'none',
    percPattern: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    droneMult: 0.5,
  },
  // Second Temple (Herod): Festive ascending Shir HaMaalot lyre & warm Jerusalem temple chime
  second_temple: {
    freqs: [220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 440.0],
    melody: [0, 1, 2, 4, 5, 4, 3, 2, 4, 6, 5, 4, 3, 2, 1, 0],
    harmony: [0, null, 4, null, 2, null, 4, null, 0, null, 3, null, 4, null, 0, null],
    stepMs: 405,
    gain: 0.046,
    timbre: 'lyre',
    percussion: 'cathedral_bell',
    percPattern: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    droneMult: 0.5,
  },
  // Ancient Rome: Noble Mixolydian brass fifths & marching pulse
  rome: {
    freqs: [196.0, 220.0, 246.94, 293.66, 329.63, 349.23, 392.0],
    melody: [0, null, 3, 4, 6, null, 4, 3, 2, 3, 4, null, 3, 1, 0, null],
    harmony: [0, null, null, null, 3, null, null, null, 4, null, null, null, 0, null, null, null],
    stepMs: 480,
    gain: 0.042,
    timbre: 'brass',
    percussion: 'war_drum',
    percPattern: [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    droneMult: 0.5,
  },
  // Maya Empire: Warm pentatonic wooden marimba & jungle log-drum rhythm
  maya_empire: {
    freqs: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
    melody: [0, 2, 3, 5, 4, 3, 2, null, 3, 4, 6, 5, 3, 2, 1, 0],
    harmony: [0, null, 2, null, 3, null, null, null, 0, null, 4, null, 2, null, null, null],
    stepMs: 390,
    gain: 0.048,
    timbre: 'marimba',
    percussion: 'wood_drum',
    percPattern: [1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0],
    droneMult: 0.5,
  },
  // Islamic Golden Age: Expressive Hijaz oud & qanun phrasing
  islamic_golden_age: {
    freqs: [220.0, 233.08, 277.18, 293.66, 329.63, 349.23, 415.3],
    melody: [0, 1, 2, 3, 4, 3, 2, 1, 3, 4, 6, 5, 4, 2, 1, 0],
    harmony: [0, null, null, null, 3, null, null, null, 4, null, null, null, 0, null, null, null],
    stepMs: 410,
    gain: 0.043,
    timbre: 'oud',
    percussion: 'frame_drum',
    percPattern: [1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0],
    droneMult: 0.5,
  },
  // Viking Age: Deep Norse minor bowed tagelharpa drone & fjord drum
  viking_age: {
    freqs: [146.83, 164.81, 174.61, 220.0, 246.94, 261.63, 293.66],
    melody: [0, null, 3, 2, 3, null, 5, 4, 3, null, 2, 1, 0, null, 3, 0],
    harmony: [0, null, null, null, 0, null, null, null, 3, null, null, null, 0, null, null, null],
    stepMs: 520,
    gain: 0.045,
    timbre: 'tagelharpa',
    percussion: 'war_drum',
    percPattern: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    droneMult: 0.5,
  },
  // Middle Ages: Solemn cathedral open-fifths lute & stone bell
  middle_ages: {
    freqs: [146.83, 174.61, 220.0, 261.63, 293.66, 329.63, 349.23],
    melody: [0, 2, 4, null, 3, 2, 1, null, 2, 4, 5, 4, 3, 2, 0, null],
    harmony: [0, null, null, null, 2, null, null, null, 3, null, null, null, 0, null, null, null],
    stepMs: 540,
    gain: 0.04,
    timbre: 'lute',
    percussion: 'cathedral_bell',
    percPattern: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    droneMult: 0.5,
  },
  // Feudal Japan: Delicate Hirajoshi pentatonic koto & bamboo accent
  feudal_japan: {
    freqs: [246.94, 261.63, 329.63, 369.99, 392.0, 493.88, 523.25],
    melody: [0, null, 2, 3, 5, null, 4, 3, 2, null, 1, 0, 2, 4, 3, null],
    harmony: [0, null, null, null, 2, null, null, null, 3, null, null, null, 0, null, null, null],
    stepMs: 490,
    gain: 0.045,
    timbre: 'koto',
    percussion: 'bamboo',
    percPattern: [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0],
    droneMult: 0.5,
  },
  // Imperial China: Graceful major pentatonic guzheng & bronze chime
  imperial_china: {
    freqs: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33],
    melody: [0, 1, 2, 4, 5, 4, 3, 2, 4, 5, 6, 5, 3, 2, 1, 0],
    harmony: [0, null, null, null, 3, null, null, null, 4, null, null, null, 0, null, null, null],
    stepMs: 440,
    gain: 0.044,
    timbre: 'guzheng',
    percussion: 'bamboo',
    percPattern: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0],
    droneMult: 0.5,
  },
  // Renaissance: Bright Florentine harpsichord counterpoint
  renaissance: {
    freqs: [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 523.25],
    melody: [0, 2, 4, 2, 5, 4, 3, 2, 4, 6, 5, 4, 3, 2, 1, 0],
    harmony: [0, null, 4, null, 3, null, 2, null, 0, null, 4, null, 2, null, 0, null],
    stepMs: 360,
    gain: 0.036,
    timbre: 'harpsichord',
    percussion: 'none',
    percPattern: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    droneMult: 0.5,
  },
  // Industrial Revolution: Rhythmic Victorian brass & steam-clockwork pulse
  industrial_revolution: {
    freqs: [164.81, 196.0, 220.0, 246.94, 293.66, 329.63, 392.0],
    melody: [0, 2, 3, 4, 3, 2, 1, null, 2, 4, 5, 6, 5, 4, 2, 0],
    harmony: [0, null, 3, null, 0, null, 4, null, 2, null, 4, null, 0, null, 3, null],
    stepMs: 370,
    gain: 0.034,
    timbre: 'clockwork',
    percussion: 'steam_tick',
    percPattern: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
    droneMult: 0.5,
  },
  // Space Age: Lush Lydian analog synth pad, crystalline arpeggio & telemetry pulse
  space_age: {
    freqs: [261.63, 293.66, 329.63, 369.99, 392.0, 440.0, 523.25],
    melody: [0, 2, 4, 6, 4, 3, 2, null, 1, 3, 5, 6, 4, 2, 3, 4],
    harmony: [0, null, null, null, 3, null, null, null, 4, null, null, null, 2, null, null, null],
    stepMs: 410,
    gain: 0.044,
    timbre: 'synth_space',
    percussion: 'radar_ping',
    percPattern: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
    droneMult: 0.5,
  },
};

export class ProceduralSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private muted = false;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private currentEra: EraId = 'egypt';
  private stepIdx = 0;
  private isPlayingMusic = false;

  // Procedural weather soundscape nodes
  private weatherSource: AudioBufferSourceNode | null = null;
  private weatherFilter: BiquadFilterNode | null = null;
  private weatherGain: GainNode | null = null;
  private weatherKind: WeatherKind = 'sandstorm';
  private weatherIntensity: WeatherIntensity = 'full';
  private weatherActive = false;

  isMuted(): boolean {
    return this.muted;
  }

  isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        this.ctx = new AudioCtor();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.72;
        this.masterGain.connect(this.ctx.destination);

        this.musicBus = this.ctx.createGain();
        this.musicBus.gain.value = this.musicEnabled ? 1.0 : 0.0;
        this.musicBus.connect(this.masterGain);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
    if (this.isPlayingMusic && !this.muted && this.musicEnabled && this.musicTimer === null) {
      this.scheduleNextNote();
    }
    if (this.weatherActive && !this.muted) {
      this.startWeatherAmbience(this.weatherKind, this.weatherIntensity);
    }
  }

  setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (this.musicBus && this.ctx) {
      this.musicBus.gain.setTargetAtTime(enabled ? 1.0 : 0.0, this.ctx.currentTime, 0.14);
    }
    if (!enabled) {
      if (this.musicTimer !== null) {
        window.clearTimeout(this.musicTimer);
        this.musicTimer = null;
      }
    } else if (this.isPlayingMusic && !this.muted && this.musicTimer === null) {
      this.ensureContext();
      this.scheduleNextNote();
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.05);
    }
    if (muted) {
      if (this.musicTimer !== null) {
        window.clearTimeout(this.musicTimer);
        this.musicTimer = null;
      }
      this.updateWeatherGain();
    } else if (this.isPlayingMusic) {
      this.ensureContext();
      if (this.musicEnabled && this.musicTimer === null) {
        this.scheduleNextNote();
      }
      this.updateWeatherGain();
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setWeatherIntensity(intensity: WeatherIntensity): void {
    this.weatherIntensity = intensity;
    this.updateWeatherGain();
  }

  private updateWeatherGain(): void {
    if (!this.weatherGain || !this.ctx) return;
    const base =
      this.weatherKind === 'rain'
        ? 0.075
        : this.weatherKind === 'sandstorm'
          ? 0.08
          : this.weatherKind === 'steam_fog' || this.weatherKind === 'snowfall'
            ? 0.055
            : this.weatherKind === 'meteor_shower'
              ? 0.028
              : 0.04;
    const factor =
      this.muted || !this.weatherActive || this.weatherIntensity === 'off'
        ? 0
        : this.weatherIntensity === 'subtle'
          ? 0.42
          : 1.0;
    this.weatherGain.gain.setTargetAtTime(base * factor, this.ctx.currentTime, 0.2);
  }

  startWeatherAmbience(kind: WeatherKind, intensity: WeatherIntensity): void {
    this.weatherKind = kind;
    this.weatherIntensity = intensity;
    this.weatherActive = true;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (!this.weatherSource) {
      const sampleCount = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < sampleCount; i++) {
        const white = Math.random() * 2 - 1;
        // Soft pink-ish noise
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
        data[i] *= 2.4;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start();

      this.weatherSource = src;
      this.weatherFilter = filter;
      this.weatherGain = gain;
    }

    if (this.weatherFilter) {
      if (kind === 'sandstorm') {
        this.weatherFilter.type = 'bandpass';
        this.weatherFilter.frequency.setTargetAtTime(340, ctx.currentTime, 0.25);
        this.weatherFilter.Q.setTargetAtTime(1.1, ctx.currentTime, 0.25);
      } else if (kind === 'rain') {
        this.weatherFilter.type = 'highpass';
        this.weatherFilter.frequency.setTargetAtTime(1350, ctx.currentTime, 0.2);
        this.weatherFilter.Q.setTargetAtTime(0.6, ctx.currentTime, 0.2);
      } else if (kind === 'snowfall') {
        this.weatherFilter.type = 'bandpass';
        this.weatherFilter.frequency.setTargetAtTime(420, ctx.currentTime, 0.3);
        this.weatherFilter.Q.setTargetAtTime(1.8, ctx.currentTime, 0.3);
      } else if (kind === 'tropical_mist') {
        this.weatherFilter.type = 'bandpass';
        this.weatherFilter.frequency.setTargetAtTime(640, ctx.currentTime, 0.25);
        this.weatherFilter.Q.setTargetAtTime(0.9, ctx.currentTime, 0.25);
      } else if (kind === 'meteor_shower') {
        this.weatherFilter.type = 'lowpass';
        this.weatherFilter.frequency.setTargetAtTime(220, ctx.currentTime, 0.3);
        this.weatherFilter.Q.setTargetAtTime(1.2, ctx.currentTime, 0.3);
      } else if (kind === 'autumn_leaves' || kind === 'cherry_blossoms') {
        this.weatherFilter.type = 'bandpass';
        this.weatherFilter.frequency.setTargetAtTime(kind === 'cherry_blossoms' ? 880 : 720, ctx.currentTime, 0.25);
        this.weatherFilter.Q.setTargetAtTime(0.8, ctx.currentTime, 0.25);
      } else if (kind === 'steam_fog') {
        this.weatherFilter.type = 'bandpass';
        this.weatherFilter.frequency.setTargetAtTime(480, ctx.currentTime, 0.3);
        this.weatherFilter.Q.setTargetAtTime(1.4, ctx.currentTime, 0.3);
      } else {
        this.weatherFilter.type = 'lowpass';
        this.weatherFilter.frequency.setTargetAtTime(580, ctx.currentTime, 0.25);
        this.weatherFilter.Q.setTargetAtTime(0.7, ctx.currentTime, 0.25);
      }
    }

    this.updateWeatherGain();
  }

  stopWeatherAmbience(): void {
    this.weatherActive = false;
    this.updateWeatherGain();
  }

  playThunder(): void {
    if (this.weatherIntensity === 'off') return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(62, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 1.4);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(130, now);

    const vol = this.weatherIntensity === 'subtle' ? 0.045 : 0.1;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.6);
  }

  startEraMusic(eraId: EraId): void {
    this.currentEra = eraId;
    this.isPlayingMusic = true;
    this.stepIdx = 0;
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
    if (!this.muted && this.musicEnabled) {
      this.scheduleNextNote();
    }
  }

  stopMusic(): void {
    this.isPlayingMusic = false;
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
    this.stopWeatherAmbience();
  }

  private scheduleNextNote(): void {
    if (!this.isPlayingMusic || this.muted || !this.musicEnabled) return;
    const profile = ERA_MUSIC_PROFILES[this.currentEra];
    this.playMusicalStep(profile);
    this.stepIdx = (this.stepIdx + 1) % 16;
    this.musicTimer = window.setTimeout(() => {
      this.musicTimer = null;
      this.scheduleNextNote();
    }, profile.stepMs);
  }

  private triggerTimbreVoice(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    timbre: MusicTimbre,
    gainPeak: number,
    durSec: number,
    now: number,
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    let attack = 0.025;
    let release = durSec * 1.45;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.Q.setValueAtTime(0.8, now);

    switch (timbre) {
      case 'harp':
      case 'lyre':
        osc.type = 'triangle';
        attack = 0.012;
        release = durSec * 2.1;
        filter.frequency.setValueAtTime(2600, now);
        filter.frequency.exponentialRampToValueAtTime(680, now + release);
        break;
      case 'koto':
      case 'guzheng':
        osc.type = 'sawtooth';
        attack = 0.008;
        release = durSec * 1.85;
        filter.frequency.setValueAtTime(3400, now);
        filter.frequency.exponentialRampToValueAtTime(520, now + release);
        filter.Q.setValueAtTime(2.2, now);
        break;
      case 'oud':
      case 'lute':
        osc.type = 'triangle';
        attack = 0.015;
        release = durSec * 1.65;
        filter.frequency.setValueAtTime(1950, now);
        filter.frequency.exponentialRampToValueAtTime(560, now + release);
        break;
      case 'marimba':
        osc.type = 'sine';
        attack = 0.006;
        release = durSec * 0.95;
        filter.frequency.setValueAtTime(1800, now);
        break;
      case 'brass':
        osc.type = 'sawtooth';
        attack = 0.09;
        release = durSec * 1.6;
        filter.frequency.setValueAtTime(540, now);
        filter.frequency.linearRampToValueAtTime(1450, now + 0.14);
        filter.frequency.exponentialRampToValueAtTime(620, now + release);
        break;
      case 'tagelharpa':
        osc.type = 'sawtooth';
        attack = 0.14;
        release = durSec * 1.9;
        filter.frequency.setValueAtTime(840, now);
        filter.Q.setValueAtTime(1.9, now);
        break;
      case 'harpsichord':
        osc.type = 'sawtooth';
        attack = 0.005;
        release = durSec * 1.15;
        filter.frequency.setValueAtTime(3800, now);
        filter.frequency.exponentialRampToValueAtTime(920, now + release);
        break;
      case 'clockwork':
        osc.type = 'square';
        attack = 0.012;
        release = durSec * 0.9;
        filter.frequency.setValueAtTime(1350, now);
        filter.Q.setValueAtTime(1.4, now);
        break;
      case 'synth_space':
        osc.type = 'sine';
        attack = 0.065;
        release = durSec * 2.4;
        filter.frequency.setValueAtTime(2400, now);
        break;
    }

    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainPeak, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + release);

    osc.connect(filter);
    filter.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + release + 0.06);

    // Subtle shimmer overtone for space synth & guzheng/koto
    if (timbre === 'synth_space' || timbre === 'guzheng' || timbre === 'marimba') {
      const ov = ctx.createOscillator();
      const og = ctx.createGain();
      ov.type = 'sine';
      ov.frequency.setValueAtTime(freq * (timbre === 'marimba' ? 4 : 2), now);
      og.gain.setValueAtTime(0.0001, now);
      og.gain.exponentialRampToValueAtTime(gainPeak * 0.24, now + attack);
      og.gain.exponentialRampToValueAtTime(0.0001, now + release * 0.65);
      ov.connect(og);
      og.connect(dest);
      ov.start(now);
      ov.stop(now + release * 0.7);
    }
  }

  private triggerPercussion(
    ctx: AudioContext,
    dest: AudioNode,
    style: PercussionStyle,
    now: number,
  ): void {
    if (style === 'none') return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    if (style === 'frame_drum' || style === 'war_drum') {
      const startF = style === 'war_drum' ? 92 : 138;
      const endF = style === 'war_drum' ? 44 : 68;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startF, now);
      osc.frequency.exponentialRampToValueAtTime(endF, now + 0.14);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(style === 'war_drum' ? 0.042 : 0.028, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (style === 'wood_drum' || style === 'bamboo') {
      osc.type = 'triangle';
      const baseF = style === 'bamboo' ? 760 : 280;
      osc.frequency.setValueAtTime(baseF, now);
      osc.frequency.exponentialRampToValueAtTime(baseF * 0.72, now + 0.07);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.024, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.11);
    } else if (style === 'cathedral_bell') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.018, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 1.3);
    } else if (style === 'steam_tick') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.035);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.012, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (style === 'radar_ping') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1046.5, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.016, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.58);
    }
  }

  private playMusicalStep(profile: EraMusicProfile): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const step = this.stepIdx % 16;
    const durSec = profile.stepMs / 1000;

    // 1. Lead period melody voice
    const melIdx = profile.melody[step];
    if (melIdx !== null && melIdx !== undefined) {
      const freq = profile.freqs[melIdx % profile.freqs.length];
      this.triggerTimbreVoice(ctx, this.musicBus, freq, profile.timbre, profile.gain, durSec, now);
    }

    // 2. Gentle harmonic counter-voice / chord pad
    const harmIdx = profile.harmony[step];
    if (harmIdx !== null && harmIdx !== undefined) {
      const hFreq = profile.freqs[harmIdx % profile.freqs.length] * 0.5;
      const pad = ctx.createOscillator();
      const padG = ctx.createGain();
      pad.type = profile.timbre === 'tagelharpa' || profile.timbre === 'brass' ? 'triangle' : 'sine';
      pad.frequency.setValueAtTime(hFreq, now);
      const padDur = durSec * 4.2;
      padG.gain.setValueAtTime(0.0001, now);
      padG.gain.exponentialRampToValueAtTime(profile.gain * 0.58, now + 0.28);
      padG.gain.exponentialRampToValueAtTime(0.0001, now + padDur);
      pad.connect(padG);
      padG.connect(this.musicBus);
      pad.start(now);
      pad.stop(now + padDur + 0.08);
    }

    // 3. Low atmospheric root drone on phrase boundaries
    if (step === 0 || step === 8) {
      const drone = ctx.createOscillator();
      const dg = ctx.createGain();
      drone.type = 'sine';
      drone.frequency.setValueAtTime(profile.freqs[0] * profile.droneMult, now);
      const dDur = durSec * 7.4;
      dg.gain.setValueAtTime(0.0001, now);
      dg.gain.exponentialRampToValueAtTime(profile.gain * 0.52, now + 0.45);
      dg.gain.exponentialRampToValueAtTime(0.0001, now + dDur);
      drone.connect(dg);
      dg.connect(this.musicBus);
      drone.start(now);
      drone.stop(now + dDur + 0.08);
    }

    // 4. Era-specific subtle percussion pulse
    if (profile.percPattern[step]) {
      this.triggerPercussion(ctx, this.musicBus, profile.percussion, now);
    }
  }

  playFootstep(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const pitchJitter = 0.92 + Math.random() * 0.16;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115 * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(48 * pitchJitter, now + 0.06);
    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  playClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(740, now + 0.065);
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playError(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.linearRampToValueAtTime(135, now + 0.18);
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playRelicCollect(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [659.25, 880.0, 1174.66, 1318.51].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + idx * 0.065;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.095, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  playAchievement(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + idx * 0.08;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.09, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.65);
    });
  }

  playWarpWhoosh(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    // Rising temporal chord sweep
    [130.81, 196.0, 261.63, 392.0].forEach((f) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.7, now);
      osc.frequency.exponentialRampToValueAtTime(f * 2.6, now + 1.15);
      osc.frequency.exponentialRampToValueAtTime(f, now + 2.2);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.065, now + 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 2.35);
    });
  }

  playPuzzleSolved(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.11, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  playPortalUnlock(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const freqs = [196, 293.66, 392, 493.88, 587.33];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f * 0.9, now);
      osc.frequency.exponentialRampToValueAtTime(f, now + 0.5);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.075, now + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 1.9);
    });
  }

  playPageTurn(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.11);
    g.gain.setValueAtTime(0.04, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playLeverPull(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    // Heavy stone/bronze grinding click + mechanical lock release
    const low = ctx.createOscillator();
    const lowG = ctx.createGain();
    low.type = 'sawtooth';
    low.frequency.setValueAtTime(118, now);
    low.frequency.exponentialRampToValueAtTime(64, now + 0.34);
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(320, now);
    lowG.gain.setValueAtTime(0.0001, now);
    lowG.gain.exponentialRampToValueAtTime(0.09, now + 0.04);
    lowG.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    low.connect(filt);
    filt.connect(lowG);
    lowG.connect(this.masterGain);
    low.start(now);
    low.stop(now + 0.4);

    // Metallic clank confirmation
    const clank = ctx.createOscillator();
    const clankG = ctx.createGain();
    clank.type = 'triangle';
    clank.frequency.setValueAtTime(460, now + 0.22);
    clank.frequency.exponentialRampToValueAtTime(620, now + 0.36);
    clankG.gain.setValueAtTime(0.0001, now + 0.22);
    clankG.gain.exponentialRampToValueAtTime(0.075, now + 0.24);
    clankG.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    clank.connect(clankG);
    clankG.connect(this.masterGain);
    clank.start(now + 0.22);
    clank.stop(now + 0.5);
  }

  playChestOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    // Creaking wooden lid + radiant treasure chord
    const creak = ctx.createOscillator();
    const creakG = ctx.createGain();
    creak.type = 'triangle';
    creak.frequency.setValueAtTime(185, now);
    creak.frequency.linearRampToValueAtTime(245, now + 0.22);
    creakG.gain.setValueAtTime(0.045, now);
    creakG.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    creak.connect(creakG);
    creakG.connect(this.masterGain);
    creak.start(now);
    creak.stop(now + 0.26);

    [440, 554.37, 659.25, 880, 1108.73].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + 0.14 + idx * 0.065;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.085, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  playNightCricket(): void {
    if (this.muted || this.weatherIntensity === 'off') return;
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const baseFreq = 3900 + Math.random() * 450;
    const vol = this.weatherIntensity === 'subtle' ? 0.008 : 0.014;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.048);
    }
  }

  dispose(): void {
    this.stopMusic();
    if (this.weatherSource) {
      try {
        this.weatherSource.stop();
      } catch {
        // ignore
      }
      this.weatherSource.disconnect();
      this.weatherSource = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

export const soundEngine = new ProceduralSoundEngine();
