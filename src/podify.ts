import type { DialogueSynthesisOptions, VoxLoom } from "./engine.js";
import { detectLanguage } from "./lang.js";
import type { SynthesisResult } from "./types.js";

export interface PodifyOptions extends Omit<DialogueSynthesisOptions, "lang"> {
  readonly lang?: string;
  readonly hostName?: string;
  readonly guestName?: string;
  readonly maxTurns?: number;
  /** Optional local Ollama / OpenAI-compatible chat endpoint to rewrite the article into lively dialogue. */
  readonly llmUrl?: string;
  readonly llmModel?: string;
  readonly llmApiKey?: string;
}

export interface PodifyResult extends SynthesisResult {
  readonly script: string;
  readonly turnCount: number;
}

/**
 * Strips HTML boilerplate or Markdown noise into clean readable paragraphs.
 */
export function extractReadableText(raw: string): { readonly title: string; readonly paragraphs: readonly string[] } {
  let title = "";
  let cleaned = raw;

  if (/<html|<body|<p\b|<article/i.test(raw)) {
    const titleMatch = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (titleMatch?.[1]) title = titleMatch[1].replace(/\s+/g, " ").trim();
    cleaned = raw
      .replace(/<(script|style|nav|footer|header|aside|noscript)[^>]*>[\s\S]*?<\/\1>/gi, "\n")
      .replace(/<\/(p|div|h1|h2|h3|h4|li|section|article|blockquote)>/gi, "\n\n")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'");
  } else {
    const mdHeading = raw.match(/^\s*#\s+(.+)$/m);
    if (mdHeading?.[1]) title = mdHeading[1].trim();
    cleaned = raw
      .replace(/```[\s\S]*?```/g, "\n")
      .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/^\s{0,3}#{1,6}\s+/gm, "")
      .replace(/[*_`~]/g, "");
  }

  const paragraphs = cleaned
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter((p) => p.length >= 25);

  return { title, paragraphs };
}

/**
 * Converts any article, notes, or webpage text into a NotebookLM-style two-speaker
 * conversational podcast script (`[Host]: ...` / `[Guest]: ...`). Runs 100% deterministically
 * offline, or uses a local Ollama/OpenAI LLM when `llmUrl` is provided.
 */
export async function scriptifyArticleToPodcast(
  sourceText: string,
  options: Pick<PodifyOptions, "lang" | "hostName" | "guestName" | "maxTurns" | "llmUrl" | "llmModel" | "llmApiKey"> = {},
): Promise<{ readonly script: string; readonly lang: string; readonly turnCount: number }> {
  const { title, paragraphs } = extractReadableText(sourceText);
  const sampleText = `${title} ${paragraphs.slice(0, 3).join(" ")}`.trim() || sourceText;
  const lang = options.lang && options.lang !== "auto" ? options.lang : detectLanguage(sampleText).lang;
  const host = options.hostName ?? "Host";
  const guest = options.guestName ?? "Guest";
  const maxTurns = Math.max(4, Math.min(24, options.maxTurns ?? 10));

  if (options.llmUrl) {
    try {
      const endpoint = `${options.llmUrl.replace(/\/+$/, "")}/chat/completions`;
      const prompt =
        lang === "tr"
          ? `Aşağıdaki metni iki kişilik doğal, samimi bir Türkçe podcast sohbetine dönüştür. Sadece [${host}]: ve [${guest}]: satırları yaz, toplam en fazla ${maxTurns} konuşma sırası olsun. Gerektiğinde [breath] veya [pause 300ms] kullan.\n\nMETİN:\n${paragraphs.slice(0, 8).join("\n\n").slice(0, 4500)}`
          : `Rewrite the following article into a lively, natural two-speaker podcast dialogue. Output ONLY [${host}]: and [${guest}]: lines (max ${maxTurns} turns). Add natural [breath] or [pause 300ms] cues where helpful.\n\nARTICLE:\n${paragraphs.slice(0, 8).join("\n\n").slice(0, 4500)}`;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(options.llmApiKey ? { Authorization: `Bearer ${options.llmApiKey}` } : {}),
        },
        body: JSON.stringify({
          model: options.llmModel ?? "llama3.2",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.7,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const generated = json.choices?.[0]?.message?.content?.trim();
        if (generated && generated.includes(`[${host}]:`)) {
          const turnCount = generated.split("\n").filter((l) => /^\[[^\]]+\]:/.test(l.trim())).length;
          return { script: generated, lang, turnCount };
        }
      }
    } catch {
      // Fall back cleanly to deterministic editorial scriptifier
    }
  }

  // Deterministic offline NotebookLM-style conversational script builder
  const usable = paragraphs.length > 0 ? paragraphs : [sourceText.trim()];
  const topic = title || (usable[0]?.split(/[.!?]/)[0]?.slice(0, 72) ?? (lang === "tr" ? "günün konusu" : "today's topic"));
  const lines: string[] = [];

  if (lang === "tr") {
    lines.push(`[${host}]: Merhaba, podcast özetine hoş geldiniz! [breath] Bugün masamızda oldukça ilgi çekici bir konu var: ${topic}.`);
    lines.push(`[${guest}]: Hoş bulduk! [pause 250ms] Hemen en kritik noktadan başlayalım: ${usable[0]?.slice(0, 220)}`);
    for (let i = 1; i < usable.length && lines.length < maxTurns - 2; i++) {
      const p = usable[i]!.slice(0, 230);
      if (i % 2 === 1) {
        lines.push(`[${host}]: Peki bunun pratikte bize anlattığı detay ne? [pause 220ms] ${p}`);
      } else {
        lines.push(`[${guest}]: Kesinlikle dikkat çekici bir tarafı daha var. [breath] ${p}`);
      }
    }
    lines.push(`[${host}]: Harika bir özet oldu, ağzına sağlık! [pause 250ms] Bir sonraki bölümde görüşmek üzere.`);
  } else {
    lines.push(`[${host}]: Welcome back to the audio deep dive! [breath] Today we are unpacking ${topic}.`);
    lines.push(`[${guest}]: Glad to be here. [pause 250ms] The core takeaway right up front is this: ${usable[0]?.slice(0, 220)}`);
    for (let i = 1; i < usable.length && lines.length < maxTurns - 2; i++) {
      const p = usable[i]!.slice(0, 230);
      if (i % 2 === 1) {
        lines.push(`[${host}]: That actually connects straight to the next point. [pause 220ms] ${p}`);
      } else {
        lines.push(`[${guest}]: Right, and here is why it matters in practice. [breath] ${p}`);
      }
    }
    lines.push(`[${host}]: What a clear breakdown. [pause 250ms] Thanks for listening, and see you in the next episode.`);
  }

  return { script: lines.join("\n"), lang, turnCount: lines.length };
}

/**
 * End-to-end NotebookLM-style podcast producer: accepts raw text, Markdown, or an HTTP(S) URL,
 * converts it into a natural two-speaker conversation, and renders a stereo -16 LUFS mastered WAV + SRT.
 */
export async function podifySource(
  engine: VoxLoom,
  textOrUrl: string,
  options: PodifyOptions = {},
): Promise<PodifyResult> {
  let rawContent = textOrUrl;
  if (/^https?:\/\//i.test(textOrUrl.trim())) {
    const res = await fetch(textOrUrl.trim(), {
      headers: { "User-Agent": "VoxLoom-Podify/0.7.0 (+https://github.com/musbabaff/voxloom)" },
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch URL '${textOrUrl}' (HTTP ${res.status}).`);
    }
    rawContent = await res.text();
  }

  const { script, lang, turnCount } = await scriptifyArticleToPodcast(rawContent, options);
  const rendered = await engine.dialogue(script, {
    ...options,
    lang,
    stereo: options.stereo ?? true,
  });

  return {
    ...rendered,
    script,
    turnCount,
  };
}
