import type {
  EnvironmentPreset,
  ExpressiveStyle,
  MasteringMetrics,
  MasteringOptions,
  MasteringProfile,
  StereoAudioBufferData,
} from "./types.js";

export interface BiquadCoefficients {
  readonly b0: number;
  readonly b1: number;
  readonly b2: number;
  readonly a1: number;
  readonly a2: number;
}

/**
 * RBJ Audio EQ Cookbook second-order IIR biquad coefficients.
 */
export function designBiquad(
  type: "highpass" | "lowpass" | "peaking" | "highshelf" | "lowshelf",
  sampleRate: number,
  freqHz: number,
  q: number,
  gainDb = 0,
): BiquadCoefficients {
  const clampedFreq = Math.min(sampleRate * 0.45, Math.max(10, freqHz));
  const w0 = (2 * Math.PI * clampedFreq) / sampleRate;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);
  const alpha = sinW0 / (2 * Math.max(0.1, q));
  const A = Math.pow(10, gainDb / 40);

  let b0 = 1;
  let b1 = 0;
  let b2 = 0;
  let a0 = 1;
  let a1 = 0;
  let a2 = 0;

  if (type === "highpass") {
    b0 = (1 + cosW0) / 2;
    b1 = -(1 + cosW0);
    b2 = (1 + cosW0) / 2;
    a0 = 1 + alpha;
    a1 = -2 * cosW0;
    a2 = 1 - alpha;
  } else if (type === "lowpass") {
    b0 = (1 - cosW0) / 2;
    b1 = 1 - cosW0;
    b2 = (1 - cosW0) / 2;
    a0 = 1 + alpha;
    a1 = -2 * cosW0;
    a2 = 1 - alpha;
  } else if (type === "peaking") {
    b0 = 1 + alpha * A;
    b1 = -2 * cosW0;
    b2 = 1 - alpha * A;
    a0 = 1 + alpha / A;
    a1 = -2 * cosW0;
    a2 = 1 - alpha / A;
  } else if (type === "lowshelf") {
    const twoSqrtAAlpha = 2 * Math.sqrt(A) * alpha;
    b0 = A * (A + 1 - (A - 1) * cosW0 + twoSqrtAAlpha);
    b1 = 2 * A * (A - 1 - (A + 1) * cosW0);
    b2 = A * (A + 1 - (A - 1) * cosW0 - twoSqrtAAlpha);
    a0 = A + 1 + (A - 1) * cosW0 + twoSqrtAAlpha;
    a1 = -2 * (A - 1 + (A + 1) * cosW0);
    a2 = A + 1 + (A - 1) * cosW0 - twoSqrtAAlpha;
  } else {
    const twoSqrtAAlpha = 2 * Math.sqrt(A) * alpha;
    b0 = A * (A + 1 + (A - 1) * cosW0 + twoSqrtAAlpha);
    b1 = -2 * A * (A - 1 + (A + 1) * cosW0);
    b2 = A * (A + 1 + (A - 1) * cosW0 - twoSqrtAAlpha);
    a0 = A + 1 - (A - 1) * cosW0 + twoSqrtAAlpha;
    a1 = 2 * (A - 1 - (A + 1) * cosW0);
    a2 = A + 1 - (A - 1) * cosW0 - twoSqrtAAlpha;
  }

  return {
    b0: b0 / a0,
    b1: b1 / a0,
    b2: b2 / a0,
    a1: a1 / a0,
    a2: a2 / a0,
  };
}

export function applyBiquad(samples: Float32Array, c: BiquadCoefficients): Float32Array {
  const out = new Float32Array(samples.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < samples.length; i++) {
    const x0 = samples[i] ?? 0;
    const y0 = c.b0 * x0 + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2;
    out[i] = y0;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
  }
  return out;
}

/** Removes DC bias and sub-audible drift via a gentle 20 Hz first-order high-pass filter. */
export function removeDcOffset(samples: Float32Array, sampleRate: number): Float32Array {
  const out = new Float32Array(samples.length);
  const rc = 1 / (2 * Math.PI * 20);
  const dt = 1 / sampleRate;
  const alpha = rc / (rc + dt);
  let prevX = 0;
  let prevY = 0;
  for (let i = 0; i < samples.length; i++) {
    const x = samples[i] ?? 0;
    const y = alpha * (prevY + x - prevX);
    out[i] = y;
    prevX = x;
    prevY = y;
  }
  return out;
}

/**
 * Studio vocal shaping designed to eliminate metallic neural vocoder sheen
 * while adding natural studio-microphone chest warmth and diction clarity.
 */
export function applyVocalEq(
  samples: Float32Array,
  sampleRate: number,
  profile: MasteringProfile = "warm",
): Float32Array {
  if (profile === "raw") return new Float32Array(samples);

  // Clean sub-bass rumble
  let buf = applyBiquad(samples, designBiquad("highpass", sampleRate, 68, 0.707));

  if (profile === "warm") {
    // Close-mic chest resonance (+1.8 dB at 185 Hz), natural speech intelligibility (+0.9 dB at 2.2 kHz),
    // nasal/synthetic upper-mid smoothing (-1.2 dB at 3.6 kHz), and vocoder de-shimmer cut (-2.6 dB at 6.8 kHz)
    buf = applyBiquad(buf, designBiquad("peaking", sampleRate, 185, 0.85, 1.8));
    buf = applyBiquad(buf, designBiquad("peaking", sampleRate, 2200, 1.2, 0.9));
    buf = applyBiquad(buf, designBiquad("peaking", sampleRate, 3600, 1.4, -1.2));
    buf = applyBiquad(buf, designBiquad("peaking", sampleRate, 6800, 1.8, -2.6));
  } else if (profile === "broadcast") {
    buf = applyBiquad(buf, designBiquad("peaking", sampleRate, 170, 0.9, 1.3));
    buf = applyBiquad(buf, designBiquad("peaking", sampleRate, 2800, 1.1, 1.5));
    buf = applyBiquad(buf, designBiquad("peaking", sampleRate, 7200, 2.1, -2.0));
    if (sampleRate >= 24000) {
      buf = applyBiquad(buf, designBiquad("highshelf", sampleRate, 10500, 0.707, 0.7));
    }
  } else if (profile === "intimate") {
    // Late-night / close-mic podcast warmth: lush chest proximity (+2.4 dB at 165 Hz), gentle top rolloff
    buf = applyBiquad(buf, designBiquad("peaking", sampleRate, 165, 0.8, 2.4));
    buf = applyBiquad(buf, designBiquad("peaking", sampleRate, 2100, 1.1, 0.6));
    buf = applyBiquad(buf, designBiquad("peaking", sampleRate, 3500, 1.3, -1.6));
    buf = applyBiquad(buf, designBiquad("peaking", sampleRate, 6600, 1.7, -3.2));
  } else {
    // 'natural': subtle de-shimmer and gentle low body without heavy coloration
    buf = applyBiquad(buf, designBiquad("peaking", sampleRate, 190, 0.8, 0.9));
    buf = applyBiquad(buf, designBiquad("peaking", sampleRate, 6900, 2.0, -1.6));
  }

  return buf;
}

