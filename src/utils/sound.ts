export type SoundEffectType =
  | 'tap'
  | 'chime'
  | 'breakthrough'
  | 'breakthrough_major'
  | 'breakthrough_fail'
  | 'tribulation'
  | 'danger'
  | 'coin'
  | 'sword'
  | 'meditate'
  | 'alchemy'
  | 'travel'
  | 'scroll'
  | 'royal'
  | 'lightning_strike'
  | 'ascension_pillar'
  | 'demonic_charge'
  | 'demonic_ascension_pillar';

let audioCtx: AudioContext | null = null;
let masterCompressor: DynamicsCompressorNode | null = null;
let sfxGainNode: GainNode | null = null;
let noiseBufferCache: AudioBuffer | null = null;

export function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function getMasterAudioDestination(): {
  ctx: AudioContext;
  destination: AudioNode;
} | null {
  const ctx = getSharedAudioContext();
  if (!ctx) return null;
  if (!masterCompressor) {
    masterCompressor = ctx.createDynamicsCompressor();
    masterCompressor.threshold.setValueAtTime(-16, ctx.currentTime);
    masterCompressor.knee.setValueAtTime(18, ctx.currentTime);
    masterCompressor.ratio.setValueAtTime(4, ctx.currentTime);
    masterCompressor.attack.setValueAtTime(0.004, ctx.currentTime);
    masterCompressor.release.setValueAtTime(0.18, ctx.currentTime);
    masterCompressor.connect(ctx.destination);
  }
  return { ctx, destination: masterCompressor };
}

function getSfxBus(): { ctx: AudioContext; bus: AudioNode } | null {
  const master = getMasterAudioDestination();
  if (!master) return null;
  if (!sfxGainNode) {
    sfxGainNode = master.ctx.createGain();
    sfxGainNode.gain.setValueAtTime(0.95, master.ctx.currentTime);
    sfxGainNode.connect(master.destination);
  }
  return { ctx: master.ctx, bus: sfxGainNode };
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBufferCache && noiseBufferCache.sampleRate === ctx.sampleRate) {
    return noiseBufferCache;
  }
  const length = Math.floor(ctx.sampleRate * 1.2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBufferCache = buffer;
  return buffer;
}

