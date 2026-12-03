import type { VoxLoom } from "./engine.js";
import type { SubtitleCue, SynthesisRequest } from "./types.js";

export interface AudiobookChapter {
  readonly index: number;
  readonly slug: string;
  readonly title: string;
  readonly text: string;
}

export interface RenderedChapter {
  readonly index: number;
  readonly slug: string;
  readonly title: string;
  readonly audio: Uint8Array;
  readonly srt: string;
  readonly vtt: string;
  readonly timestamps: readonly SubtitleCue[];
  readonly durationSec: number;
  readonly outputLufs: number;
}

export interface AudiobookResult {
  readonly chapters: readonly RenderedChapter[];
  readonly totalDurationSec: number;
  readonly voice: string;
  readonly lang: string;
}

function slugify(title: string, fallbackIdx: number): string {
  const clean = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return clean || `chapter-${String(fallbackIdx).padStart(2, "0")}`;
}

/**
 * Splits a Markdown or plain-text book into chapters by `#` / `##` headings.
 * If no headings are present, treats the whole document as Chapter 1.
 */
export function parseAudiobookChapters(markdown: string): AudiobookChapter[] {
  const normalized = markdown.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const lines = normalized.split("\n");
  const chapters: AudiobookChapter[] = [];
  let currentTitle = "Chapter 1";
  let currentLines: string[] = [];
  let hasExplicitHeading = false;

  const flush = () => {
    const body = currentLines.join("\n").trim();
    if (!body) return;
    const idx = chapters.length + 1;
    chapters.push({
      index: idx,
      slug: `${String(idx).padStart(2, "0")}-${slugify(currentTitle, idx)}`,
      title: currentTitle,
      text: hasExplicitHeading ? `${currentTitle}. [pause 550ms]\n\n${body}` : body,
    });
  };

  for (const line of lines) {
    const heading = line.match(/^\s{0,3}#{1,2}\s+(.+?)\s*#*$/);
    if (heading && heading[1]) {
      flush();
      currentTitle = heading[1].trim();
      currentLines = [];
      hasExplicitHeading = true;
    } else {
      currentLines.push(line);
    }
  }
  flush();

  return chapters;
}

/**
 * Synthesizes an entire multi-chapter Markdown audiobook with consistent -16 LUFS
 * mastering and per-chapter SRT/VTT transcripts.
 */
export async function synthesizeAudiobook(
  engine: VoxLoom,
  markdown: string,
  options: Omit<SynthesisRequest, "text"> = {},
): Promise<AudiobookResult> {
  const chapters = parseAudiobookChapters(markdown);
  if (chapters.length === 0) {
    throw new Error("Audiobook source contains no readable text.");
  }

  const rendered: RenderedChapter[] = [];
  let totalDurationSec = 0;
  let finalVoice = options.voice ?? "auto";
  let finalLang = options.lang ?? "auto";

  for (const ch of chapters) {
    const res = await engine.speak({ ...options, text: ch.text });
    finalVoice = res.voice;
    finalLang = res.lang;
    totalDurationSec += res.metrics.durationSec;
    rendered.push({
      index: ch.index,
      slug: ch.slug,
      title: ch.title,
      audio: res.audio,
      srt: res.srt,
      vtt: res.vtt,
      timestamps: res.timestamps,
      durationSec: res.metrics.durationSec,
      outputLufs: res.metrics.outputLufs,
    });
  }

  return {
    chapters: rendered,
    totalDurationSec: Number(totalDurationSec.toFixed(2)),
    voice: finalVoice,
    lang: finalLang,
  };
}