/**
 * Dynamic split-band sibilance de-esser (5.5-8.8 kHz sidechain detector) that
 * selectively attenuates sharp neural "s / sh / ch" hiss while preserving vowels.
 */
export function applyDeEsser(
  samples: Float32Array,
  sampleRate: number,
  options: { readonly thresholdDb?: number; readonly maxReductionDb?: number } = {},
): Float32Array {
  if (samples.length === 0 || sampleRate < 16000) return new Float32Array(samples);
  const thresholdDb = options.thresholdDb ?? -24;
  const maxReductionDb = Math.min(0, -(Math.abs(options.maxReductionDb ?? 4.5)));

  // Extract sibilant band (5.4 kHz - 8.8 kHz)
  const hp = applyBiquad(samples, designBiquad("highpass", sampleRate, 5400, 0.9));
  const sibBand = applyBiquad(hp, designBiquad("lowpass", sampleRate, Math.min(8800, sampleRate * 0.42), 0.9));

  const attack = Math.exp(-1 / Math.max(1, 0.002 * sampleRate));
  const release = Math.exp(-1 / Math.max(1, 0.045 * sampleRate));
  const out = new Float32Array(samples.length);
  let env = 0;

  for (let i = 0; i < samples.length; i++) {
    const s = sibBand[i] ?? 0;
    const x = samples[i] ?? 0;
    const absS = Math.abs(s);
    env = absS > env ? attack * env + (1 - attack) * absS : release * env + (1 - release) * absS;
    const envDb = env > 1e-7 ? 20 * Math.log10(env) : -140;
    let reductionDb = 0;
    if (envDb > thresholdDb) {
      reductionDb = Math.max(maxReductionDb, -(envDb - thresholdDb) * 0.65);
    }
    const bandGain = Math.pow(10, reductionDb / 20);
    // Recombine: subtract excess sibilance smoothly from full-band signal
    out[i] = x - s * (1 - bandGain);
  }
  return out;
}

/**
 * Subtle treated vocal-booth early reflections (6 short low-passed delay taps, 5.8-22.6 ms)
 * that eliminate unnatural "dead digital vacuum" sterility without adding reverberant wash.
 */
export function applyStudioAmbience(
  samples: Float32Array,
  sampleRate: number,
  wetDb = -25,
): Float32Array {
  if (samples.length === 0) return new Float32Array(0);
  const wetGain = Math.pow(10, wetDb / 20);
  const taps: ReadonlyArray<readonly [number, number]> = [
    [0.0058, 0.34],
    [0.0092, -0.28],
    [0.0127, 0.23],
    [0.0163, -0.19],
    [0.0191, 0.14],
    [0.0226, -0.11],
  ];
  const tapSamples = taps.map(([sec, gain]) => [Math.max(1, Math.round(sec * sampleRate)), gain] as const);

  const wet = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    let sum = 0;
    for (let t = 0; t < tapSamples.length; t++) {
      const [delay, g] = tapSamples[t]!;
      if (i >= delay) sum += (samples[i - delay] ?? 0) * g;
    }
    wet[i] = sum;
  }

  const dampedWet = applyBiquad(wet, designBiquad("lowpass", sampleRate, 3800, 0.707));
  const out = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    out[i] = (samples[i] ?? 0) + (dampedWet[i] ?? 0) * wetGain;
  }
  return out;
}

/**
 * Applies expressive acoustic coloration for inline style cues (`[whisper]`, `[excited]`, `[calm]`)
 * when running on lightweight backends (Piper / Kokoro) that don't parse acting prompts natively.
 */
export function applyExpressiveStyle(
  samples: Float32Array,
  sampleRate: number,
  style?: ExpressiveStyle,
): Float32Array {
  if (!style || style === "neutral" || samples.length === 0) return samples;
  if (style === "whisper") {
    let buf = applyBiquad(samples, designBiquad("highpass", sampleRate, 260, 0.707));
    buf = applyBiquad(buf, designBiquad("lowpass", sampleRate, 4600, 0.707));
    const breathBed = generateRoomTone(buf.length, sampleRate, -38, 0x57484953);
    for (let i = 0; i < buf.length; i++) {
      const env = Math.min(1, Math.abs(buf[i] ?? 0) * 5.5);
      buf[i] = (buf[i] ?? 0) * 0.62 + (breathBed[i] ?? 0) * env;
    }
    return buf;
  }
  if (style === "excited") {
    let buf = applyBiquad(samples, designBiquad("peaking", sampleRate, 2600, 1.0, 2.0));
    buf = applyBiquad(buf, designBiquad("highshelf", sampleRate, 5500, 0.707, 1.1));
    return buf;
  }
  // calm
  let buf = applyBiquad(samples, designBiquad("peaking", sampleRate, 175, 0.8, 1.4));
  buf = applyBiquad(buf, designBiquad("lowpass", sampleRate, 5800, 0.707));
  return buf;
}

