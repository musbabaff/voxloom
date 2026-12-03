import type { SubtitleCue } from "./types.js";

/**
 * Standard Oculus / Unity / Godot / Live2D 15-shape lip-sync viseme set.
 */
export type VisemeShape =
  | "sil"
  | "PP"
  | "FF"
  | "TH"
  | "DD"
  | "kk"
  | "CH"
  | "SS"
  | "nn"
  | "RR"
  | "aa"
  | "E"
  | "I"
  | "O"
  | "U";

export interface VisemeCue {
  readonly startSec: number;
  readonly endSec: number;
  readonly viseme: VisemeShape;
  readonly weight: number;
}

export interface VisemeFrame {
  readonly timeSec: number;
  readonly viseme: VisemeShape;
  readonly openness: number;
  readonly rms: number;
}

export interface VisemeTimeline {
  readonly fps: number;
  readonly durationSec: number;
  readonly cues: readonly VisemeCue[];
  readonly frames: readonly VisemeFrame[];
}

function textToVisemeSequence(text: string): VisemeShape[] {
  const lower = text.toLocaleLowerCase("tr-TR");
  const out: VisemeShape[] = [];

  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i] ?? "";
    const pair = lower.slice(i, i + 2);

    if (pair === "th") { out.push("TH"); i++; continue; }
    if (pair === "sh" || pair === "ch") { out.push("CH"); i++; continue; }
    if (pair === "oo" || pair === "ou") { out.push("U"); i++; continue; }
    if (pair === "ee" || pair === "ea") { out.push("I"); i++; continue; }

    if (/[aâ]/.test(ch)) out.push("aa");
    else if (/[e]/.test(ch)) out.push("E");
    else if (/[iıîy]/.test(ch)) out.push("I");
    else if (/[oö]/.test(ch)) out.push("O");
    else if (/[uüw]/.test(ch)) out.push("U");
    else if (/[pbm]/.test(ch)) out.push("PP");
    else if (/[fv]/.test(ch)) out.push("FF");
    else if (/[dt]/.test(ch)) out.push("DD");
    else if (/[kgqğh]/.test(ch)) out.push("kk");
    else if (/[çşcj]/.test(ch)) out.push("CH");
    else if (/[szx]/.test(ch)) out.push("SS");
    else if (/[nl]/.test(ch)) out.push("nn");
    else if (/[r]/.test(ch)) out.push("RR");
    else if (/[,.;:!?]/.test(ch)) out.push("sil");
  }

  return out.length > 0 ? out : ["sil"];
}

function measureWindowRms(pcm: Float32Array, startSample: number, endSample: number): number {
  const s = Math.max(0, Math.min(pcm.length, startSample));
  const e = Math.max(s + 1, Math.min(pcm.length, endSample));
  let sum = 0;
  for (let i = s; i < e; i++) {
    const v = pcm[i] ?? 0;
    sum += v * v;
  }
  return Math.sqrt(sum / Math.max(1, e - s));
}

/**
 * Generates a game-engine & avatar-ready lip-sync timeline (viseme cues + 40 fps
 * openness frames) combining multilingual grapheme-to-viseme mapping with real PCM RMS energy.
 */
export function generateVisemes(
  text: string,
  pcm: Float32Array,
  sampleRate: number,
  subtitleCues?: readonly SubtitleCue[],
  fps = 40,
): VisemeTimeline {
  const durationSec = Number((pcm.length / Math.max(1, sampleRate)).toFixed(3));
  const cues: VisemeCue[] = [];

  const spans: Array<{ startSec: number; endSec: number; text: string }> =
    subtitleCues && subtitleCues.length > 0
      ? subtitleCues.map((c) => ({ startSec: c.startSec, endSec: c.endSec, text: c.text }))
      : [{ startSec: 0, endSec: Math.max(0.05, durationSec), text }];

  for (const span of spans) {
    const seq = textToVisemeSequence(span.text);
    const spanDur = Math.max(0.05, span.endSec - span.startSec);
    const step = spanDur / seq.length;
    for (let i = 0; i < seq.length; i++) {
      const sSec = span.startSec + i * step;
      const eSec = i === seq.length - 1 ? span.endSec : sSec + step;
      const rms = measureWindowRms(pcm, Math.floor(sSec * sampleRate), Math.ceil(eSec * sampleRate));
      const shape: VisemeShape = rms < 0.008 ? "sil" : seq[i]!;
      const weight = Number(Math.min(1, rms * 5.2).toFixed(3));
      const prev = cues[cues.length - 1];
      if (prev && prev.viseme === shape && Math.abs(prev.endSec - sSec) < 0.004) {
        cues[cues.length - 1] = {
          startSec: prev.startSec,
          endSec: Number(eSec.toFixed(3)),
          viseme: shape,
          weight: Number(Math.max(prev.weight, weight).toFixed(3)),
        };
      } else {
        cues.push({
          startSec: Number(sSec.toFixed(3)),
          endSec: Number(eSec.toFixed(3)),
          viseme: shape,
          weight,
        });
      }
    }
  }

  const frameStepSec = 1 / Math.max(10, fps);
  const frameCount = Math.max(1, Math.ceil(durationSec * fps));
  const frames: VisemeFrame[] = [];
  let cuePtr = 0;

  for (let f = 0; f < frameCount; f++) {
    const t = f * frameStepSec;
    while (cuePtr + 1 < cues.length && (cues[cuePtr]?.endSec ?? 0) < t) {
      cuePtr++;
    }
    const activeCue = cues[cuePtr];
    const startSample = Math.floor(t * sampleRate);
    const endSample = Math.ceil((t + frameStepSec) * sampleRate);
    const rms = measureWindowRms(pcm, startSample, endSample);
    const isSilent = rms < 0.008;
    const viseme: VisemeShape = isSilent ? "sil" : (activeCue?.viseme ?? "aa");
    const vowelBoost = viseme === "aa" || viseme === "O" ? 1.25 : viseme === "E" || viseme === "U" ? 0.95 : viseme === "PP" || viseme === "sil" ? 0.08 : 0.55;
    const openness = Number(Math.min(1, rms * 4.8 * vowelBoost).toFixed(3));

    frames.push({
      timeSec: Number(t.toFixed(3)),
      viseme,
      openness,
      rms: Number(rms.toFixed(4)),
    });
  }

  return { fps, durationSec, cues, frames };
}
