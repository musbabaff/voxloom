import type { MasteringMetrics, MasteringOptions, MasteringProfile } from "./types.js";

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
  } else {
    // 'natural': subtle de-shimmer and gentle low body without heavy coloration
    buf = applyBiquad(buf, designBiquad("peaking", sampleRate, 190, 0.8, 0.9));
    buf = applyBiquad(buf, designBiquad("peaking", sampleRate, 6900, 2.0, -1.6));
  }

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
  readonly kind?: "speech" | "pause" | "breath";
}

/**
 * Stitches synthesized audio segments with click-free Hann fades, studio room
 * tone during pauses, and shaped breath airflow envelopes for `[breath]` cues.
 */
export function stitchSegments(
  segments: readonly StitchSegment[],
  sampleRate: number,
  options: Pick<MasteringOptions, "roomTone" | "roomToneDb" | "edgeFadeMs"> = {},
): Float32Array {
  const useRoomTone = options.roomTone ?? true;
  const roomToneDb = options.roomToneDb ?? -62;
  const edgeFadeMs = options.edgeFadeMs ?? 10;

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
  if (useCompressor) {
    buf = applyVocalCompressor(buf, sampleRate);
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
