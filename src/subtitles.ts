import type { SubtitleCue, WordTiming } from "./types.js";

export interface TimedSpeechSegment {
  readonly text: string;
  readonly startSec: number;
  readonly endSec: number;
  readonly speaker?: string;
}

/**
 * Estimates word-level timings within a known sample-accurate chunk duration
 * weighted by spoken character count + slight punctuation breathing bias.
 */
export function estimateWordTimings(
  text: string,
  startSec: number,
  endSec: number,
): WordTiming[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const duration = Math.max(0.05, endSec - startSec);

  const weights = words.map((w) => {
    const cleanLen = w.replace(/[^\p{L}\p{N}]/gu, "").length;
    const punctBonus = /[,;:]$/.test(w) ? 1.8 : /[.!?…]$/.test(w) ? 2.4 : 0;
    return Math.max(1.5, cleanLen + punctBonus);
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const timings: WordTiming[] = [];
  let cursor = startSec;
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    const slice = (weights[i]! / totalWeight) * duration;
    const wEnd = i === words.length - 1 ? endSec : cursor + slice;
    timings.push({
      word: w,
      startSec: Number(cursor.toFixed(3)),
      endSec: Number(wEnd.toFixed(3)),
    });
    cursor = wEnd;
  }
  return timings;
}

/**
 * Builds indexed SubtitleCues (with word timings) from sample-accurate speech segments.
 */
export function buildSubtitleCues(segments: readonly TimedSpeechSegment[]): SubtitleCue[] {
  const cues: SubtitleCue[] = [];
  for (const seg of segments) {
    const cleaned = seg.text.trim();
    if (!cleaned) continue;
    const startSec = Number(Math.max(0, seg.startSec).toFixed(3));
    const endSec = Number(Math.max(startSec + 0.05, seg.endSec).toFixed(3));
    cues.push({
      index: cues.length + 1,
      startSec,
      endSec,
      text: cleaned,
      ...(seg.speaker ? { speaker: seg.speaker } : {}),
      words: estimateWordTimings(cleaned, startSec, endSec),
    });
  }
  return cues;
}

function formatTimestamp(sec: number, decimalSep: "," | "."): string {
  const clamped = Math.max(0, sec);
  const totalMs = Math.round(clamped * 1000);
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  const s = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const m = totalMin % 60;
  const h = Math.floor(totalMin / 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}${decimalSep}${String(ms).padStart(3, "0")}`;
}

/**
 * Formats subtitle cues into standard SubRip (.srt) format.
 */
export function formatSrt(cues: readonly SubtitleCue[]): string {
  return cues
    .map((cue, idx) => {
      const prefix = cue.speaker ? `${cue.speaker}: ` : "";
      return `${idx + 1}\n${formatTimestamp(cue.startSec, ",")} --> ${formatTimestamp(cue.endSec, ",")}\n${prefix}${cue.text}`;
    })
    .join("\n\n")
    .concat(cues.length > 0 ? "\n" : "");
}

/**
 * Formats subtitle cues into standard WebVTT (.vtt) format.
 */
export function formatVtt(cues: readonly SubtitleCue[]): string {
  const body = cues
    .map((cue) => {
      const prefix = cue.speaker ? `<v ${cue.speaker}>` : "";
      return `${formatTimestamp(cue.startSec, ".")} --> ${formatTimestamp(cue.endSec, ".")}\n${prefix}${cue.text}`;
    })
    .join("\n\n");
  return body ? `WEBVTT\n\n${body}\n` : "WEBVTT\n";
}
