import { applyBiquad, applyEdgeFades, designBiquad } from "./dsp.js";

export type SfxName =
  | "whoosh"
  | "chime"
  | "notification"
  | "applause"
  | "rain"
  | "typewriter"
  | "door"
  | "heartbeat";

export interface SfxResult {
  readonly name: SfxName;
  readonly samples: Float32Array;
  readonly sampleRate: number;
  readonly durationSec: number;
}

const SFX_NAMES: readonly SfxName[] = [
  "whoosh",
  "chime",
  "notification",
  "applause",
  "rain",
  "typewriter",
  "door",
  "heartbeat",
];

export function listSfxNames(): readonly SfxName[] {
  return SFX_NAMES;
}

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return (s / 0xffffffff) * 2 - 1;
  };
}

/**
 * Pure-TypeScript procedural studio sound-effect synthesizer (zero external audio files).
 * Ideal for podcast transitions, Shorts hooks, notifications, and multitrack DAW beds.
 */
export function synthesizeSfx(
  name: SfxName,
  sampleRate = 24000,
  durationSec?: number,
): SfxResult {
  const rng = makeRng(0x53465800 + name.charCodeAt(0) * 131 + name.length * 17);

  if (name === "whoosh") {
    const dur = durationSec ?? 0.65;
    const n = Math.round(sampleRate * dur);
    const out = new Float32Array(n);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const p = i / n;
      const env = Math.sin(Math.PI * p) ** 1.6;
      const cutoff = 0.04 + 0.42 * Math.sin(Math.PI * p);
      lp += cutoff * (rng() - lp);
      out[i] = lp * env * 0.55;
    }
    return { name, samples: applyEdgeFades(out, sampleRate, 15), sampleRate, durationSec: dur };
  }

  if (name === "chime" || name === "notification") {
    const dur = durationSec ?? (name === "chime" ? 1.15 : 0.52);
    const n = Math.round(sampleRate * dur);
    const out = new Float32Array(n);
    const notes = name === "chime" ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 987.77];
    const step = name === "chime" ? 0.09 : 0.11;
    for (let k = 0; k < notes.length; k++) {
      const freq = notes[k]!;
      const start = Math.round(k * step * sampleRate);
      for (let i = start; i < n; i++) {
        const t = (i - start) / sampleRate;
        const env = Math.exp(-t * (name === "chime" ? 3.8 : 7.5)) * Math.min(1, t / 0.008);
        out[i] =
          (out[i] ?? 0) +
          (0.24 * Math.sin(2 * Math.PI * freq * t) + 0.08 * Math.sin(2 * Math.PI * freq * 2 * t)) * env;
      }
    }
    return { name, samples: applyEdgeFades(out, sampleRate, 10), sampleRate, durationSec: dur };
  }

  if (name === "applause") {
    const dur = durationSec ?? 1.8;
    const n = Math.round(sampleRate * dur);
    const out = new Float32Array(n);
    // Layer 28 randomized soft hand-clap bursts
    for (let c = 0; c < 28; c++) {
      const start = Math.round(((rng() + 1) * 0.5) * (n - sampleRate * 0.15));
      const len = Math.round(sampleRate * (0.04 + ((rng() + 1) * 0.03)));
      for (let i = 0; i < len && start + i < n; i++) {
        const env = Math.exp(-(i / len) * 6.5);
        out[start + i] = (out[start + i] ?? 0) + rng() * env * 0.14;
      }
    }
    const shaped = applyBiquad(
      applyBiquad(out, designBiquad("highpass", sampleRate, 700, 0.7)),
      designBiquad("lowpass", sampleRate, 4600, 0.7),
    );
    return { name, samples: applyEdgeFades(shaped, sampleRate, 80), sampleRate, durationSec: dur };
  }

  if (name === "rain") {
    const dur = durationSec ?? 2.5;
    const n = Math.round(sampleRate * dur);
    const out = new Float32Array(n);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < n; i++) {
      const w = rng();
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      const drop = rng() > 0.996 ? rng() * 0.18 : 0;
      out[i] = (b0 + b1 + b2 + w * 0.025) * 0.45 + drop;
    }
    return { name, samples: applyEdgeFades(out, sampleRate, 120), sampleRate, durationSec: dur };
  }

  if (name === "typewriter") {
    const dur = durationSec ?? 0.9;
    const n = Math.round(sampleRate * dur);
    const out = new Float32Array(n);
    const hits = [0.05, 0.17, 0.28, 0.42, 0.53, 0.67, 0.79];
    for (const sec of hits) {
      const start = Math.round(sec * sampleRate);
      const len = Math.round(0.028 * sampleRate);
      for (let i = 0; i < len && start + i < n; i++) {
        const t = i / sampleRate;
        const env = Math.exp(-t * 160);
        out[start + i] = (out[start + i] ?? 0) + (rng() * 0.4 + Math.sin(2 * Math.PI * 1900 * t) * 0.25) * env;
      }
    }
    return { name, samples: applyEdgeFades(out, sampleRate, 10), sampleRate, durationSec: dur };
  }

  if (name === "door") {
    const dur = durationSec ?? 0.55;
    const n = Math.round(sampleRate * dur);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sampleRate;
      const thud = Math.sin(2 * Math.PI * (110 - 45 * Math.min(1, t * 4)) * t) * Math.exp(-t * 14) * 0.55;
      const latch = t > 0.16 && t < 0.21 ? rng() * Math.exp(-(t - 0.16) * 90) * 0.35 : 0;
      out[i] = thud + latch;
    }
    return { name, samples: applyEdgeFades(out, sampleRate, 12), sampleRate, durationSec: dur };
  }

  // heartbeat
  const dur = durationSec ?? 1.2;
  const n = Math.round(sampleRate * dur);
  const out = new Float32Array(n);
  const beats = [0.08, 0.28, 0.72, 0.92];
  for (let b = 0; b < beats.length; b++) {
    const start = Math.round(beats[b]! * sampleRate);
    const amp = b % 2 === 0 ? 0.62 : 0.42;
    const len = Math.round(0.16 * sampleRate);
    for (let i = 0; i < len && start + i < n; i++) {
      const t = i / sampleRate;
      const freq = 62 - t * 140;
      out[start + i] = (out[start + i] ?? 0) + Math.sin(2 * Math.PI * Math.max(28, freq) * t) * Math.exp(-t * 24) * amp;
    }
  }
  return { name: "heartbeat", samples: applyEdgeFades(out, sampleRate, 12), sampleRate, durationSec: dur };
}
