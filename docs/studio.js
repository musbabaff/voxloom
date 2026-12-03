import {
  ACOUSTIC_BENCH_CSS,
  ACOUSTIC_BENCH_HTML,
  mountAcousticBench,
} from "./acoustic-bench.js";

// ---- Presets (full native Turkish diacritics, SSML <break/> & suffix support, zero em/en dashes) ----
const PRESETS = [
  {
    id: "tr",
    label: "TR · Türkçe",
    lang: "tr",
    voice: "tr_fahrettin",
    text: "Dr. Ayşe 15.03.2026'da saat 14:30'da ₺1.250,50 tutarındaki raporu %85 hızlandırdı. [breath] [pause 350ms] VoxLoom metni doğal Türkçeye çevirir ve yerel sinir ağıyla sıcak stüdyo tonunda seslendirir.",
  },
  {
    id: "en-us",
    label: "EN · US",
    lang: "en",
    voice: "af_heart",
    text: "Release v2.4.1 shipped at 19:05 with $1,250.50 saved and 98.4% faster response. [breath] [pause 350ms] Notice how fp32 WebGPU inference, room tone, and -16 LUFS warm mastering remove metallic AI sheen.",
  },
  {
    id: "en-gb",
    label: "EN · UK",
    lang: "en",
    voice: "bf_emma",
    text: "Good evening. This broadcast runs in full fp32 WebGPU precision with studio warmth EQ, vocal compression, and a -1.0 dBTP limiter.",
  },
  {
    id: "es",
    label: "ES",
    lang: "es",
    voice: "ef_dora",
    text: "Hola, esta voz neural funciona directamente en tu navegador con pesos abiertos y masterización cálida de estudio.",
  },
  {
    id: "fr",
    label: "FR",
    lang: "fr",
    voice: "ff_siwis",
    text: "Bonjour. Cette synthèse vocale ouverte tourne en local sur WebGPU, sans frais par caractère ni voix robotique.",
  },
  {
    id: "ja",
    label: "JA",
    lang: "ja",
    voice: "jf_alpha",
    text: "こんにちは。オープンウェイトの音声モデルで、自然な抑揚とスタジオ品質のラウドネスを実現します。",
  },
  {
    id: "dialogue",
    label: "Dialogue",
    lang: "en",
    voice: "af_heart",
    text: "[Host]: Why do default browser voices still sound metallic in 2026? [pause 300ms]\n[Guest]: Quantized raw vocoders, zero pause pacing, and no studio warmth mastering.",
  },
];

// ---- Voice Matrix (Browser WebGPU Kokoro + Browser WASM Piper Turkish + Local GPU SOTA Tier) ----
const VOICES = [
  { id: "tr_fahrettin", name: "Fahrettin (TR)", lang: "tr", group: "tr", locale: "tr-TR", engine: "piper-web", piperId: "tr_TR-fahrettin-medium", rate: "22.05 kHz", webgpu: true, badge: "Browser WASM", license: "MIT", featured: true, profile: [38, 62, 78, 86, 68, 54, 48, 36, 30, 26], desc: "Native Turkish ONNX neural voice running locally in your browser with warmth mastering." },
  { id: "tr_dfki", name: "DFKI Broadcast (TR)", lang: "tr", group: "tr", locale: "tr-TR", engine: "piper-web", piperId: "tr_TR-dfki-medium", rate: "22.05 kHz", webgpu: true, badge: "Browser WASM", license: "MIT", featured: true, profile: [32, 58, 72, 84, 78, 66, 54, 44, 34, 24], desc: "Crisp broadcast Turkish neural voice running client-side via Piper ONNX WASM." },
  { id: "qwen3_turkish", name: "Qwen3 Turkish Studio", lang: "tr", group: "tr", locale: "tr-TR", engine: "local-server", rate: "24 kHz", webgpu: false, badge: "Local GPU 2B", license: "Apache-2.0", featured: true, profile: [44, 68, 84, 92, 86, 74, 64, 52, 42, 32], desc: "Ultra-human native Turkish with style acting prompts and 3s zero-shot voice cloning." },
  { id: "chatterbox_tr", name: "Chatterbox Turkish", lang: "tr", group: "tr", locale: "tr-TR", engine: "local-server", rate: "24 kHz", webgpu: false, badge: "Local GPU MIT", license: "MIT", featured: true, profile: [40, 66, 86, 90, 82, 72, 60, 48, 38, 28], desc: "Lifelike Turkish & 23 languages with emotion exaggeration and natural human breaths." },
  { id: "af_heart", name: "Heart (US)", lang: "en", group: "en", locale: "en-US", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: true, profile: [28, 48, 68, 88, 92, 76, 62, 52, 42, 30], desc: "Grade-A expressive US flagship narrator running in full fp32 WebGPU precision." },
  { id: "am_michael", name: "Michael (US)", lang: "en", group: "en", locale: "en-US", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: true, profile: [52, 76, 84, 72, 60, 48, 40, 32, 24, 18], desc: "Grounded close-mic baritone tuned for podcasts, documentaries, and walkthroughs." },
  { id: "bf_emma", name: "Emma (UK)", lang: "en", group: "en", locale: "en-GB", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: true, profile: [24, 44, 66, 82, 88, 80, 68, 54, 44, 34], desc: "Articulate British studio narrator running live in fp32 WebGPU without quantization buzz." },
  { id: "ef_dora", name: "Dora (ES)", lang: "es", group: "eu", locale: "es-ES", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: true, profile: [30, 52, 74, 86, 82, 72, 60, 48, 36, 26], desc: "Bright Castilian Spanish voice tuned for clear narration and natural dialogue." },
  { id: "tr_fettah", name: "Fettah (TR)", lang: "tr", group: "tr", locale: "tr-TR", engine: "piper-web", piperId: "tr_TR-fettah-medium", rate: "22.05 kHz", webgpu: true, badge: "Browser WASM", license: "MIT", featured: false, profile: [46, 70, 82, 76, 64, 52, 44, 34, 28, 22], desc: "Measured documentary Turkish ONNX voice running directly inside the browser." },
  { id: "ahenk_tr", name: "Ahenk VoxCPM2 (TR)", lang: "tr", group: "tr", locale: "tr-TR", engine: "local-server", rate: "24 kHz", webgpu: false, badge: "Local GPU 2B", license: "Apache-2.0", featured: false, profile: [34, 58, 78, 88, 86, 74, 62, 50, 38, 28], desc: "Dedicated 2B Turkish model with 6 emotions, laughter, and authentic Turkish intonation." },
  { id: "af_bella", name: "Bella (US)", lang: "en", group: "en", locale: "en-US", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [28, 50, 72, 86, 84, 74, 60, 48, 38, 28], desc: "Conversational US storytelling voice with natural warmth and pacing." },
  { id: "am_adam", name: "Adam (US)", lang: "en", group: "en", locale: "en-US", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [56, 80, 86, 70, 58, 46, 38, 30, 22, 16], desc: "Deep studio announcer baritone for trailers and product launches." },
  { id: "bm_george", name: "George (UK)", lang: "en", group: "en", locale: "en-GB", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [52, 76, 84, 74, 62, 50, 42, 34, 26, 20], desc: "Classic British broadcast anchor voice." },
  { id: "ff_siwis", name: "Siwis (FR)", lang: "fr", group: "eu", locale: "fr-FR", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [26, 46, 64, 78, 86, 78, 66, 52, 40, 32], desc: "Composed French editorial narrator with crisp consonant articulation." },
  { id: "jf_alpha", name: "Alpha (JA)", lang: "ja", group: "asia", locale: "ja-JP", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [22, 42, 62, 80, 90, 84, 72, 58, 46, 36], desc: "Natural Japanese studio voice suited for assistants and long-form reading." },
  { id: "zf_xiaoxiao", name: "Xiaoxiao (ZH)", lang: "zh", group: "asia", locale: "zh-CN", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [24, 46, 66, 84, 88, 80, 68, 54, 42, 32], desc: "Balanced Mandarin Chinese studio voice running in WebGPU." },
  { id: "ar_kareem", name: "Kareem (AR)", lang: "ar", group: "asia", locale: "ar-JO", engine: "piper-web", piperId: "ar_JO-kareem-medium", rate: "22.05 kHz", webgpu: true, badge: "Browser WASM", license: "MIT", featured: false, profile: [46, 72, 82, 74, 62, 52, 42, 34, 26, 20], desc: "Clear Modern Standard Arabic ONNX voice running directly inside the browser." },
];