/**
 * Smooth RMS studio vocal compressor (12 ms attack, 95 ms release, 2.4:1 ratio)
 * that evens out syllable dynamics like an analog studio condenser channel strip.
 */
export function applyVocalCompressor(
  samples: Float32Array,
  sampleRate: number,
  options: { readonly thresholdDb?: number; readonly ratio?: number; readonly makeupDb?: number } = {},
): Float32Array {
  if (samples.length === 0) return new Float32Array(0);
  const thresholdDb = options.thresholdDb ?? -20;
  const ratio = Math.max(1, options.ratio ?? 2.4);
  const makeup = Math.pow(10, (options.makeupDb ?? 1.2) / 20);
  const attackCoeff = Math.exp(-1 / Math.max(1, 0.012 * sampleRate));
  const releaseCoeff = Math.exp(-1 / Math.max(1, 0.095 * sampleRate));

  const out = new Float32Array(samples.length);
  let env = 0;

  for (let i = 0; i < samples.length; i++) {
    const x = samples[i] ?? 0;
    const level = Math.abs(x);
    env = level > env ? attackCoeff * env + (1 - attackCoeff) * level : releaseCoeff * env + (1 - releaseCoeff) * level;
    const envDb = env > 1e-7 ? 20 * Math.log10(env) : -140;
    let gainDb = 0;
    if (envDb > thresholdDb) {
      const over = envDb - thresholdDb;
      gainDb = over * (1 / ratio - 1);
    }
    out[i] = x * Math.pow(10, gainDb / 20) * makeup;
  }
  return out;
}

/** Applies raised-cosine (Hann) fade-in and fade-out to eliminate chunk boundary clicks. */
export function applyEdgeFades(
  samples: Float32Array,
  sampleRate: number,
  fadeMs = 10,
): Float32Array {
  const out = new Float32Array(samples);
  const fadeSamples = Math.min(
    Math.floor(out.length / 2),
    Math.max(1, Math.round((fadeMs / 1000) * sampleRate)),
  );
  for (let i = 0; i < fadeSamples; i++) {
    const gain = 0.5 * (1 - Math.cos((Math.PI * i) / fadeSamples));
    out[i] = (out[i] ?? 0) * gain;
    const tailIdx = out.length - 1 - i;
    out[tailIdx] = (out[tailIdx] ?? 0) * gain;
  }
  return out;
}

/**
 * Generates deterministic low-level pink-filtered studio room tone so stitched
 * pauses sound natural rather than abrupt digital silence.
 */
export function generateRoomTone(
  numSamples: number,
  sampleRate: number,
  levelDb = -62,
  seed = 0x564f584c,
): Float32Array {
  if (numSamples <= 0) return new Float32Array(0);
  const targetRms = Math.pow(10, levelDb / 20);
  const raw = new Float32Array(numSamples);

  let state = seed >>> 0 || 1;
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;

  for (let i = 0; i < numSamples; i++) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    const white = ((state >>> 0) / 0xffffffff) * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;
    raw[i] = pink;
  }

  const filtered = applyBiquad(raw, designBiquad("lowpass", sampleRate, 1800, 0.707));
  let sumSq = 0;
  for (let i = 0; i < filtered.length; i++) {
    const s = filtered[i] ?? 0;
    sumSq += s * s;
  }
  const rms = Math.sqrt(sumSq / Math.max(1, filtered.length));
  const scale = rms > 1e-12 ? targetRms / rms : 0;
  for (let i = 0; i < filtered.length; i++) {
    filtered[i] = (filtered[i] ?? 0) * scale;
  }
  return filtered;
}

/**
 * Generates a subtle, shaped vocal breath inhalation envelope (450–2500 Hz
 * band-passed airflow with gentle attack/decay) for explicit `[breath]` cues.
 */
export function generateBreathEnvelope(
  numSamples: number,
  sampleRate: number,
  levelDb = -46,
  seed = 0x42525448,
): Float32Array {
  if (numSamples <= 0) return new Float32Array(0);
  const base = generateRoomTone(numSamples, sampleRate, levelDb, seed);
  let shaped = applyBiquad(base, designBiquad("highpass", sampleRate, 420, 0.707));
  shaped = applyBiquad(shaped, designBiquad("lowpass", sampleRate, 2600, 0.707));

  for (let i = 0; i < numSamples; i++) {
    const t = i / Math.max(1, numSamples - 1);
    // Asymmetric inhalation swell: rises smoothly to peak at 38%, tapers gently
    const env = t < 0.38 ? Math.sin((t / 0.38) * (Math.PI / 2)) : Math.cos(((t - 0.38) / 0.62) * (Math.PI / 2));
    shaped[i] = (shaped[i] ?? 0) * env * env;
  }
  return shaped;
}

/**
 * Generates a warm descending vocal sigh airflow envelope (300-1800 Hz) for `[sigh]` cues.
 */
export function generateSighEnvelope(
  numSamples: number,
  sampleRate: number,
  levelDb = -43,
  seed = 0x53494748,
): Float32Array {
  if (numSamples <= 0) return new Float32Array(0);
  const base = generateRoomTone(numSamples, sampleRate, levelDb, seed);
  let shaped = applyBiquad(base, designBiquad("highpass", sampleRate, 280, 0.707));
  shaped = applyBiquad(shaped, designBiquad("lowpass", sampleRate, 1750, 0.707));
  for (let i = 0; i < numSamples; i++) {
    const t = i / Math.max(1, numSamples - 1);
    const env = t < 0.22 ? Math.sin((t / 0.22) * (Math.PI / 2)) : Math.pow(Math.cos(((t - 0.22) / 0.78) * (Math.PI / 2)), 1.6);
    shaped[i] = (shaped[i] ?? 0) * env;
  }
  return shaped;
}