function playOscNote(
  ctx: AudioContext,
  bus: AudioNode,
  freq: number,
  start: number,
  duration: number,
  oscType: OscillatorType,
  vol: number,
  endFreq?: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = oscType;
  osc.frequency.setValueAtTime(Math.max(20, freq), start);
  if (endFreq !== undefined && endFreq > 0) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
  }
  gain.gain.setValueAtTime(0.0008, start);
  gain.gain.linearRampToValueAtTime(vol, start + Math.min(0.015, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0005, start + duration);
  osc.connect(gain);
  gain.connect(bus);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function playJadeBell(
  ctx: AudioContext,
  bus: AudioNode,
  freq: number,
  start: number,
  duration: number,
  vol: number
) {
  playOscNote(ctx, bus, freq, start, duration, 'sine', vol);
  playOscNote(ctx, bus, freq * 2.0, start, duration * 0.65, 'sine', vol * 0.35);
  playOscNote(ctx, bus, freq * 2.756, start, duration * 0.42, 'triangle', vol * 0.16);
}

function playFilteredNoise(
  ctx: AudioContext,
  bus: AudioNode,
  start: number,
  duration: number,
  filterType: BiquadFilterType,
  freqStart: number,
  freqEnd: number,
  vol: number,
  q = 1.2
) {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.Q.setValueAtTime(q, start);
  filter.frequency.setValueAtTime(Math.max(40, freqStart), start);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + duration);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0008, start);
  gain.gain.linearRampToValueAtTime(vol, start + Math.min(0.02, duration * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.0005, start + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(bus);
  src.start(start);
  src.stop(start + duration + 0.02);
}

function playDrumHit(
  ctx: AudioContext,
  bus: AudioNode,
  start: number,
  pitchStart = 128,
  pitchEnd = 46,
  duration = 0.28,
  vol = 0.16
) {
  playOscNote(ctx, bus, pitchStart, start, duration, 'sine', vol, pitchEnd);
  playFilteredNoise(ctx, bus, start, 0.04, 'lowpass', 700, 260, vol * 0.28);
}

export function playTone(type: SoundEffectType, enabled: boolean): void {
  if (!enabled) return;
  const sfx = getSfxBus();
  if (!sfx) return;
  const { ctx, bus } = sfx;
  const now = ctx.currentTime;

  switch (type) {
    case 'tap': {
      // Crisp wooden-jade click
      playOscNote(ctx, bus, 680, now, 0.042, 'triangle', 0.055, 420);
      break;
    }

    case 'coin': {
      // Double spirit-stone / silver clink with crystalline tail
      playJadeBell(ctx, bus, 987.77, now, 0.12, 0.06);
      playJadeBell(ctx, bus, 1318.51, now + 0.065, 0.22, 0.065);
      break;
    }

    case 'chime': {
      // Warm jade pendant resonance
      playJadeBell(ctx, bus, 659.25, now, 0.26, 0.06);
      playJadeBell(ctx, bus, 987.77, now + 0.075, 0.32, 0.055);
      break;
    }

    case 'scroll': {
      // Parchment rustle + gentle bamboo snap
      playFilteredNoise(ctx, bus, now, 0.085, 'bandpass', 1800, 3200, 0.045, 1.8);
      playOscNote(ctx, bus, 392, now + 0.025, 0.08, 'triangle', 0.045, 523.25);
      break;
    }

    case 'travel': {
      // Qinggong wind step & light whoosh
      playFilteredNoise(ctx, bus, now, 0.16, 'bandpass', 500, 1700, 0.055, 1.4);
      playOscNote(ctx, bus, 330, now + 0.02, 0.07, 'sine', 0.04, 440);
      playOscNote(ctx, bus, 440, now + 0.09, 0.1, 'sine', 0.035, 587.33);
      break;
    }

    case 'sword': {
      // Crisp metallic blade unsheathe ring + air slash
      playFilteredNoise(ctx, bus, now, 0.14, 'highpass', 1400, 4200, 0.06, 1.2);
      playOscNote(ctx, bus, 1174.66, now + 0.02, 0.28, 'triangle', 0.055, 1244.5);
      playOscNote(ctx, bus, 2349.32, now + 0.02, 0.22, 'sine', 0.035, 2217.46);
      break;
    }

    case 'meditate': {
      // Qi intake breeze + resonant Tibetan/jade meditation bowl
      playFilteredNoise(ctx, bus, now, 0.28, 'bandpass', 380, 960, 0.035, 1.8);
      playJadeBell(ctx, bus, 293.66, now + 0.04, 0.62, 0.07);
      playJadeBell(ctx, bus, 440.0, now + 0.14, 0.56, 0.045);
      break;
    }

    case 'alchemy': {
      // Furnace flame crackle + bronze cauldron pill chime
      playFilteredNoise(ctx, bus, now, 0.18, 'bandpass', 900, 2200, 0.05, 2.2);
      playJadeBell(ctx, bus, 523.25, now + 0.05, 0.24, 0.065);
      playJadeBell(ctx, bus, 783.99, now + 0.14, 0.34, 0.065);
      playJadeBell(ctx, bus, 1046.5, now + 0.23, 0.38, 0.05);
      break;
    }

    case 'royal': {
      // Ceremonial dragon throne drum + stately court chime
      playDrumHit(ctx, bus, now, 115, 48, 0.35, 0.13);
      const chord = [293.66, 440.0, 587.33];
      chord.forEach((f, idx) => {
        playJadeBell(ctx, bus, f, now + 0.05 + idx * 0.06, 0.42, 0.055);
      });
      break;
    }

    case 'breakthrough': {
      // Deep jade gong + rising pentatonic qi surge + crystalline shimmer
      playDrumHit(ctx, bus, now, 138, 52, 0.42, 0.14);
      playFilteredNoise(ctx, bus, now, 0.34, 'bandpass', 320, 2200, 0.055, 1.4);
      const pentatonic = [587.33, 659.25, 783.99, 880.0, 1174.66];
      pentatonic.forEach((freq, i) => {
        playJadeBell(ctx, bus, freq, now + 0.05 + i * 0.085, 0.46, 0.068);
      });
      break;
    }

    case 'breakthrough_major': {
      // Grand immortal ascension bell + heavenly chord fanfare
      playDrumHit(ctx, bus, now, 150, 40, 0.58, 0.18);
      playJadeBell(ctx, bus, 196.0, now, 0.95, 0.09);
      playFilteredNoise(ctx, bus, now + 0.03, 0.48, 'bandpass', 400, 3200, 0.065, 1.2);
      const fanfare = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1318.51];
      fanfare.forEach((freq, i) => {
        playJadeBell(ctx, bus, freq, now + 0.06 + i * 0.075, 0.62, 0.07);
      });
      break;
    }

    case 'tribulation': {
      // Lightning crack + rolling heavenly thunder + ominous bell
      playFilteredNoise(ctx, bus, now, 0.12, 'highpass', 2600, 900, 0.14, 0.9);
      playFilteredNoise(ctx, bus, now + 0.05, 0.85, 'lowpass', 620, 85, 0.16, 0.8);
      playDrumHit(ctx, bus, now + 0.03, 120, 34, 0.62, 0.19);
      playJadeBell(ctx, bus, 220.0, now + 0.14, 0.7, 0.065);
      playJadeBell(ctx, bus, 207.65, now + 0.24, 0.65, 0.05);
      break;
    }

    case 'breakthrough_fail': {
      // Qi backlash crack + low descending gong + heavy thud
      playFilteredNoise(ctx, bus, now, 0.16, 'bandpass', 1800, 350, 0.09, 1.6);
      playDrumHit(ctx, bus, now, 110, 42, 0.36, 0.15);
      playOscNote(ctx, bus, 311.13, now + 0.04, 0.22, 'sawtooth', 0.045, 246.94);
      playOscNote(ctx, bus, 207.65, now + 0.16, 0.34, 'triangle', 0.06, 155.56);
      break;
    }

    case 'lightning_strike': {
      // Sharp electric plasma snap -> booming lightning crack -> rolling thunder rumble
      playOscNote(ctx, bus, 1480, now, 0.08, 'sawtooth', 0.09, 260);
      playFilteredNoise(ctx, bus, now, 0.14, 'highpass', 3200, 1100, 0.2, 0.85);
      playFilteredNoise(ctx, bus, now + 0.04, 0.24, 'bandpass', 1800, 420, 0.17, 1.1);
      playDrumHit(ctx, bus, now + 0.045, 138, 32, 0.72, 0.24);
      playFilteredNoise(ctx, bus, now + 0.09, 1.05, 'lowpass', 580, 72, 0.2, 0.75);
      playOscNote(ctx, bus, 92, now + 0.18, 0.65, 'triangle', 0.085, 38);
      break;
    }

    case 'ascension_pillar': {
      // Ascending luminous qi column sweep + radiant immortal harmonic chimes
      playFilteredNoise(ctx, bus, now, 0.56, 'bandpass', 320, 3400, 0.075, 1.35);
      playDrumHit(ctx, bus, now, 128, 48, 0.45, 0.15);
      playJadeBell(ctx, bus, 261.63, now, 0.85, 0.08);
      const beamNotes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      beamNotes.forEach((freq, i) => {
        playJadeBell(ctx, bus, freq, now + 0.05 + i * 0.085, 0.62, 0.068);
      });
      break;
    }

    case 'demonic_charge': {
      // Swirling abyssal demonic miasma surge + ominous dark tritone swell
      playFilteredNoise(ctx, bus, now, 0.55, 'bandpass', 180, 920, 0.085, 2.2);
      playDrumHit(ctx, bus, now, 98, 36, 0.5, 0.16);
      playOscNote(ctx, bus, 146.83, now + 0.03, 0.65, 'sawtooth', 0.055, 155.56);
      playOscNote(ctx, bus, 207.65, now + 0.18, 0.55, 'triangle', 0.05, 220.0);
      break;
    }

    case 'demonic_ascension_pillar': {
      // Erupting demonic blood-qi pillar: deep taiko war-boom + dark Phrygian demonic power surge
      playDrumHit(ctx, bus, now, 132, 30, 0.72, 0.23);
      playFilteredNoise(ctx, bus, now, 0.68, 'bandpass', 220, 1950, 0.105, 1.5);
      playOscNote(ctx, bus, 73.42, now, 1.05, 'sawtooth', 0.075, 110.0);
      const demonicNotes = [146.83, 155.56, 207.65, 220.0, 293.66, 311.13];
      demonicNotes.forEach((freq, i) => {
        playOscNote(ctx, bus, freq, now + 0.04 + i * 0.075, 0.62, 'sawtooth', 0.048);
        playOscNote(ctx, bus, freq * 1.5, now + 0.05 + i * 0.075, 0.48, 'triangle', 0.032);
      });
      break;
    }

    case 'danger': {
      // Tense warning drum + descending minor interval
      playDrumHit(ctx, bus, now, 104, 48, 0.24, 0.13);
      playOscNote(ctx, bus, 246.94, now + 0.02, 0.16, 'sawtooth', 0.04, 220);
      playOscNote(ctx, bus, 185.0, now + 0.13, 0.26, 'sawtooth', 0.04, 164.81);
      break;
    }
  }
}