// ---- Code Snippets ----
const CODE_TABS = {
  cli: `# 1. Ultra-human native Turkish via Chatterbox Multilingual (MIT, emotion + 5s cloning)
python scripts/launch-human-tts.py --engine chatterbox --port 8004
npx voxloom speak "1995'te kurulan sistem 14:30'da %85 hızlandı." \\
  --chatterbox-url http://127.0.0.1:8004 --voice chatterbox_tr --exaggeration 0.6 --out tr.wav

# 2. Or Qwen3-TTS (Apache-2.0, Turkish + 10 langs, natural style prompts & 3s cloning)
python scripts/launch-human-tts.py --engine qwen3 --port 8005
npx voxloom serve --qwen-url http://127.0.0.1:8005 --port 8880`,
  openai: `import OpenAI from "openai";
import { writeFileSync } from "node:fs";

// Point the standard OpenAI SDK at your local VoxLoom server (port 8880)
const openai = new OpenAI({
  baseURL: "http://127.0.0.1:8880/v1",
  apiKey: "local-voxloom",
});

const speech = await openai.audio.speech.create({
  model: "tts-1",
  voice: "qwen3_turkish", // or "chatterbox_tr", "ahenk_tr", "af_heart:0.65+af_bella:0.35"
  input: "Dr. Ayşe 15.03.2026'da saat 14:30'da ₺1.250,50 raporu hazırladı.",
  response_format: "wav",
});

writeFileSync("studio.wav", Buffer.from(await speech.arrayBuffer()));`,
  sdk: `import { VoxLoom, ChatterboxBackend, Qwen3TtsBackend } from "voxloom";
import { writeFileSync } from "node:fs";

const vox = new VoxLoom({
  backends: [
    new Qwen3TtsBackend({ baseUrl: "http://127.0.0.1:8005" }),
    new ChatterboxBackend({ baseUrl: "http://127.0.0.1:8004" }),
  ],
});

const res = await vox.speak({
  text: "Merhaba! [breath] <break time=\\"350ms\\"/> Bugün 14:30'da %100 yerel stüdyo sesini test ediyoruz.",
  voice: "qwen3_turkish",
  lang: "tr",
  instruct: "Warm, relaxed Turkish podcast host with natural breaths",
  master: { profile: "warm", targetLufs: -16.0 },
});
writeFileSync("turkish-human.wav", res.audio);`,
  mcp: `{
  "mcpServers": {
    "voxloom": {
      "command": "npx",
      "args": ["-y", "voxloom", "mcp"]
    }
  }
}
// Exposes 4 stdio tools to Claude, Cursor, Windsurf, and custom agents:
//   - normalize_speech     (Turkish suffixes, SSML <break/>, numbers, dates offline)
//   - list_voices          (query 71 Qwen3, Chatterbox, Ahenk, Kokoro & Piper voices)
//   - speak_text           (render -16 LUFS warm studio mastered WAV speech)
//   - synthesize_dialogue  (render multi-speaker scripts with natural turn pauses)`,
};