/**
 * Generates a soft rhythmic 3-pulse chuckle breath contour for `[laugh]` cues on lightweight engines.
 */
export function generateLaughEnvelope(
  numSamples: number,
  sampleRate: number,
  levelDb = -42,
  seed = 0x4c415547,
): Float32Array {
  if (numSamples <= 0) return new Float32Array(0);
  const base = generateRoomTone(numSamples, sampleRate, levelDb, seed);
  let shaped = applyBiquad(base, designBiquad("highpass", sampleRate, 360, 0.707));
  shaped = applyBiquad(shaped, designBiquad("lowpass", sampleRate, 2200, 0.707));
  for (let i = 0; i < numSamples; i++) {
    const t = i / Math.max(1, numSamples - 1);
    const pulse = Math.pow(Math.max(0, Math.sin(t * Math.PI * 3)), 1.4);
    const taper = 1 - t * 0.45;
    shaped[i] = (shaped[i] ?? 0) * pulse * taper;
  }
  return shaped;
}

export interface StereoDialogueSegment {
  readonly pcm: Float32Array;
  /** Equal-power stereo pan: -1.0 hard left, 0.0 center, +1.0 hard right. */
  readonly pan: number;
  readonly pauseAfterMs: number;
}

/**
 * Renders multi-speaker dialogue onto a natural stereo soundstage (e.g., Host -0.22, Guest +0.22)
 * using equal-power panning and studio room-tone gaps.
 */
export function mixStereoDialogue(
  segments: readonly StereoDialogueSegment[],
  sampleRate: number,
  options: Pick<MasteringOptions, "roomTone" | "roomToneDb" | "edgeFadeMs"> = {},
): StereoAudioBufferData {
  const useRoomTone = options.roomTone ?? true;
  const roomToneDb = options.roomToneDb ?? -62;
  const edgeFadeMs = options.edgeFadeMs ?? 10;

  let totalLength = 0;
  const prepared = segments.map((seg) => {
    const faded = seg.pcm.length > 0 ? applyEdgeFades(seg.pcm, sampleRate, edgeFadeMs) : new Float32Array(0);
    const gapSamples = seg.pauseAfterMs > 0 ? Math.round((seg.pauseAfterMs / 1000) * sampleRate) : 0;
    totalLength += faded.length + gapSamples;
    return { faded, gapSamples, pan: Math.max(-1, Math.min(1, seg.pan)) };
  });

  const left = new Float32Array(totalLength);
  const right = new Float32Array(totalLength);
  let offset = 0;

  for (let i = 0; i < prepared.length; i++) {
    const item = prepared[i]!;
    const angle = ((item.pan + 1) * Math.PI) / 4; // 0 .. pi/2
    const gainL = Math.cos(angle);
    const gainR = Math.sin(angle);
    for (let j = 0; j < item.faded.length; j++) {
      const s = item.faded[j] ?? 0;
      left[offset + j] = s * gainL;
      right[offset + j] = s * gainR;
    }
    offset += item.faded.length;

    if (item.gapSamples > 0) {
      if (useRoomTone) {
        const toneL = applyEdgeFades(generateRoomTone(item.gapSamples, sampleRate, roomToneDb, 0x50414e00 + i * 31), sampleRate, 15);
        const toneR = applyEdgeFades(generateRoomTone(item.gapSamples, sampleRate, roomToneDb, 0x50414e77 + i * 37), sampleRate, 15);
        left.set(toneL, offset);
        right.set(toneR, offset);
      }
      offset += item.gapSamples;
    }
  }

  return { left, right, sampleRate };
}

/**
 * Broadcast podcast sidechain ducking mixer: overlays a background music bed underneath
 * speech, automatically ducking the bed by `duckDb` (default -18 dB) while speech is active
 * and smoothly swelling back up during intro/outro/pauses.
 */
export function mixWithBackgroundDucking(
  speech: Float32Array,
  musicBed: Float32Array,
  sampleRate: number,
  options: { readonly bedLevelDb?: number; readonly duckDb?: number; readonly thresholdDb?: number } = {},
): Float32Array {
  if (speech.length === 0) return new Float32Array(0);
  if (musicBed.length === 0) return new Float32Array(speech);

  const bedGain = Math.pow(10, (options.bedLevelDb ?? -14) / 20);
  const duckMinGain = Math.pow(10, (options.duckDb ?? -18) / 20);
  const threshold = Math.pow(10, (options.thresholdDb ?? -32) / 20);
  const attack = Math.exp(-1 / Math.max(1, 0.045 * sampleRate));
  const release = Math.exp(-1 / Math.max(1, 0.34 * sampleRate));

  const out = new Float32Array(speech.length);
  let speechEnv = 0;
  let currentDuck = 1;

  for (let i = 0; i < speech.length; i++) {
    const sp = speech[i] ?? 0;
    const bed = musicBed[i % musicBed.length] ?? 0;
    const absSp = Math.abs(sp);
    speechEnv = absSp > speechEnv ? attack * speechEnv + (1 - attack) * absSp : release * speechEnv + (1 - release) * absSp;
    const targetDuck = speechEnv > threshold ? duckMinGain : 1;
    currentDuck = targetDuck < currentDuck
      ? attack * currentDuck + (1 - attack) * targetDuck
      : release * currentDuck + (1 - release) * targetDuck;
    out[i] = sp + bed * bedGain * currentDuck;
  }

  return applySoftLimiter(out, -1.0);
}

/**
 * Pitch-preserving WSOLA (Waveform Similarity Overlap-Add) time-stretching so
 * dubbed speech fits exact SRT subtitle slots without chipmunk pitch distortion.
 * `speedFactor > 1` shortens duration (faster), `< 1` lengthens duration (slower).
 */
