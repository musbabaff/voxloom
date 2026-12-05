/**
 * Auto-Prosody & Micro-Tempo Director (v0.8.0)
 *
 * Breaks the monotonic "metronome AI cadence" by analyzing natural punctuation,
 * narrative pivots, parentheticals, and sentence rhythm — inserting subtle
 * `[breath]` / `[pause]` cues and suggesting gentle per-chunk micro-tempo shifts.
 */

export interface DirectedProsodyResult {
  readonly text: string;
  readonly cuesInserted: number;
}

const PIVOT_WORDS_TR = /\b(ama|fakat|ancak|lakin|oysa|üstelik|aslında|kısacası|özellikle|derken)\b/gi;
const PIVOT_WORDS_EN = /\b(however|actually|meanwhile|suddenly|honestly|instead|interestingly|finally)\b/gi;

/**
 * Enriches plain text with subtle human breath and pause pacing cues while
 * preserving any explicit cues already authored by the user.
 */
export function directProsody(input: string, lang = "en"): DirectedProsodyResult {
  let text = input.trim();
  if (!text) return { text: "", cuesInserted: 0 };

  let cuesInserted = 0;

  // 1. Dramatic ellipses -> natural 260ms beat
  text = text.replace(/\.\.\.(?!\s*\[pause)/g, () => {
    cuesInserted += 1;
    return "... [pause 260ms]";
  });

  // 2. Colon reveal pause (skip clock times like 14:30)
  text = text.replace(/(?<!\d):(?!\d|\s*\[pause)\s+/g, () => {
    cuesInserted += 1;
    return ": [pause 190ms] ";
  });

  // 3. Parenthetical asides -> calm intimate drop
  text = text.replace(/\(([^()]{8,90})\)/g, (m, inner: string) => {
    if (inner.includes("[calm]") || inner.includes("[whisper]")) return m;
    cuesInserted += 1;
    return `[pause 140ms] [calm] ${inner.trim()} [/calm] [pause 140ms]`;
  });

  // 4. Mid-sentence breath before strong narrative pivot after a comma or sentence end
  const pivotRe = lang === "tr" || lang === "az" ? PIVOT_WORDS_TR : PIVOT_WORDS_EN;
  text = text.replace(new RegExp(`([,;.!?]\\s+|\\]\\s+)(${pivotRe.source})`, "gi"), (m, sep: string, word: string) => {
    if (m.includes("[breath]")) return m;
    cuesInserted += 1;
    return `${sep}[breath] ${word}`;
  });

  // 5. Long paragraphs without breaths -> insert a calm inhalation at the middle sentence boundary
  const sentences = text.split(/(?<=[.!?])\s+/);
  if (sentences.length >= 3 && !text.includes("[breath]")) {
    const mid = Math.floor(sentences.length / 2);
    sentences[mid] = `[breath] ${sentences[mid]}`;
    cuesInserted += 1;
    text = sentences.join(" ");
  }

  return { text: text.replace(/\s{2,}/g, " ").trim(), cuesInserted };
}

/**
 * Computes a gentle human micro-tempo multiplier (0.93x .. 1.05x) for a speech chunk
 * so consecutive sentences avoid robotic uniform pacing.
 */
export function suggestChunkMicroTempo(chunkText: string, baseSpeed = 1.0): number {
  const t = chunkText.trim();
  if (!t) return baseSpeed;
  let factor = 1.0;
  const words = t.split(/\s+/).length;

  if (t.endsWith("?")) {
    // Slightly unhurried question contour
    factor *= 0.96;
  } else if (t.endsWith("!")) {
    // Energetic slight lift
    factor *= 1.03;
  } else if (words <= 5) {
    // Short punchy statement gets weight
    factor *= 0.94;
  } else if (words >= 20) {
    // Longer narrative clause flows gently faster
    factor *= 1.04;
  }

  return Number(Math.max(0.6, Math.min(1.8, baseSpeed * factor)).toFixed(3));
}