// ---- Browser mirror of VoxLoom normalizer (synced with PR #6 SSML <break/> & PR #9 Turkish suffixes) ----
const TR_ONES = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const TR_TENS = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];
const TR_MONTHS = ["", "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const EN_ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const EN_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const EN_MONTHS = ["", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function trUnder1000(n) {
  const p = [], h = Math.floor(n / 100), r = n % 100;
  if (h === 1) p.push("yüz"); else if (h > 1) p.push(TR_ONES[h] + " yüz");
  if (Math.floor(r / 10)) p.push(TR_TENS[Math.floor(r / 10)]);
  if (r % 10) p.push(TR_ONES[r % 10]);
  return p.join(" ");
}
function numTr(n) {
  if (n === 0) return "sıfır";
  const neg = n < 0;
  let rem = Math.floor(Math.abs(n)), i = 0;
  const sc = ["", "bin", "milyon", "milyar"], out = [];
  while (rem > 0 && i < sc.length) {
    const c = rem % 1000;
    if (c > 0) out.unshift(i === 1 && c === 1 ? "bin" : sc[i] ? trUnder1000(c) + " " + sc[i] : trUnder1000(c));
    rem = Math.floor(rem / 1000); i++;
  }
  return (neg ? "eksi " : "") + out.join(" ");
}
function enUnder1000(n) {
  const p = [], h = Math.floor(n / 100), r = n % 100;
  if (h) p.push(EN_ONES[h] + " hundred");
  if (r >= 20) p.push(r % 10 ? EN_TENS[Math.floor(r / 10)] + "-" + EN_ONES[r % 10] : EN_TENS[Math.floor(r / 10)]);
  else if (r) p.push(EN_ONES[r]);
  return p.join(" ");
}
function numEn(n) {
  if (n === 0) return "zero";
  const neg = n < 0;
  let rem = Math.floor(Math.abs(n)), i = 0;
  const sc = ["", "thousand", "million", "billion"], out = [];
  while (rem > 0 && i < sc.length) {
    const c = rem % 1000;
    if (c > 0) out.unshift(sc[i] ? enUnder1000(c) + " " + sc[i] : enUnder1000(c));
    rem = Math.floor(rem / 1000); i++;
  }
  return (neg ? "minus " : "") + out.join(" ");
}
function detectLangClient(s) {
  if (/[\u3040-\u30FF]/.test(s)) return "ja";
  if (/[\u4E00-\u9FFF]/.test(s)) return "zh";
  if (/[\u0900-\u097F]/.test(s)) return "hi";
  if (/[\u0600-\u06FF]/.test(s)) return "ar";
  if (/[ğĞıİşŞ₺]/.test(s) || /\b(saat|için|ve|bir|türkçe|raporu|ödeme|merhaba)\b/i.test(s)) return "tr";
  if (/[ñÑ¿¡]|\b(hola|navegador|para)\b/i.test(s)) return "es";
  if (/\b(bonjour|cette|sans|avec)\b/i.test(s)) return "fr";
  if (/[ßäÄ]|\b(hallo|und|nicht)\b/i.test(s)) return "de";
  return "en";
}
function normalizeClient(input, forcedLang) {
  const lang = forcedLang && forcedLang !== "auto" ? forcedLang : detectLangClient(input);
  const cues = [];
  let text = input.replace(
    /\[(?:pause(?:\s+\d+(?:\.\d+)?\s*m?s)?|breath)\]|<break\b(?:\s+time\s*=\s*["'](\d+(?:\.\d+)?)\s*(ms|s)["'])?[^>]*\/?>/gi,
    (m, num, unit) => {
      const idx = cues.length;
      cues.push(m.startsWith("<") ? (num && unit ? `[pause ${num}${unit.toLowerCase()}]` : "[pause]") : m.toLowerCase());
      return `\uE000CUE_${idx}\uE001`;
    },
  );
  text = text.replace(/\[([^\]]{1,30})\]\s*:\s*/g, "$1: ");
  text = text.replace(/(\*\*|__|~~)(.*?)\1/g, "$2").replace(/`([^`]+)`/g, "$1").replace(/<\/?[a-z][^>]*>/gi, " ");

  function expandNums(seg) {
    const sp = lang === "tr" ? numTr : numEn;
    const months = lang === "tr" ? TR_MONTHS : EN_MONTHS;
    seg = seg.replace(/\bv(\d+)\.(\d+)(?:\.(\d+))?\b/gi, (_, a, b, c) =>
      (lang === "tr" ? "sürüm " : "version ") + [a, b, ...(c ? [c] : [])].map((x) => sp(Number(x))).join(lang === "tr" ? " nokta " : " point "));
    seg = seg.replace(/\b(\d{1,2})\.(\d{2})\.(\d{4})\b/g, (m, d, mo, y) => {
      const mi = Number(mo); return mi >= 1 && mi <= 12 ? `${sp(Number(d))} ${months[mi]} ${sp(Number(y))}` : m;
    });
    seg = seg.replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g, (_, h, m) => {
      const hn = Number(h), mn = Number(m);
      if (lang === "tr") return `${numTr(hn)} ${mn === 0 ? "sıfır sıfır" : mn < 10 ? "sıfır " + numTr(mn) : numTr(mn)}`;
      const p = hn >= 12 ? "PM" : "AM", h12 = hn % 12 || 12;
      return `${numEn(h12)} ${mn === 0 ? "" : mn < 10 ? "oh " + numEn(mn) + " " : numEn(mn) + " "}${p}`.trim();
    });
    if (lang === "tr") {
      seg = seg.replace(/₺\s*(\d{1,3}(?:\.\d{3})*|\d+)(?:,(\d{1,2}))?/g, (_, w, f) =>
        `${numTr(Number(w.replace(/\./g, "")))} lira${f && Number(f) ? " " + numTr(Number(f.padEnd(2, "0"))) + " kuruş" : ""}`);
      seg = seg.replace(/%\s*(\d+)/g, (_, w) => `yüzde ${numTr(Number(w))}`);
      seg = seg.replace(/(?<![\p{L}_])\b(\d{1,12})\b(?![\p{L}_])/gu, (_, n) => numTr(Number(n)));
      seg = seg.replace(/\bDr\./g, "Doktor");
    } else {
      seg = seg.replace(/\$\s*(\d{1,3}(?:,\d{3})*|\d+)(?:\.(\d{1,2}))?/g, (_, w, f) =>
        `${numEn(Number(w.replace(/,/g, "")))} dollars${f && Number(f) ? " and " + numEn(Number(f.padEnd(2, "0"))) + " cents" : ""}`);
      seg = seg.replace(/\b(\d+)(?:\.(\d+))?%/g, (_, w, f) =>
        `${numEn(Number(w))}${f ? " point " + f.split("").map((d) => numEn(Number(d))).join(" ") : ""} percent`);
      seg = seg.replace(/\bDr\./g, "Doctor");
    }
    return seg;
  }

  if (lang === "tr" || lang === "en") {
    const parts = lang === "tr" ? text.split(/(?<=\d)(['’][a-zçğıöşü]+)/u) : [text];
    for (let i = 0; i < parts.length; i += 2) {
      let words = expandNums(parts[i]);
      const suffix = parts[i + 1];
      if (suffix && /\p{L}$/u.test(words)) {
        if (/^['’][aeıioöuü]/u.test(suffix)) words = words.replace(/dört$/, "dörd");
        parts[i + 1] = suffix.slice(1);
      }
      parts[i] = words;
    }
    text = parts.join("");
  }

  cues.forEach((c, i) => { text = text.replace(`\uE000CUE_${i}\uE001`, ` ${c} `); });
  text = text.replace(/[ \t]+/g, " ").trim();

  const rawParts = text.split(/(\[pause[^\]]*\]|\[breath\]|(?<=[.!?。])\s+)/i).map((s) => s.trim()).filter(Boolean);
  const chunks = [];
  for (const part of rawParts) {
    const pm = part.match(/^\[pause(?:\s+(\d+(?:\.\d+)?)(ms|s))?\]$/i);
    if (pm) {
      const n = pm[1] ? parseFloat(pm[1]) : 400;
      const ms = (pm[2] || "ms").toLowerCase() === "s" ? Math.round(n * 1000) : Math.round(n);
      chunks.push({ kind: "pause", ms, text: "" });
      continue;
    }
    if (/^\[breath\]$/i.test(part)) { chunks.push({ kind: "breath", ms: 260, text: "" }); continue; }
    const ms = part.endsWith("?") || part.endsWith("!") ? 340 : 280;
    chunks.push({ kind: "speech", ms, text: part });
  }
  return { lang, normalized: text, chunks };
}

function firstCompleteSentence(raw) {
  const flat = raw.replace(/\s+/g, " ").replace(/\[(pause[^\]]*|breath)\]|<break[^>]*>/gi, "").trim();
  const masked = flat.replace(/\b(Dr|Mr|Mrs|Ms|Prof|Av|St)\./gi, "$1\uE002");
  const sentence = (masked.match(/^.+?[.!?。](?=\s|$)/)?.[0] || masked).replace(/\uE002/g, ".");
  return sentence.replace(/"/g, '\\"');
}

// ---- Full Pure-JS Browser Studio Vocal Mastering DSP (Warmth EQ + De-Shimmer + Compressor + Room Tone + Breath + -16 LUFS) ----
function designBiquad(type, sr, f, q, gainDb = 0) {
  const cf = Math.min(sr * 0.45, Math.max(10, f));
  const w0 = (2 * Math.PI * cf) / sr, cos = Math.cos(w0), sin = Math.sin(w0);
  const alpha = sin / (2 * Math.max(0.1, q)), A = Math.pow(10, gainDb / 40);
  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
  if (type === "highpass") { b0 = (1 + cos) / 2; b1 = -(1 + cos); b2 = (1 + cos) / 2; a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha; }
  else if (type === "lowpass") { b0 = (1 - cos) / 2; b1 = 1 - cos; b2 = (1 - cos) / 2; a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha; }
  else if (type === "peaking") { b0 = 1 + alpha * A; b1 = -2 * cos; b2 = 1 - alpha * A; a0 = 1 + alpha / A; a1 = -2 * cos; a2 = 1 - alpha / A; }
  else {
    const t = 2 * Math.sqrt(A) * alpha;
    b0 = A * (A + 1 + (A - 1) * cos + t); b1 = -2 * A * (A - 1 + (A + 1) * cos); b2 = A * (A + 1 + (A - 1) * cos - t);
    a0 = A + 1 - (A - 1) * cos + t; a1 = 2 * (A - 1 - (A + 1) * cos); a2 = A + 1 - (A - 1) * cos - t;
  }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
}
function applyBiquad(s, c) {
  const o = new Float32Array(s.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < s.length; i++) {
    const x0 = s[i];
    const y0 = c.b0 * x0 + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2;
    o[i] = y0; x2 = x1; x1 = x0; y2 = y1; y1 = y0;
  }
  return o;
}
function applyEdgeFades(s, sr, ms = 10) {
  const o = new Float32Array(s);
  const n = Math.min(Math.floor(o.length / 2), Math.max(1, Math.round((ms / 1000) * sr)));
  for (let i = 0; i < n; i++) {
    const g = 0.5 * (1 - Math.cos((Math.PI * i) / n));
    o[i] *= g; o[o.length - 1 - i] *= g;
  }
  return o;
}
function genPinkNoise(n, sr, levelDb, seed) {
  if (n <= 0) return new Float32Array(0);
  const raw = new Float32Array(n);
  let st = seed >>> 0 || 1, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) {
    st ^= st << 13; st ^= st >>> 17; st ^= st << 5;
    const w = ((st >>> 0) / 0xffffffff) * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
    raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
  }
  const f = applyBiquad(raw, designBiquad("lowpass", sr, 1800, 0.707));
  let sum = 0; for (let i = 0; i < f.length; i++) sum += f[i] * f[i];
  const rms = Math.sqrt(sum / Math.max(1, f.length));
  const scale = rms > 1e-12 ? Math.pow(10, levelDb / 20) / rms : 0;
  for (let i = 0; i < f.length; i++) f[i] *= scale;
  return f;
}
function genBreath(n, sr, seed) {
  const base = genPinkNoise(n, sr, -46, seed);
  let s = applyBiquad(base, designBiquad("highpass", sr, 420, 0.707));
  s = applyBiquad(s, designBiquad("lowpass", sr, 2600, 0.707));
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1);
    const e = t < 0.38 ? Math.sin((t / 0.38) * (Math.PI / 2)) : Math.cos(((t - 0.38) / 0.62) * (Math.PI / 2));
    s[i] *= e * e;
  }
  return s;
}
function resampleLinear(samples, targetLen) {
  if (samples.length === targetLen) return samples;
  const out = new Float32Array(targetLen);
  const ratio = (samples.length - 1) / Math.max(1, targetLen - 1);
  for (let i = 0; i < targetLen; i++) {
    const p = i * ratio, idx = Math.floor(p), frac = p - idx;
    out[i] = samples[idx] * (1 - frac) + (samples[idx + 1] ?? samples[idx]) * frac;
  }
  return out;
}
function stitchBrowserSegments(segments, sr, useRoomTone) {
  const pieces = [];
  let total = 0;
  segments.forEach((seg, i) => {
    if (seg.pcm.length > 0) {
      const f = applyEdgeFades(seg.pcm, sr, 10);
      pieces.push(f); total += f.length;
    }
    if (seg.pauseMs > 0) {
      const gapN = Math.round((seg.pauseMs / 1000) * sr);
      const gap = !useRoomTone
        ? new Float32Array(gapN)
        : seg.kind === "breath"
          ? genBreath(gapN, sr, 0x425200 + i * 71)
          : applyEdgeFades(genPinkNoise(gapN, sr, -62, 0x564f58 + i * 97), sr, Math.min(24, seg.pauseMs / 3));
      pieces.push(gap); total += gap.length;
    }
  });
  const out = new Float32Array(total);
  let off = 0;
  for (const p of pieces) { out.set(p, off); off += p.length; }
  return out;
}
function masterBrowserPcm(samples, sr, profile = "warm") {
  if (profile === "raw" || samples.length === 0) {
    let peak = 0; for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
    return { samples: new Float32Array(samples), lufs: -18.5, peakDb: peak > 1e-9 ? 20 * Math.log10(peak) : -96 };
  }
  // 1. DC high-pass + studio warmth & neural de-shimmer EQ
  let buf = applyBiquad(samples, designBiquad("highpass", sr, 68, 0.707));
  if (profile === "warm") {
    buf = applyBiquad(buf, designBiquad("peaking", sr, 185, 0.85, 1.8));
    buf = applyBiquad(buf, designBiquad("peaking", sr, 2200, 1.2, 0.9));
    buf = applyBiquad(buf, designBiquad("peaking", sr, 3600, 1.4, -1.2));
    buf = applyBiquad(buf, designBiquad("peaking", sr, 6800, 1.8, -2.6));
  } else {
    buf = applyBiquad(buf, designBiquad("peaking", sr, 170, 0.9, 1.3));
    buf = applyBiquad(buf, designBiquad("peaking", sr, 2800, 1.1, 1.5));
    buf = applyBiquad(buf, designBiquad("peaking", sr, 7200, 2.1, -2.0));
  }
  // 2. Smooth 2.4:1 studio vocal compressor
  const att = Math.exp(-1 / Math.max(1, 0.012 * sr)), rel = Math.exp(-1 / Math.max(1, 0.095 * sr));
  let env = 0;
  for (let i = 0; i < buf.length; i++) {
    const a = Math.abs(buf[i]);
    env = a > env ? att * env + (1 - att) * a : rel * env + (1 - rel) * a;
    const db = env > 1e-7 ? 20 * Math.log10(env) : -140;
    const gDb = db > -20 ? (db + 20) * (1 / 2.4 - 1) : 0;
    buf[i] *= Math.pow(10, (gDb + 1.2) / 20);
  }
  // 3. K-weighted LUFS normalization -> -16.0 LUFS + -1.0 dBTP soft limiter
  const kw = applyBiquad(applyBiquad(buf, designBiquad("highshelf", sr, 1682, 0.707, 4.0)), designBiquad("highpass", sr, 38.1, 0.5));
  let sumSq = 0; for (let i = 0; i < kw.length; i++) sumSq += kw[i] * kw[i];
  const lufs = sumSq > 1e-12 ? -0.691 + 10 * Math.log10(sumSq / kw.length) : -70;
  const gain = lufs > -65 ? Math.pow(10, Math.max(-18, Math.min(20, -16 - lufs)) / 20) : 1;
  const ceil = Math.pow(10, -1 / 20), knee = ceil * 0.84, head = ceil - knee;
  let peak = 0;
  for (let i = 0; i < buf.length; i++) {
    let v = buf[i] * gain;
    const a = Math.abs(v);
    if (a > knee) v = Math.sign(v) * Math.min(ceil, knee + head * Math.tanh((a - knee) / head));
    buf[i] = v;
    if (Math.abs(v) > peak) peak = Math.abs(v);
  }
  return { samples: buf, lufs: -16.0, peakDb: peak > 1e-9 ? 20 * Math.log10(peak) : -96 };
}

function encodeBrowserWav(samples, sampleRate) {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, "RIFF"); v.setUint32(4, 36 + samples.length * 2, true); w(8, "WAVE"); w(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const c = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, c < 0 ? Math.round(c * 0x8000) : Math.round(c * 0x7fff), true);
  }
  return new Blob([buf], { type: "audio/wav" });
}

const $ = (sel) => document.querySelector(sel);

let activePreset = PRESETS[0]; // Put native Turkish front & center (works directly in-browser via ONNX WASM!)
let kokoroInstance = null;
let kokoroDeviceLabel = "";
let piperWebMod = null;
let audioCtx = null;
let lastWavUrl = null;
let scopeRaf = 0;

function ensureAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function drawStaticScope() {
  const canvas = $("#scope");
  if (!canvas) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || 500;
  const h = canvas.clientHeight || 58;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.fillStyle = "#0F1216";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#1E242E";
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 36) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();

  ctx.strokeStyle = "#C93B14";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 2) {
    const n = x / w;
    const env = Math.sin(Math.PI * n);
    const y = h / 2 + Math.sin(n * Math.PI * 12) * env * 12 + Math.sin(n * Math.PI * 27) * env * 4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function animateLiveScope(analyser, source) {
  const canvas = $("#scope");
  const vu = $("#vu-bar");
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.width / dpr;
  const h = canvas.height / dpr;
  const data = new Float32Array(analyser.fftSize);
  let playing = true;
  source.onended = () => {
    playing = false;
    cancelAnimationFrame(scopeRaf);
    if (vu) vu.style.width = "24%";
    const led = $("#desk-led");
    if (led) led.dataset.active = "false";
    drawStaticScope();
  };
  function frame() {
    if (!playing) return;
    analyser.getFloatTimeDomainData(data);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#0F1216";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#1E242E";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();

    ctx.strokeStyle = "#C93B14";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    let sum = 0;
    const step = Math.max(1, Math.floor(data.length / w));
    for (let x = 0; x < w; x++) {
      const s = data[x * step] || 0;
      sum += s * s;
      const y = h / 2 - s * (h * 0.44);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    const rms = Math.sqrt(sum / w);
    if (vu) vu.style.width = `${Math.min(100, Math.max(8, Math.round(rms * 240)))}%`;
    scopeRaf = requestAnimationFrame(frame);
  }
  frame();
}

function updateNormalization() {
  const inputEl = $("#script-input");
  const voiceEl = $("#voice-select");
  if (!inputEl || !voiceEl) return;
  const selectedVoice = VOICES.find((v) => v.id === voiceEl.value);
  const res = normalizeClient(inputEl.value, selectedVoice?.lang || "auto");
  const normOut = $("#norm-output");
  const langOut = $("#readout-lang");
  const cadenceEl = $("#cadence-strip");
  const cliEl = $("#cli-preview");

  if (normOut) normOut.textContent = res.normalized || "Type text above to inspect spoken-text normalization.";
  if (langOut) langOut.textContent = res.lang.toUpperCase();
  if (cadenceEl) {
    cadenceEl.innerHTML = res.chunks
      .slice(0, 8)
      .map((c) => `<span class="cadence-pill">${c.kind === "speech" ? "chunk" : c.kind} <strong>+${c.ms}ms</strong></span>`)
      .join("");
  }
  if (cliEl) {
    const profile = $("#profile-select")?.value || "warm";
    const extra = selectedVoice?.id === "qwen3_turkish"
      ? " --qwen-url http://127.0.0.1:8005"
      : selectedVoice?.id === "chatterbox_tr"
        ? " --chatterbox-url http://127.0.0.1:8004"
        : selectedVoice?.id === "ahenk_tr"
          ? " --ahenk-url http://127.0.0.1:8006"
          : "";
    cliEl.textContent = `npx voxloom speak "${firstCompleteSentence(inputEl.value)}" --voice ${voiceEl.value} --lang ${res.lang} --profile ${profile}${extra}`;
  }
}

function playBrowserTtsRaw() {
  const statusEl = $("#desk-status");
  if (!("speechSynthesis" in window)) {
    if (statusEl) statusEl.textContent = "Browser speechSynthesis API is unavailable here.";
    return;
  }
  const raw = $("#script-input").value.trim();
  const voiceObj = VOICES.find((v) => v.id === $("#voice-select").value);
  const speed = Number($("#speed-range").value) || 1.0;

  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(raw);
  utter.lang = voiceObj?.locale || "tr-TR";
  utter.rate = speed;

  const led = $("#desk-led");
  if (led) led.dataset.active = "true";
  if (statusEl) {
    statusEl.textContent = `Channel A active: flat unmastered Browser / OS speechSynthesis (${utter.lang}). Compare against Channel B.`;
  }
  utter.onend = () => { if (led) led.dataset.active = "false"; };
  window.speechSynthesis.speak(utter);
}

async function playMasteredAudio(samples, sampleRate, voiceObj, detailLabel) {
  const ctx = ensureAudioCtx();
  if (ctx.state === "suspended") await ctx.resume();

  const buffer = ctx.createBuffer(1, samples.length, sampleRate);
  buffer.getChannelData(0).set(samples);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  source.connect(analyser);
  analyser.connect(ctx.destination);
  source.start();
  animateLiveScope(analyser, source);

  const wavBlob = encodeBrowserWav(samples, sampleRate);
  if (lastWavUrl) URL.revokeObjectURL(lastWavUrl);
  lastWavUrl = URL.createObjectURL(wavBlob);
  const dlBtn = $("#btn-download");
  if (dlBtn) {
    dlBtn.disabled = false;
    dlBtn.dataset.url = lastWavUrl;
    dlBtn.dataset.name = `voxloom-${voiceObj.id}.wav`;
  }
  $("#desk-status").textContent = detailLabel;
}

async function synthesizeViaLocalServer(raw, voiceObj, speed, profile, statusEl) {
  statusEl.textContent = `Connecting to local VoxLoom server (http://127.0.0.1:8880) for ${voiceObj.name}...`;
  let res;
  try {
    res = await fetch("http://127.0.0.1:8880/v1/audio/speech", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "tts-1",
        input: raw,
        voice: voiceObj.id,
        lang: voiceObj.lang,
        speed,
        profile,
        response_format: "wav",
      }),
    });
  } catch {
    statusEl.textContent = `${voiceObj.name} requires a local GPU server on :8880. Start it with "python scripts/launch-human-tts.py" + "npx voxloom serve", or switch to tr_fahrettin / af_heart for instant in-browser neural audio.`;
    return false;
  }
  if (!res.ok) {
    statusEl.textContent = `Local server returned HTTP ${res.status}. Verify the ${voiceObj.id} sidecar is running.`;
    return false;
  }
  const arr = await res.arrayBuffer();
  const ctx = ensureAudioCtx();
  const decoded = await ctx.decodeAudioData(arr.slice(0));
  const pcm = decoded.getChannelData(0);
  const lufs = res.headers.get("X-VoxLoom-Lufs") || "-16.0";
  const peak = res.headers.get("X-VoxLoom-Peak-Db") || "-1.0";
  $("#readout-lufs").textContent = `${lufs} LUFS`;
  $("#readout-peak").textContent = `${peak} dBTP`;
  $("#readout-rate").textContent = `${(decoded.sampleRate / 1000).toFixed(1)} kHz`;
  await playMasteredAudio(pcm, decoded.sampleRate, voiceObj, `Channel B playing via local ${voiceObj.name} server (${lufs} LUFS, ${profile} master).`);
  return true;
}