export function timeStretchWsola(
  samples: Float32Array,
  sampleRate: number,
  speedFactor: number,
): Float32Array {
  const rate = Math.max(0.55, Math.min(1.85, speedFactor));
  if (samples.length < 512 || Math.abs(rate - 1) < 0.015) {
    return new Float32Array(samples);
  }

  const winSize = Math.max(256, Math.round(0.028 * sampleRate)); // 28 ms Hann window
  const synHop = Math.floor(winSize / 2);
  const anaHop = Math.max(16, Math.round(synHop * rate));
  const searchRadius = Math.max(16, Math.round(0.008 * sampleRate)); // +/- 8 ms correlation search

  const hann = new Float32Array(winSize);
  for (let i = 0; i < winSize; i++) {
    hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (winSize - 1)));
  }

  const outLen = Math.max(winSize, Math.round(samples.length / rate));
  const out = new Float32Array(outLen);
  const norm = new Float32Array(outLen);

  let inPos = 0;
  let outPos = 0;

  while (outPos + winSize <= outLen && inPos < samples.length) {
    let bestOffset = 0;
    if (outPos > 0) {
      let bestCorr = -Infinity;
      const minDelta = Math.max(-searchRadius, -inPos);
      const maxDelta = Math.min(searchRadius, samples.length - winSize - inPos);
      for (let d = minDelta; d <= maxDelta; d += 4) {
        let corr = 0;
        for (let k = 0; k < synHop; k += 4) {
          corr += (out[outPos + k] ?? 0) * (samples[inPos + d + k] ?? 0);
        }
        if (corr > bestCorr) {
          bestCorr = corr;
          bestOffset = d;
        }
      }
    }

    const srcStart = Math.max(0, Math.min(samples.length - 1, inPos + bestOffset));
    for (let i = 0; i < winSize; i++) {
      const s = samples[srcStart + i] ?? 0;
      const w = hann[i] ?? 0;
      out[outPos + i] = (out[outPos + i] ?? 0) + s * w;
      norm[outPos + i] = (norm[outPos + i] ?? 0) + w;
    }

    inPos += anaHop;
    outPos += synHop;
  }

  for (let i = 0; i < outLen; i++) {
    const n = norm[i] ?? 0;
    if (n > 1e-4) out[i] = (out[i] ?? 0) / n;
  }
  return out;
}

/**
 * ITU-R BS.1770-4 K-weighted integrated loudness measurement (LUFS) with
 * 400 ms overlapping blocks (75% overlap) and absolute (-70 LUFS) + relative (-10 dB) gating.
 */
export function measureLufs(samples: Float32Array, sampleRate: number): number {
  if (samples.length === 0) return -Infinity;

  const stage1 = applyBiquad(samples, designBiquad("highshelf", sampleRate, 1681.97, 0.707175, 4.0));
  const weighted = applyBiquad(stage1, designBiquad("highpass", sampleRate, 38.135, 0.500327));

  const blockSize = Math.max(1, Math.round(0.4 * sampleRate));
  const stepSize = Math.max(1, Math.round(0.1 * sampleRate));

  const energies: number[] = [];
  if (weighted.length < blockSize) {
    let sumSq = 0;
    for (let i = 0; i < weighted.length; i++) {
      const s = weighted[i] ?? 0;
      sumSq += s * s;
    }
    const meanSq = sumSq / weighted.length;
    if (meanSq <= 1e-12) return -Infinity;
    return -0.691 + 10 * Math.log10(meanSq);
  }

  for (let start = 0; start + blockSize <= weighted.length; start += stepSize) {
    let sumSq = 0;
    for (let i = start; i < start + blockSize; i++) {
      const s = weighted[i] ?? 0;
      sumSq += s * s;
    }
    const meanSq = sumSq / blockSize;
    const blockLufs = meanSq > 1e-12 ? -0.691 + 10 * Math.log10(meanSq) : -Infinity;
    if (blockLufs > -70) {
      energies.push(meanSq);
    }
  }

  if (energies.length === 0) return -Infinity;

  const avgUngated = energies.reduce((a, b) => a + b, 0) / energies.length;
  const relThresholdLufs = -0.691 + 10 * Math.log10(avgUngated) - 10;
  const gated = energies.filter((e) => -0.691 + 10 * Math.log10(e) > relThresholdLufs);
  const finalList = gated.length > 0 ? gated : energies;
  const finalMeanSq = finalList.reduce((a, b) => a + b, 0) / finalList.length;

  return finalMeanSq > 1e-12 ? -0.691 + 10 * Math.log10(finalMeanSq) : -Infinity;
}

/** Measures sample peak level in dBFS. */
export function measurePeakDb(samples: Float32Array): number {
  let maxAbs = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i] ?? 0);
    if (a > maxAbs) maxAbs = a;
  }
  return maxAbs > 1e-12 ? 20 * Math.log10(maxAbs) : -Infinity;
}

/** Smooth soft-knee ceiling limiter that strictly keeps peaks under ceilingDb. */
export function applySoftLimiter(samples: Float32Array, ceilingDb = -1.0): Float32Array {
  const ceiling = Math.pow(10, ceilingDb / 20);
  const knee = ceiling * 0.84;
  const headroom = Math.max(1e-6, ceiling - knee);
  const out = new Float32Array(samples.length);

  for (let i = 0; i < samples.length; i++) {
    const x = samples[i] ?? 0;
    const absX = Math.abs(x);
    if (absX <= knee) {
      out[i] = x;
    } else {
      const sign = x >= 0 ? 1 : -1;
      const excess = absX - knee;
      const compressed = knee + headroom * Math.tanh(excess / headroom);
      out[i] = sign * Math.min(ceiling, compressed);
    }
  }
  return out;
}

/**
 * Resamples mono PCM between sample rates using cubic Hermite interpolation
 * so multi-backend audio (e.g. 22.05 kHz Piper + 24 kHz Kokoro) aligns cleanly.
 */
