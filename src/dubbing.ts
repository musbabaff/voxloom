import { applyEdgeFades, masterAudio, resamplePcm, timeStretchWsola } from "./dsp.js";
import type { VoxLoom } from "./engine.js";
import { buildSubtitleCues, formatSrt, formatVtt } from "./subtitles.js";
import type { MasteringMetrics, SubtitleCue, SynthesisRequest } from "./types.js";
import { encodeWav } from "./wav.js";

export interface ParsedSubtitleCue {
  readonly index: number;
  readonly startSec: number;
  readonly endSec: number;
  readonly text: string;
}

export interface DubbingOptions extends Omit<SynthesisRequest, "text"> {
  /** Maximum pitch-safe WSOLA speedup when a dubbed line exceeds its subtitle window. Default: 1.45. */
  readonly maxSpeedup?: number;
  /** Minimum gap left before the next subtitle cue (seconds). Default: 0.04. */
  readonly guardGapSec?: number;
}

export interface DubbingResult {
  readonly audio: Uint8Array;
  readonly pcm: Float32Array;
  readonly sampleRate: number;
  readonly cues: readonly SubtitleCue[];
  readonly srt: string;
  readonly vtt: string;
  readonly metrics: MasteringMetrics;
  readonly stats: {
    readonly totalCues: number;
    readonly stretchedCues: number;
    readonly maxStretchFactor: number;
  };
}

function parseTimestamp(raw: string): number {
  const m = raw.trim().match(/(?:(\d{1,2}):)?(\d{2}):(\d{2})[,.](\d{1,3})/);
  if (!m) return 0;
  const h = Number(m[1] ?? 0);
  const min = Number(m[2] ?? 0);
  const sec = Number(m[3] ?? 0);
  const ms = Number((m[4] ?? "0").padEnd(3, "0"));
  return h * 3600 + min * 60 + sec + ms / 1000;
}

/**
 * Parses standard SubRip (.srt) or WebVTT (.vtt) subtitle text into timed cues.
 */
export function parseSubtitles(input: string): ParsedSubtitleCue[] {
  const cleaned = input.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/^WEBVTT[^\n]*\n+/i, "");
  const blocks = cleaned.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  const cues: ParsedSubtitleCue[] = [];

  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    const timeIdx = lines.findIndex((l) => l.includes("-->"));
    if (timeIdx < 0) continue;
    const [rawStart, rawEnd] = (lines[timeIdx] ?? "").split("-->");
    if (!rawStart || !rawEnd) continue;
    const startSec = parseTimestamp(rawStart);
    const endSec = Math.max(startSec + 0.1, parseTimestamp(rawEnd.trim().split(/\s+/)[0] ?? rawEnd));
    const text = lines
      .slice(timeIdx + 1)
      .join(" ")
      .replace(/<\/?[^>]+>/g, "")
      .trim();
    if (!text) continue;
    cues.push({ index: cues.length + 1, startSec, endSec, text });
  }

  return cues.sort((a, b) => a.startSec - b.startSec);
}

/**
 * Synthesizes a time-aligned video dubbing audio track from an SRT/VTT subtitle file,
 * automatically applying pitch-safe WSOLA time-stretching whenever a spoken line exceeds
 * its subtitle window so dialogue stays locked to the video timeline.
 */
export async function dubSubtitles(
  engine: VoxLoom,
  subtitlesText: string,
  options: DubbingOptions = {},
): Promise<DubbingResult> {
  const parsed = parseSubtitles(subtitlesText);
  if (parsed.length === 0) {
    throw new Error("No valid SRT or WebVTT cues found in subtitle input.");
  }

  const maxSpeedup = Math.max(1.0, Math.min(1.8, options.maxSpeedup ?? 1.45));
  const guardGapSec = Math.max(0, options.guardGapSec ?? 0.04);

  let outputRate = options.sampleRate ?? 24000;
  let detectedRate = false;
  let stretchedCues = 0;
  let maxStretchFactor = 1.0;

  const placed: Array<{ startSample: number; pcm: Float32Array; text: string }> = [];

  for (let i = 0; i < parsed.length; i++) {
    const cue = parsed[i]!;
    const nextCue = parsed[i + 1];
    const part = await engine.speak({
      ...options,
      text: cue.text,
      master: false,
    });

    if (!options.sampleRate && !detectedRate) {
      outputRate = part.sampleRate;
      detectedRate = true;
    }

    let pcm =
      part.sampleRate === outputRate
        ? part.pcm
        : resamplePcm(part.pcm, part.sampleRate, outputRate);

    const slotDur = Math.max(0.15, cue.endSec - cue.startSec);
    const hardLimit = nextCue
      ? Math.max(slotDur, nextCue.startSec - cue.startSec - guardGapSec)
      : slotDur * 1.15;
    const actualDur = pcm.length / outputRate;

    if (actualDur > hardLimit && hardLimit > 0.15) {
      const neededFactor = Math.min(maxSpeedup, actualDur / hardLimit);
      if (neededFactor > 1.03) {
        pcm = timeStretchWsola(pcm, outputRate, neededFactor);
        stretchedCues++;
        if (neededFactor > maxStretchFactor) maxStretchFactor = neededFactor;
      }
    }

    pcm = applyEdgeFades(pcm, outputRate, 10);
    placed.push({
      startSample: Math.max(0, Math.round(cue.startSec * outputRate)),
      pcm,
      text: part.normalizedText,
    });
  }

  let totalSamples = 0;
  for (const p of placed) {
    totalSamples = Math.max(totalSamples, p.startSample + p.pcm.length);
  }
  const lastEndSample = Math.round((parsed[parsed.length - 1]?.endSec ?? 0) * outputRate);
  totalSamples = Math.max(totalSamples, lastEndSample);

  const timeline = new Float32Array(totalSamples);
  const timedMeta: Array<{ text: string; startSec: number; endSec: number }> = [];

  for (const p of placed) {
    for (let j = 0; j < p.pcm.length; j++) {
      const idx = p.startSample + j;
      if (idx < timeline.length) {
        timeline[idx] = (timeline[idx] ?? 0) + (p.pcm[j] ?? 0);
      }
    }
    timedMeta.push({
      text: p.text,
      startSec: p.startSample / outputRate,
      endSec: (p.startSample + p.pcm.length) / outputRate,
    });
  }

  const masterCfg =
    options.master === false
      ? { enabled: false }
      : typeof options.master === "object"
        ? options.master
        : { enabled: true };

  const mastered = masterAudio(timeline, outputRate, masterCfg);
  const cues = buildSubtitleCues(timedMeta);

  return {
    audio: encodeWav(mastered.samples, outputRate),
    pcm: mastered.samples,
    sampleRate: outputRate,
    cues,
    srt: formatSrt(cues),
    vtt: formatVtt(cues),
    metrics: mastered.metrics,
    stats: {
      totalCues: parsed.length,
      stretchedCues,
      maxStretchFactor: Number(maxStretchFactor.toFixed(2)),
    },
  };
}