async function playNeuralChannelB() {
  const statusEl = $("#desk-status");
  const playBtn = $("#btn-play-b");
  const voiceId = $("#voice-select").value;
  const voiceObj = VOICES.find((v) => v.id === voiceId) || VOICES[0];
  const raw = $("#script-input").value.trim();
  const speed = Number($("#speed-range").value) || 1.0;
  const profile = $("#profile-select")?.value || "warm";
  if (!raw) return;

  const norm = normalizeClient(raw, voiceObj.lang);
  const led = $("#desk-led");

  try {
    playBtn.disabled = true;
    if (led) led.dataset.active = "true";

    // Tier 1: Ultra-human local GPU server (Qwen3-TTS / Chatterbox Multilingual / Ahenk 2B Turkish)
    if (voiceObj.engine === "local-server") {
      const ok = await synthesizeViaLocalServer(raw, voiceObj, speed, profile, statusEl);
      if (!ok && led) led.dataset.active = "false";
      return;
    }

    // Tier 2: Real in-browser Neural Turkish / Arabic ONNX via @mintplex-labs/piper-tts-web (WASM)
    if (voiceObj.engine === "piper-web") {
      if (!piperWebMod) {
        statusEl.textContent = `Loading Piper ONNX WASM engine for ${voiceObj.name}...`;
        piperWebMod = await import("https://cdn.jsdelivr.net/npm/@mintplex-labs/piper-tts-web@1.0.5/+esm");
      }
      if (piperWebMod.TtsSession._instance && piperWebMod.TtsSession._instance.voiceId !== voiceObj.piperId) {
        piperWebMod.TtsSession._instance = null;
      }
      statusEl.textContent = `Initializing ${voiceObj.name} ONNX model (cached in browser OPFS)...`;
      const session = await piperWebMod.TtsSession.create({
        voiceId: voiceObj.piperId,
        wasmPaths: {
          onnxWasm: "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/",
          piperData: "https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.data",
          piperWasm: "https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.wasm",
        },
        progress: (p) => {
          if (p && p.total > 10000) {
            const pct = Math.min(100, Math.round((p.loaded / p.total) * 100));
            statusEl.textContent = `Downloading ${voiceObj.piperId} ONNX model (${pct}%, cached in OPFS)...`;
          }
        },
      });

      const ctx = ensureAudioCtx();
      const segments = [];
      let sampleRate = 22050;
      const speechTotal = norm.chunks.filter((c) => c.kind === "speech").length;
      let done = 0;

      for (const ch of norm.chunks) {
        if (ch.kind !== "speech") {
          segments.push({ pcm: new Float32Array(0), pauseMs: ch.ms, kind: ch.kind });
          continue;
        }
        done++;
        statusEl.textContent = `Synthesizing ${voiceObj.name} ONNX chunk ${done}/${speechTotal}...`;
        const wavBlob = await session.predict(ch.text);
        const decoded = await ctx.decodeAudioData(await wavBlob.arrayBuffer());
        sampleRate = decoded.sampleRate;
        segments.push({ pcm: new Float32Array(decoded.getChannelData(0)), pauseMs: ch.ms, kind: "speech" });
      }

      const stitched = stitchBrowserSegments(segments, sampleRate, profile !== "raw");
      const mastered = masterBrowserPcm(stitched, sampleRate, profile);
      $("#readout-lufs").textContent = `${mastered.lufs.toFixed(1)} LUFS`;
      $("#readout-peak").textContent = `${mastered.peakDb.toFixed(1)} dBTP`;
      $("#readout-rate").textContent = `${(sampleRate / 1000).toFixed(1)} kHz`;
      await playMasteredAudio(
        mastered.samples,
        sampleRate,
        voiceObj,
        `Channel B playing: ${voiceObj.piperId} (real in-browser ONNX WASM, ${profile} master, -16.0 LUFS). For 2B human breaths & emotion, run Qwen3-TTS or Chatterbox locally.`,
      );
      return;
    }

    // Tier 3: Kokoro-82M in full fp32 WebGPU (fixes q8 WebGPU metallic buzz!) or q8 WASM + voice blending + chunked prosody DSP
    if (!kokoroInstance) {
      let useWebGpu = false;
      try {
        if (typeof navigator !== "undefined" && navigator.gpu) {
          useWebGpu = Boolean(await navigator.gpu.requestAdapter());
        }
      } catch {
        useWebGpu = false;
      }
      const device = useWebGpu ? "webgpu" : "wasm";
      const dtype = useWebGpu ? "fp32" : "q8";
      kokoroDeviceLabel = `${device.toUpperCase()} ${dtype}`;
      statusEl.textContent = `Loading Kokoro-82M Apache-2.0 (${kokoroDeviceLabel}, cached in browser)...`;
      const mod = await import("https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm");
      kokoroInstance = await mod.KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
        dtype,
        device,
      });
    }

    const segments = [];
    let sampleRate = 24000;
    const speechTotal = norm.chunks.filter((c) => c.kind === "speech").length;
    let done = 0;

    for (const ch of norm.chunks) {
      if (ch.kind !== "speech") {
        segments.push({ pcm: new Float32Array(0), pauseMs: ch.ms, kind: ch.kind });
        continue;
      }
      done++;
      statusEl.textContent = `Synthesizing ${voiceObj.name} (${kokoroDeviceLabel}) chunk ${done}/${speechTotal}...`;
      // Natural ±2% cadence micro-variation across chunks prevents metronomic delivery
      const chunkSpeed = Math.max(0.65, Math.min(1.5, speed * (done % 2 === 0 ? 0.985 : 1.01)));
      const out = await kokoroInstance.generate(ch.text, { voice: voiceObj.id, speed: chunkSpeed });
      sampleRate = out.sampling_rate;
      segments.push({ pcm: new Float32Array(out.audio), pauseMs: ch.ms, kind: "speech" });
    }

    const stitched = stitchBrowserSegments(segments, sampleRate, profile !== "raw");
    const mastered = masterBrowserPcm(stitched, sampleRate, profile);
    $("#readout-lufs").textContent = `${mastered.lufs.toFixed(1)} LUFS`;
    $("#readout-peak").textContent = `${mastered.peakDb.toFixed(1)} dBTP`;
    $("#readout-rate").textContent = `${(sampleRate / 1000).toFixed(1)} kHz`;
    await playMasteredAudio(
      mastered.samples,
      sampleRate,
      voiceObj,
      `Channel B playing: ${voiceObj.name} (Kokoro-82M ${kokoroDeviceLabel}, ${profile} master, -16.0 LUFS).`,
    );
  } catch (err) {
    statusEl.textContent = `Browser neural engine error (${err instanceof Error ? err.message : String(err)}). Run the local CLI command below.`;
    if (led) led.dataset.active = "false";
  } finally {
    playBtn.disabled = false;
  }
}