export function resamplePcm(
  samples: Float32Array,
  fromRate: number,
  toRate: number,
): Float32Array {
  if (fromRate === toRate || samples.length === 0) {
    return new Float32Array(samples);
  }
  const ratio = fromRate / toRate;
  const outLength = Math.max(1, Math.round(samples.length / ratio));
  const out = new Float32Array(outLength);
  const maxIdx = samples.length - 1;

  for (let i = 0; i < outLength; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;

    const y0 = samples[Math.max(0, idx - 1)] ?? 0;
    const y1 = samples[Math.min(maxIdx, idx)] ?? 0;
    const y2 = samples[Math.min(maxIdx, idx + 1)] ?? 0;
    const y3 = samples[Math.min(maxIdx, idx + 2)] ?? 0;

    const c0 = y1;
    const c1 = 0.5 * (y2 - y0);
    const c2 = y0 - 2.5 * y1 + 2 * y2 - 0.5 * y3;
    const c3 = 0.5 * (y3 - y0) + 1.5 * (y1 - y2);
    out[i] = ((c3 * frac + c2) * frac + c1) * frac + c0;
  }
  return out;
}

export interface StitchSegment {
  readonly pcm: Float32Array;
  readonly pauseAfterMs: number;
  readonly kind?: "speech" | "pause" | "breath" | "sigh" | "laugh";
}

/**
 * Equal-power sine/cosine overlap-add crossfade between two adjacent PCM buffers,
 * eliminating abrupt step transitions when stitching speech segments.
 */
export function crossfadeJoin(
  a: Float32Array,
  b: Float32Array,
  sampleRate: number,
  crossfadeMs = 16,
): Float32Array {
  if (a.length === 0) return new Float32Array(b);
  if (b.length === 0) return new Float32Array(a);
  const fade = Math.min(
    Math.floor(a.length / 2),
    Math.floor(b.length / 2),
    Math.max(1, Math.round((crossfadeMs / 1000) * sampleRate)),
  );
  if (fade <= 1) {
    const out = new Float32Array(a.length + b.length);
    out.set(a, 0);
    out.set(b, a.length);
    return out;
  }
  const out = new Float32Array(a.length + b.length - fade);
  out.set(a.subarray(0, a.length - fade), 0);
  const base = a.length - fade;
  for (let i = 0; i < fade; i++) {
    const t = i / fade;
    const gainA = Math.cos(t * Math.PI * 0.5);
    const gainB = Math.sin(t * Math.PI * 0.5);
    out[base + i] = (a[base + i] ?? 0) * gainA + (b[i] ?? 0) * gainB;
  }
  out.set(b.subarray(fade), a.length);
  return out;
}

/**
 * Subtle high-frequency harmonic air exciter for 22 kHz vocoders (e.g. Piper VITS)
 * upsampled to 24/48 kHz: derives soft upper-band harmonics above 4.2 kHz and blends
 * them delicately to lift dullness without boosting sibilance.
 */
export function enhanceBandwidthAir(
  samples: Float32Array,
  sampleRate: number,
  amount = 0.08,
): Float32Array {
  if (samples.length === 0 || sampleRate < 22000 || amount <= 0) {
    return new Float32Array(samples);
  }
  const drive = Math.max(0, Math.min(0.25, amount));
  const midHigh = applyBiquad(
    applyBiquad(samples, designBiquad("highpass", sampleRate, 3200, 0.707)),
    designBiquad("lowpass", sampleRate, Math.min(6800, sampleRate * 0.42), 0.707),
  );
  const excited = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const x = midHigh[i] ?? 0;
    // Asymmetric soft harmonic generator (produces smooth 2nd/3rd harmonics)
    excited[i] = Math.tanh(x * 2.4) - x * 0.7;
  }
  const airBand = applyBiquad(
    excited,
    designBiquad("highpass", sampleRate, Math.min(7200, sampleRate * 0.34), 0.707),
  );
  const out = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    out[i] = (samples[i] ?? 0) + (airBand[i] ?? 0) * drive;
  }
  return out;
}

/**
 * Stitches synthesized audio segments with click-free Hann fades, optional equal-power
 * crossfades, studio room tone during pauses, and shaped breath airflow envelopes.
 */
export function stitchSegments(
  segments: readonly StitchSegment[],
  sampleRate: number,
  options: Pick<MasteringOptions, "roomTone" | "roomToneDb" | "edgeFadeMs"> & { readonly crossfadeMs?: number } = {},
): Float32Array {
  const useRoomTone = options.roomTone ?? true;
  const roomToneDb = options.roomToneDb ?? -62;
  const edgeFadeMs = options.edgeFadeMs ?? 10;
  const crossfadeMs = Math.max(0, options.crossfadeMs ?? 0);

  const pieces: Float32Array[] = [];
  let totalLength = 0;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (!seg) continue;

    if (seg.pcm.length > 0) {
      const faded = applyEdgeFades(seg.pcm, sampleRate, edgeFadeMs);
      pieces.push(faded);
      totalLength += faded.length;
    }

    if (seg.pauseAfterMs > 0) {
      const gapSamples = Math.round((seg.pauseAfterMs / 1000) * sampleRate);
      if (gapSamples > 0) {
        let gap: Float32Array;
        if (seg.kind === "breath" && useRoomTone) {
          gap = generateBreathEnvelope(gapSamples, sampleRate, Math.min(-42, roomToneDb + 16), 0x42520000 + i * 97);
        } else if (seg.kind === "sigh" && useRoomTone) {
          gap = generateSighEnvelope(gapSamples, sampleRate, Math.min(-40, roomToneDb + 19), 0x53490000 + i * 97);
        } else if (seg.kind === "laugh" && useRoomTone) {
          gap = generateLaughEnvelope(gapSamples, sampleRate, Math.min(-40, roomToneDb + 20), 0x4c410000 + i * 97);
        } else if (useRoomTone) {
          gap = applyEdgeFades(
            generateRoomTone(gapSamples, sampleRate, roomToneDb, 0x564f5800 + i * 97),
            sampleRate,
            Math.min(25, seg.pauseAfterMs / 3),
          );
        } else {
          gap = new Float32Array(gapSamples);
        }
        pieces.push(gap);
        totalLength += gap.length;
      }
    }
  }

  if (crossfadeMs > 0 && pieces.length > 1) {
    let acc = pieces[0]!;
    for (let i = 1; i < pieces.length; i++) {
      acc = crossfadeJoin(acc, pieces[i]!, sampleRate, crossfadeMs);
    }
    return acc;
  }

  const out = new Float32Array(totalLength);
  let offset = 0;
  for (const piece of pieces) {
    out.set(piece, offset);
    offset += piece.length;
  }
  return out;
}

/**
 * Full studio mastering chain: DC offset removal -> human warmth & de-shimmer EQ ->
 * gentle vocal compression -> ITU-R BS.1770 LUFS loudness normalization -> -1.0 dBTP limiter.
 */
export function masterAudio(
  samples: Float32Array,
  sampleRate: number,
  options: MasteringOptions = {},
): { readonly samples: Float32Array; readonly sampleRate: number; readonly metrics: MasteringMetrics } {
  const profile = options.profile ?? "warm";
  const enabled = (options.enabled ?? true) && profile !== "raw";
  const targetLufs = options.targetLufs ?? -16.0;
  const peakCeilingDb = options.peakCeilingDb ?? -1.0;
  const vocalEq = options.vocalEq ?? true;
  const useDeEsser = options.deEsser ?? true;
  const useAmbience = options.studioAmbience ?? (profile === "warm" || profile === "intimate");
  const useCompressor = options.compressor ?? true;

  const durationSec = Number((samples.length / Math.max(1, sampleRate)).toFixed(3));
  const inputLufs = measureLufs(samples, sampleRate);

  if (!enabled || samples.length === 0) {
    return {
      samples: new Float32Array(samples),
      sampleRate,
      metrics: {
        inputLufs: Number.isFinite(inputLufs) ? Number(inputLufs.toFixed(2)) : -70,
        outputLufs: Number.isFinite(inputLufs) ? Number(inputLufs.toFixed(2)) : -70,
        gainAppliedDb: 0,
        peakDb: Number.isFinite(measurePeakDb(samples)) ? Number(measurePeakDb(samples).toFixed(2)) : -96,
        durationSec,
      },
    };
  }

  let buf = removeDcOffset(samples, sampleRate);
  if (vocalEq) {
    buf = applyVocalEq(buf, sampleRate, profile);
  }
  if (useDeEsser) {
    buf = applyDeEsser(buf, sampleRate);
  }
  if (useCompressor) {
    buf = applyVocalCompressor(buf, sampleRate);
  }
  if (useAmbience && (!options.environment || options.environment === "booth")) {
    buf = applyStudioAmbience(buf, sampleRate, profile === "intimate" ? -23 : -26);
  }
  if (options.environment && options.environment !== "none" && options.environment !== "booth") {
    buf = applyEnvironmentPreset(buf, sampleRate, options.environment);
  }

  const preLufs = measureLufs(buf, sampleRate);
  let gainDb = 0;
  if (Number.isFinite(preLufs) && preLufs > -65) {
    gainDb = Math.max(-24, Math.min(24, targetLufs - preLufs));
    const linearGain = Math.pow(10, gainDb / 20);
    for (let i = 0; i < buf.length; i++) {
      buf[i] = (buf[i] ?? 0) * linearGain;
    }
  }

  buf = applySoftLimiter(buf, peakCeilingDb);

  const outputLufs = measureLufs(buf, sampleRate);
  const peakDb = measurePeakDb(buf);

  return {
    samples: buf,
    sampleRate,
    metrics: {
      inputLufs: Number.isFinite(inputLufs) ? Number(inputLufs.toFixed(2)) : -70,
      outputLufs: Number.isFinite(outputLufs) ? Number(outputLufs.toFixed(2)) : -70,
      gainAppliedDb: Number(gainDb.toFixed(2)),
      peakDb: Number.isFinite(peakDb) ? Number(peakDb.toFixed(2)) : -96,
      durationSec,
    },
  };
}

// ─── DSP v3: Acoustic Environment Presets & Voice Isolator (v0.8.0) ─────────

/**
 * Applies physical acoustic environment coloration:
 * - `booth`: subtle treated studio reflections
 * - `radio`: FM broadcast warmth, presence, and mild analog saturation
 * - `telephone`: 300-3400 Hz narrowband telephony bandpass + crisp drive
 * - `hall`: algorithmic multi-tap conference/auditorium early & diffuse reflections
 * - `asmr`: ultra-close proximity warmth + delicate airy presence
 */