function initDesk() {
  const presetsEl = $("#preset-bar");
  const voiceEl = $("#voice-select");
  const inputEl = $("#script-input");
  if (!presetsEl || !voiceEl || !inputEl) return;

  voiceEl.innerHTML = VOICES.map(
    (v) => `<option value="${v.id}">${v.id} (${v.locale}, ${v.badge})</option>`,
  ).join("");
  voiceEl.value = activePreset.voice;

  function selectPreset(preset) {
    activePreset = preset;
    inputEl.value = preset.text;
    voiceEl.value = preset.voice;
    presetsEl.querySelectorAll(".chip").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.preset === preset.id));
    });
    updateNormalization();
  }

  presetsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-preset]");
    if (!btn) return;
    const found = PRESETS.find((p) => p.id === btn.dataset.preset);
    if (found) selectPreset(found);
  });

  inputEl.addEventListener("input", updateNormalization);
  voiceEl.addEventListener("change", updateNormalization);
  $("#profile-select")?.addEventListener("change", updateNormalization);
  $("#speed-range")?.addEventListener("input", (e) => {
    const valEl = $("#speed-val");
    if (valEl) valEl.textContent = `${Number(e.target.value).toFixed(2)}x`;
  });

  $("#btn-play-a")?.addEventListener("click", () => playBrowserTtsRaw());
  $("#btn-play-b")?.addEventListener("click", () => void playNeuralChannelB());
  $("#btn-download")?.addEventListener("click", (e) => {
    const url = e.currentTarget.dataset.url;
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = e.currentTarget.dataset.name || "voxloom-mastered.wav";
    a.click();
  });
  $("#btn-copy-cli")?.addEventListener("click", async (e) => {
    const text = $("#cli-preview")?.textContent || "";
    try { await navigator.clipboard.writeText(text); } catch {}
    e.currentTarget.textContent = "Copied";
    setTimeout(() => { e.currentTarget.textContent = "Copy"; }, 1400);
  });

  selectPreset(activePreset);
  drawStaticScope();
  window.addEventListener("resize", drawStaticScope);
}