export function applyEnvironmentPreset(
  samples: Float32Array,
  sampleRate: number,
  preset: EnvironmentPreset,
): Float32Array {
  if (samples.length === 0 || preset === "none") return new Float32Array(samples);
  if (preset === "booth") return applyStudioAmbience(samples, sampleRate, -24);

  if (preset === "radio") {
    let x = applyBiquad(samples, designBiquad("lowshelf", sampleRate, 130, 0.7, 3.0));
    x = applyBiquad(x, designBiquad("peaking", sampleRate, 3100, 1.1, 2.4));
    x = applyVocalCompressor(x, sampleRate, { thresholdDb: -21, ratio: 3.6, makeupDb: 1.5 });
    const out = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) {
      out[i] = Math.tanh((x[i] ?? 0) * 1.18) / 1.12;
    }
    return out;
  }

  if (preset === "telephone") {
    let x = applyBiquad(samples, designBiquad("highpass", sampleRate, 320, 0.85));
    x = applyBiquad(x, designBiquad("lowpass", sampleRate, 3300, 0.85));
    x = applyBiquad(x, designBiquad("peaking", sampleRate, 1650, 1.4, 3.2));
    const out = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) {
      out[i] = Math.tanh((x[i] ?? 0) * 1.35) * 0.86;
    }
    return out;
  }

  if (preset === "hall") {
    const taps: ReadonlyArray<readonly [number, number]> = [
      [23, 0.14],
      [37, 0.12],
      [59, 0.1],
      [83, 0.08],
      [113, 0.06],
      [149, 0.045],
    ];
    const damped = applyBiquad(samples, designBiquad("lowpass", sampleRate, 3800, 0.7));
    const out = new Float32Array(samples.length);
    for (let i = 0; i < samples.length; i++) {
      let wet = 0;
      for (const [ms, gain] of taps) {
        const d = Math.round((ms / 1000) * sampleRate);
        if (i >= d) wet += (damped[i - d] ?? 0) * gain;
      }
      out[i] = (samples[i] ?? 0) * 0.88 + wet;
    }
    return out;
  }

  // asmr: close proximity bass bloom + silky air shelf
  let x = applyBiquad(samples, designBiquad("lowshelf", sampleRate, 145, 0.75, 3.2));
  x = applyBiquad(x, designBiquad("highshelf", sampleRate, 8800, 0.7, 2.8));
  return applyStudioAmbience(x, sampleRate, -30);
}

export interface VoiceIsolatorOptions {
  /** Attenuation applied during background-noise gaps in dB (default -28). */
  readonly noiseReductionDb?: number;
  /** Target loudness after isolation (default -16.0 LUFS). */
  readonly targetLufs?: number;
  /** Mastering profile applied after denoising (default 'warm'). */
  readonly profile?: MasteringProfile;
}

export interface VoiceIsolatorResult {
  readonly samples: Float32Array;
  readonly sampleRate: number;
  readonly noiseFloorDb: number;
  readonly speechPeakDb: number;
  readonly metrics: MasteringMetrics;
}

/**
 * Pure-TypeScript Studio Voice Isolator: cleans noisy microphone recordings via
 * sub-rumble high-pass filtering, adaptive 15 ms noise-floor tracking, smooth
 * soft-knee noise expansion/gating, de-essing, and -16 LUFS broadcast mastering.
 */
export function isolateVoice(
  samples: Float32Array,
  sampleRate: number,
  options: VoiceIsolatorOptions = {},
): VoiceIsolatorResult {
  const reductionDb = Math.max(-48, Math.min(-6, options.noiseReductionDb ?? -28));
  const floorGain = Math.pow(10, reductionDb / 20);

  // 1. Strip sub-85 Hz desk/HVAC rumble and ultra-high hiss > 11.5 kHz
  let clean = removeDcOffset(samples, sampleRate);
  clean = applyBiquad(clean, designBiquad("highpass", sampleRate, 85, 0.85));
  clean = applyBiquad(clean, designBiquad("highpass", sampleRate, 85, 0.85));
  if (sampleRate > 24000) {
    clean = applyBiquad(clean, designBiquad("lowpass", sampleRate, 11500, 0.75));
  }

  // 2. Measure 15 ms frame RMS distribution to estimate background noise floor automatically
  const frameLen = Math.max(64, Math.round(sampleRate * 0.015));
  const numFrames = Math.max(1, Math.ceil(clean.length / frameLen));
  const frameRms: number[] = [];
  for (let f = 0; f < numFrames; f++) {
    const start = f * frameLen;
    const end = Math.min(clean.length, start + frameLen);
    let sum = 0;
    for (let i = start; i < end; i++) {
      const s = clean[i] ?? 0;
      sum += s * s;
    }
    frameRms.push(Math.sqrt(sum / Math.max(1, end - start)));
  }

  const sorted = [...frameRms].sort((a, b) => a - b);
  const p15 = sorted[Math.floor(sorted.length * 0.15)] ?? 1e-5;
  const p92 = sorted[Math.floor(sorted.length * 0.92)] ?? 0.1;
  const noiseFloorDb = Number((20 * Math.log10(Math.max(1e-6, p15))).toFixed(2));
  const speechPeakDb = Number((20 * Math.log10(Math.max(1e-6, p92))).toFixed(2));

  // Gate threshold sits gracefully between ambient noise floor and speech body
  const openThresh = Math.max(p15 * 2.4, p92 * 0.06);
  const closeThresh = openThresh * 0.45;
  const attackCoeff = Math.exp(-1 / Math.max(1, sampleRate * 0.006));
  const releaseCoeff = Math.exp(-1 / Math.max(1, sampleRate * 0.095));

  const gated = new Float32Array(clean.length);
  let envGain = floorGain;
  for (let f = 0; f < numFrames; f++) {
    const rms = frameRms[f] ?? 0;
    let targetGain: number;
    if (rms >= openThresh) {
      targetGain = 1.0;
    } else if (rms <= closeThresh) {
      targetGain = floorGain;
    } else {
      const t = (rms - closeThresh) / Math.max(1e-9, openThresh - closeThresh);
      targetGain = floorGain + (1 - floorGain) * (t * t);
    }
    const start = f * frameLen;
    const end = Math.min(clean.length, start + frameLen);
    for (let i = start; i < end; i++) {
      const coeff = targetGain > envGain ? attackCoeff : releaseCoeff;
      envGain = coeff * envGain + (1 - coeff) * targetGain;
      gated[i] = (clean[i] ?? 0) * envGain;
    }
  }

  const mastered = masterAudio(gated, sampleRate, {
    enabled: true,
    profile: options.profile ?? "warm",
    targetLufs: options.targetLufs ?? -16.0,
    deEsser: true,
    compressor: true,
    studioAmbience: false,
  });

  return {
    samples: mastered.samples,
    sampleRate,
    noiseFloorDb,
    speechPeakDb,
    metrics: mastered.metrics,
  };
}