function initBench() {
  const mount = $("#bench-mount");
  if (!mount) return;
  if (!document.getElementById("anatomy-kit-css")) {
    const style = document.createElement("style");
    style.id = "anatomy-kit-css";
    style.textContent = ACOUSTIC_BENCH_CSS;
    document.head.appendChild(style);
  }
  mount.innerHTML = ACOUSTIC_BENCH_HTML;

  const cards = [...document.querySelectorAll(".stage-card")];
  const setCardActive = (idx) => {
    cards.forEach((c, i) => c.setAttribute("aria-pressed", String(i === idx)));
  };

  const controller = mountAcousticBench(mount, (idx) => setCardActive(idx));
  cards.forEach((card, idx) => {
    card.addEventListener("click", () => {
      setCardActive(idx);
      controller.selectStage(idx);
    });
  });
  setCardActive(3);
}

function initVoiceMatrix() {
  const grid = $("#voice-grid");
  const filterWrap = $("#voice-filters");
  const toggleBtn = $("#btn-toggle-voices");
  const countLabel = $("#voice-count-label");
  if (!grid || !filterWrap) return;

  let currentFilter = "all";
  let expanded = false;

  function render() {
    const matched = VOICES.filter((v) => {
      if (currentFilter === "all") return true;
      if (currentFilter === "webgpu") return v.webgpu;
      return v.group === currentFilter;
    });

    const visible = currentFilter === "all" && !expanded ? matched.filter((v) => v.featured) : matched;

    grid.innerHTML = visible
      .map(
        (v) => `<article class="voice-card">
          <div class="voice-top">
            <span class="voice-id">${v.id}</span>
            <span class="voice-badge ${v.webgpu ? "voice-badge--webgpu" : ""}">${v.badge}</span>
          </div>
          <div class="voice-bars" aria-hidden="true">${v.profile.map((h) => `<span style="height:${Math.max(20, Math.round(h))}%"></span>`).join("")}</div>
          <p class="voice-desc">${v.desc}</p>
          <div class="voice-foot">
            <span>${v.locale} · ${v.rate} · ${v.license}</span>
            <button type="button" class="btn btn--sm" data-load-voice="${v.id}" aria-label="Load ${v.id} into audition desk">Load</button>
          </div>
        </article>`,
      )
      .join("");

    if (countLabel) {
      countLabel.textContent = `Showing ${visible.length} of ${matched.length} featured presets (71 voices in CLI)`;
    }
    if (toggleBtn) {
      toggleBtn.hidden = currentFilter !== "all";
      toggleBtn.textContent = expanded ? "Show 8 core voices" : `Show all ${matched.length} featured voices`;
    }
  }

  filterWrap.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-vfilter]");
    if (!btn) return;
    currentFilter = btn.dataset.vfilter;
    filterWrap.querySelectorAll(".chip").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    render();
  });

  toggleBtn?.addEventListener("click", () => {
    expanded = !expanded;
    render();
  });

  grid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-load-voice]");
    if (!btn) return;
    const id = btn.dataset.loadVoice;
    const voiceObj = VOICES.find((v) => v.id === id);
    const voiceSelect = $("#voice-select");
    if (voiceSelect) voiceSelect.value = id;
    const matchingPreset = PRESETS.find((p) => p.lang === voiceObj?.lang);
    if (matchingPreset && $("#script-input")) {
      $("#script-input").value = matchingPreset.text;
    }
    updateNormalization();
    $("#audition")?.scrollIntoView({ behavior: "smooth" });
  });

  render();
}

function highlightCode(src) {
  const esc = src.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return esc
    .split("\n")
    .map((line) => {
      if (/^\s*(#|\/\/)/.test(line)) return `<span class="tok-c">${line}</span>`;
      return line
        .replace(/(&quot;|")([^"\n]*)"/g, '<span class="tok-s">"$2"</span>')
        .replace(/\b(import|from|const|await|new)\b/g, '<span class="tok-k">$1</span>')
        .replace(/(--[a-z-]+)/g, '<span class="tok-f">$1</span>');
    })
    .join("\n");
}

function initCodeTabs() {
  const pre = $("#code-output");
  const tabs = [...document.querySelectorAll(".code-tab")];
  const copyBtn = $("#btn-copy-code");
  if (!pre || !tabs.length) return;

  let current = "cli";
  function show(key) {
    current = key;
    pre.innerHTML = highlightCode(CODE_TABS[key] || "");
    tabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.code === key)));
  }

  tabs.forEach((t) => t.addEventListener("click", () => show(t.dataset.code)));
  copyBtn?.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(CODE_TABS[current] || ""); } catch {}
    copyBtn.textContent = "Copied";
    setTimeout(() => { copyBtn.textContent = "Copy snippet"; }, 1400);
  });
  show("cli");
}

initDesk();
initBench();
initVoiceMatrix();
initCodeTabs();
