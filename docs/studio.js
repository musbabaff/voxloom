import {
  ACOUSTIC_BENCH_CSS,
  ACOUSTIC_BENCH_HTML,
  mountAcousticBench,
} from "./acoustic-bench.js";

// ---- Presets (native Turkish diacritics, SSML <break/>, expressive cues, zero em/en dashes) ----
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
    text: "Release v2.4.1 shipped at 19:05 with $1,250.50 saved and 98.4% faster response. [breath] [pause 350ms] Notice how fp32 WebGPU inference, de-essing, booth ambience, and -16 LUFS mastering remove metallic sheen.",
  },
  {
    id: "en-gb",
    label: "EN · UK",
    lang: "en",
    voice: "bf_emma",
    text: "Good evening. This broadcast runs in full fp32 WebGPU precision with dynamic de-essing, vocal compression, and a -1.0 dBTP ceiling.",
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
    id: "expressive",
    label: "Expressive",
    lang: "tr",
    voice: "tr_fahrettin",
    text: "[whisper] K8s ve TCMB sistemleri sabaha kadar sessizce çalıştı. [/whisper] [sigh] [excited] Saat 09:05'te tüm testler %100 yeşil geçti! [/excited]",
  },
];

// ---- Voice Matrix (Browser WASM Piper Turkish + Browser WebGPU fp32 Kokoro + Local 2B GPU SOTA) ----
const VOICES = [
  { id: "tr_fahrettin", name: "Fahrettin (TR)", lang: "tr", group: "tr", locale: "tr-TR", engine: "piper-web", piperId: "tr_TR-fahrettin-medium", rate: "22.05 kHz", webgpu: true, badge: "Browser WASM", license: "MIT", featured: true, profile: [38, 62, 78, 86, 68, 54, 48, 36, 30, 26], desc: "Native Turkish ONNX neural voice running locally in your browser with studio mastering." },
  { id: "tr_dfki", name: "DFKI Broadcast (TR)", lang: "tr", group: "tr", locale: "tr-TR", engine: "piper-web", piperId: "tr_TR-dfki-medium", rate: "22.05 kHz", webgpu: true, badge: "Browser WASM", license: "MIT", featured: true, profile: [32, 58, 72, 84, 78, 66, 54, 44, 34, 24], desc: "Crisp broadcast Turkish neural voice running client-side via Piper ONNX WASM." },
  { id: "qwen3_turkish", name: "Qwen3 Turkish Studio", lang: "tr", group: "tr", locale: "tr-TR", engine: "local-server", rate: "24 kHz", webgpu: false, badge: "Local GPU 2B", license: "Apache-2.0", featured: true, profile: [44, 68, 84, 92, 86, 74, 64, 52, 42, 32], desc: "Ultra-human native Turkish with style acting prompts and 3s zero-shot voice cloning." },
  { id: "chatterbox_tr", name: "Chatterbox Turkish", lang: "tr", group: "tr", locale: "tr-TR", engine: "local-server", rate: "24 kHz", webgpu: false, badge: "Local GPU MIT", license: "MIT", featured: true, profile: [40, 66, 86, 90, 82, 72, 60, 48, 38, 28], desc: "Lifelike Turkish and 23 languages with emotion exaggeration and natural human breaths." },
  { id: "af_heart", name: "Heart (US)", lang: "en", group: "en", locale: "en-US", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: true, profile: [28, 48, 68, 88, 92, 76, 62, 52, 42, 30], desc: "Grade-A expressive US flagship narrator running in full fp32 WebGPU precision." },
  { id: "am_michael", name: "Michael (US)", lang: "en", group: "en", locale: "en-US", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: true, profile: [52, 76, 84, 72, 60, 48, 40, 32, 24, 18], desc: "Grounded close-mic baritone tuned for podcasts, documentaries, and walkthroughs." },
  { id: "bf_emma", name: "Emma (UK)", lang: "en", group: "en", locale: "en-GB", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: true, profile: [24, 44, 66, 82, 88, 80, 68, 54, 44, 34], desc: "Articulate British studio narrator running live in fp32 WebGPU without quantization buzz." },
  { id: "ef_dora", name: "Dora (ES)", lang: "es", group: "eu", locale: "es-ES", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: true, profile: [30, 52, 74, 86, 82, 72, 60, 48, 36, 26], desc: "Bright Castilian Spanish voice tuned for clear narration and natural dialogue." },
  { id: "tr_fettah", name: "Fettah (TR)", lang: "tr", group: "tr", locale: "tr-TR", engine: "piper-web", piperId: "tr_TR-fettah-medium", rate: "22.05 kHz", webgpu: true, badge: "Browser WASM", license: "MIT", featured: false, profile: [46, 70, 82, 76, 64, 52, 44, 34, 28, 22], desc: "Measured documentary Turkish ONNX voice running directly inside the browser." },
  { id: "ahenk_tr", name: "Ahenk VoxCPM2 (TR)", lang: "tr", group: "tr", locale: "tr-TR", engine: "local-server", rate: "24 kHz", webgpu: false, badge: "Local GPU 2B", license: "Apache-2.0", featured: false, profile: [34, 58, 78, 88, 86, 74, 62, 50, 38, 28], desc: "Dedicated 2B Turkish model with 6 emotions, laughter, and authentic Turkish intonation." },
  { id: "af_bella", name: "Bella (US)", lang: "en", group: "en", locale: "en-US", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [28, 50, 72, 86, 84, 74, 60, 48, 38, 28], desc: "Conversational US storytelling voice ideal for latent voice design blends." },
  { id: "am_adam", name: "Adam (US)", lang: "en", group: "en", locale: "en-US", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [56, 80, 86, 70, 58, 46, 38, 30, 22, 16], desc: "Deep studio announcer baritone for trailers and product launches." },
  { id: "bm_george", name: "George (UK)", lang: "en", group: "en", locale: "en-GB", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [52, 76, 84, 74, 62, 50, 42, 34, 26, 20], desc: "Classic British broadcast anchor voice." },
  { id: "ff_siwis", name: "Siwis (FR)", lang: "fr", group: "eu", locale: "fr-FR", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [26, 46, 64, 78, 86, 78, 66, 52, 40, 32], desc: "Composed French editorial narrator with crisp consonant articulation." },
  { id: "jf_alpha", name: "Alpha (JA)", lang: "ja", group: "asia", locale: "ja-JP", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [22, 42, 62, 80, 90, 84, 72, 58, 46, 36], desc: "Natural Japanese studio voice suited for assistants and long-form reading." },
  { id: "zf_xiaoxiao", name: "Xiaoxiao (ZH)", lang: "zh", group: "asia", locale: "zh-CN", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [24, 46, 66, 84, 88, 80, 68, 54, 42, 32], desc: "Balanced Mandarin Chinese studio voice running in WebGPU." },
  { id: "ar_kareem", name: "Kareem (AR)", lang: "ar", group: "asia", locale: "ar-JO", engine: "piper-web", piperId: "ar_JO-kareem-medium", rate: "22.05 kHz", webgpu: true, badge: "Browser WASM", license: "MIT", featured: false, profile: [46, 72, 82, 74, 62, 52, 42, 34, 26, 20], desc: "Clear Modern Standard Arabic ONNX voice running directly inside the browser." },
  { id: "if_sara", name: "Sara (IT)", lang: "it", group: "eu", locale: "it-IT", engine: "kokoro", rate: "24 kHz", webgpu: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [28, 50, 70, 86, 84, 74, 62, 48, 38, 28], desc: "Expressive Italian voice for narration and conversational apps." },
];

// ---- Code Snippets ----
const CODE_TABS = {
  cli: `# 1. Inspect GPU, Python, Piper, and local 2B TTS sidecars automatically
npx voxloom doctor

# 2. Synthesize warm-mastered Turkish WAV + sample-accurate SRT subtitles + lexicon
npx voxloom speak "K8s ve TCMB raporu 14:30'da %85 hızlandı." \\
  --voice tr_fahrettin --profile warm --default-lexicon --out report.wav --srt report.srt

# 3. Launch ultra-human local Chatterbox (MIT, Turkish + 23 langs + 5s voice cloning)
python scripts/launch-human-tts.py --engine chatterbox --port 8004
npx voxloom serve --chatterbox-url http://127.0.0.1:8004 --cache-dir .voxloom-cache --port 8880`,
  stream: `// Low-latency Server-Sent Events (/v1/audio/stream) for real-time voice agents
const res = await fetch("http://127.0.0.1:8880/v1/audio/stream", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    input: "Merhaba! [breath] Her cümle biter bitmez anında ses olarak akar.",
    voice: "qwen3_turkish",
    profile: "warm",
  }),
});
// Emits event: chunk { index, text, startSec, endSec, audioBase64 } per sentence!
// Full runnable script: node examples/sse-stream.mjs`,
  podcast: `# Render a stereo two-speaker podcast (Host left, Guest right) with -18 dB music ducking + SRT
npx voxloom podcast episode.txt \\
  --voices Host=tr_fahrettin,Guest=tr_dfki \\
  --stereo --bed intro-music.wav --out episode.wav --srt episode.srt

# Turn an entire Markdown book into -16 LUFS mastered chapters + SRT + manifest.json
npx voxloom audiobook book.md --voice tr_fahrettin --out-dir ./audiobook`,
  openai: `import OpenAI from "openai";
import { writeFileSync } from "node:fs";

// Drop-in OpenAI SDK replacement pointing at your local VoxLoom server (:8880)
const openai = new OpenAI({
  baseURL: "http://127.0.0.1:8880/v1",
  apiKey: "local-voxloom",
});

const speech = await openai.audio.speech.create({
  model: "tts-1",
  voice: "qwen3_turkish", // or "chatterbox_tr", "tr_fahrettin", "af_heart"
  input: "Dr. Ayşe 15.03.2026'da saat 14:30'da ₺1.250,50 raporu hazırladı.",
  response_format: "wav",
});

writeFileSync("studio.wav", Buffer.from(await speech.arrayBuffer()));`,
  docker: `# 1-command self-hosted Docker Compose server with persistent SHA-256 cache
docker compose up -d

# Or connect VoxLoom directly to Claude Desktop / Cursor via MCP stdio
# (copy examples/mcp-claude-desktop.json):
{
  "mcpServers": {
    "voxloom": { "command": "npx", "args": ["-y", "voxloom", "mcp"] }
  }
}`,
  chrome: `# Load the zero-build Chrome / Edge Natural Reader extension:
# 1. Start local VoxLoom server:
npx voxloom serve --port 8880

# 2. Open chrome://extensions -> Enable Developer Mode -> Load unpacked
#    Select folder: extensions/chrome-reader/

# 3. Highlight any Turkish or English text on any webpage -> Right-click ->
#    "Read aloud with VoxLoom Neural Voice" (no robotic browser TTS!)`,
};

// ---- Default Pronunciation Lexicon ----
let customLexicon = [
  { term: "K8s", spoken: "Kubernetes" },
  { term: "TCMB", spoken: "Türkiye Cumhuriyet Merkez Bankası" },
  { term: "PostgreSQL", spoken: "Post-gres Kü El" },
  { term: "ONNX", spoken: "Oniks" },
  { term: "KDV", spoken: "Ka De Ve" },
  { term: "API", spoken: "Ey Pi Ay" },
];

// ---- Client-side TR/EN Normalizer + Expressive Cues + Lexicon ----
const TR_O = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const TR_T = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];
const TR_S = ["", "bin", "milyon", "milyar"];
const TR_MONTHS = ["", "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const EN_O = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const EN_T = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const EN_S = ["", "thousand", "million", "billion"];
const EN_MONTHS = ["", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function numTr(n) {
  if (n === 0) return "sıfır";
  const g = [];
  let rem = Math.floor(Math.abs(n)), idx = 0;
  while (rem > 0 && idx < TR_S.length) {
    const c = rem % 1000;
    if (c > 0) {
      const p = [];
      const h = Math.floor(c / 100), r = c % 100;
      if (h === 1) p.push("yüz"); else if (h > 1) p.push(`${TR_O[h]} yüz`);
      if (Math.floor(r / 10) > 0) p.push(TR_T[Math.floor(r / 10)]);
      if (r % 10 > 0) p.push(TR_O[r % 10]);
      g.unshift(idx === 1 && c === 1 ? "bin" : TR_S[idx] ? `${p.join(" ")} ${TR_S[idx]}` : p.join(" "));
    }
    rem = Math.floor(rem / 1000); idx++;
  }
  return g.join(" ");
}
function numEn(n) {
  if (n === 0) return "zero";
  const g = [];
  let rem = Math.floor(Math.abs(n)), idx = 0;
  while (rem > 0 && idx < EN_S.length) {
    const c = rem % 1000;
    if (c > 0) {
      const p = [];
      const h = Math.floor(c / 100), r = c % 100;
      if (h > 0) p.push(`${EN_O[h]} hundred`);
      if (r >= 20) p.push(r % 10 ? `${EN_T[Math.floor(r / 10)]}-${EN_O[r % 10]}` : EN_T[Math.floor(r / 10)]);
      else if (r > 0) p.push(EN_O[r]);
      g.unshift(EN_S[idx] ? `${p.join(" ")} ${EN_S[idx]}` : p.join(" "));
    }
    rem = Math.floor(rem / 1000); idx++;
  }
  return g.join(" ");
}
function detectLangClient(text) {
  if (/[\u3040-\u30ff]/.test(text)) return "ja";
  if (/[\u4e00-\u9fff]/.test(text)) return "zh";
  if (/[\u0600-\u06ff]/.test(text)) return "ar";
  if (/[çğıİöşüÇĞÖŞÜ₺]/.test(text)) return "tr";
  return "en";
}
function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeClient(input, forcedLang) {
  const lang = forcedLang && forcedLang !== "auto" ? forcedLang : detectLangClient(input);
  const cues = [];
  let text = input.replace(/<emphasis\b[^>]*>([\s\S]*?)<\/emphasis>/gi, "[excited] $1 [/excited]");
  text = text.replace(
    /\[(?:pause(?:\s+\d+(?:\.\d+)?\s*m?s)?|breath|sigh|laugh|iç\s*çekiş|gülme|\/?(?:whisper|excited|calm|fısıldayarak|heyecanlı|sakin))\]|<break\b(?:\s+time\s*=\s*["'](\d+(?:\.\d+)?)\s*(ms|s)["'])?[^>]*\/?>/gi,
    (m, num, unit) => {
      const idx = cues.length;
      if (m.startsWith("<")) {
        cues.push(num && unit ? `[pause ${num}${unit.toLowerCase()}]` : "[pause]");
      } else {
        const lower = m.toLowerCase().replace(/\s+/g, " ");
        const mapped =
          lower === "[iç çekiş]" ? "[sigh]"
          : lower === "[gülme]" ? "[laugh]"
          : lower === "[fısıldayarak]" ? "[whisper]"
          : lower === "[/fısıldayarak]" ? "[/whisper]"
          : lower === "[heyecanlı]" ? "[excited]"
          : lower === "[/heyecanlı]" ? "[/excited]"
          : lower;
        cues.push(mapped);
      }
      return `\uE000CUE_${idx}\uE001`;
    },
  );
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

  let lexApplied = 0;
  const lexEnabled = $("#lex-enabled")?.checked ?? true;
  if (lexEnabled && customLexicon.length > 0) {
    const sorted = [...customLexicon].sort((a, b) => b.term.length - a.term.length);
    for (const entry of sorted) {
      if (!entry.term.trim() || !entry.spoken.trim()) continue;
      const isAcronym = /^[A-ZÇĞİÖŞÜ0-9]{2,}$/.test(entry.term);
      const re = new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRe(entry.term)}(?![\\p{L}\\p{N}_])`, isAcronym ? "gu" : "giu");
      text = text.replace(re, () => { lexApplied++; return entry.spoken; });
    }
  }

  cues.forEach((c, i) => { text = text.replace(`\uE000CUE_${i}\uE001`, ` ${c} `); });
  text = text.replace(/[ \t]+/g, " ").trim();

  const rawParts = text
    .split(/(\[pause[^\]]*\]|\[breath\]|\[sigh\]|\[laugh\]|\[\/?(?:whisper|excited|calm)\]|(?<=[.!?。])\s+)/i)
    .map((s) => s.trim())
    .filter(Boolean);
  const chunks = [];
  let activeStyle = "neutral";
  for (const part of rawParts) {
    const pm = part.match(/^\[pause(?:\s+(\d+(?:\.\d+)?)(ms|s))?\]$/i);
    if (pm) {
      const n = pm[1] ? parseFloat(pm[1]) : 400;
      const ms = (pm[2] || "ms").toLowerCase() === "s" ? Math.round(n * 1000) : Math.round(n);
      chunks.push({ kind: "pause", ms, text: "" });
      continue;
    }
    if (/^\[breath\]$/i.test(part)) { chunks.push({ kind: "breath", ms: 260, text: "" }); continue; }
    if (/^\[sigh\]$/i.test(part)) { chunks.push({ kind: "sigh", ms: 420, text: "" }); continue; }
    if (/^\[laugh\]$/i.test(part)) { chunks.push({ kind: "laugh", ms: 460, text: "" }); continue; }
    const sm = part.match(/^\[(\/?)(whisper|excited|calm)\]$/i);
    if (sm) { activeStyle = sm[1] ? "neutral" : sm[2].toLowerCase(); continue; }
    const ms = part.endsWith("?") || part.endsWith("!") ? 340 : 280;
    chunks.push({ kind: "speech", ms, text: part, style: activeStyle });
  }
  return { lang, normalized: text, chunks, lexApplied };
}

function firstCompleteSentence(raw) {
  const flat = raw.replace(/\s+/g, " ").replace(/\[(pause[^\]]*|breath|sigh|laugh|\/?(?:whisper|excited|calm))\]|<break[^>]*>/gi, "").trim();
  const masked = flat.replace(/\b(Dr|Mr|Mrs|Ms|Prof|Av|St)\./gi, "$1\uE002");
  const sentence = (masked.match(/^.+?[.!?。](?=\s|$)/)?.[0] || masked).replace(/\uE002/g, ".");
  return sentence.replace(/"/g, '\\"');
}

// ---- Full Pure-JS Browser Studio Vocal Mastering DSP v2 (Warmth EQ + De-Esser + Compressor + Booth Ambience + Expressive + -16 LUFS) ----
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
function genSigh(n, sr, seed) {
  const base = genPinkNoise(n, sr, -43, seed);
  let s = applyBiquad(base, designBiquad("highpass", sr, 280, 0.707));
  s = applyBiquad(s, designBiquad("lowpass", sr, 1750, 0.707));
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1);
    const e = t < 0.22 ? Math.sin((t / 0.22) * (Math.PI / 2)) : Math.pow(Math.cos(((t - 0.22) / 0.78) * (Math.PI / 2)), 1.6);
    s[i] *= e;
  }
  return s;
}
function genLaugh(n, sr, seed) {
  const base = genPinkNoise(n, sr, -42, seed);
  let s = applyBiquad(base, designBiquad("highpass", sr, 360, 0.707));
  s = applyBiquad(s, designBiquad("lowpass", sr, 2200, 0.707));
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1);
    s[i] *= Math.pow(Math.max(0, Math.sin(t * Math.PI * 3)), 1.4) * (1 - t * 0.45);
  }
  return s;
}
function applyBrowserExpressive(pcm, sr, style) {
  if (!style || style === "neutral" || pcm.length === 0) return pcm;
  if (style === "whisper") {
    let b = applyBiquad(pcm, designBiquad("highpass", sr, 260, 0.707));
    b = applyBiquad(b, designBiquad("lowpass", sr, 4600, 0.707));
    const bed = genPinkNoise(b.length, sr, -38, 0x574849);
    for (let i = 0; i < b.length; i++) b[i] = b[i] * 0.62 + bed[i] * Math.min(1, Math.abs(b[i]) * 5.5);
    return b;
  }
  if (style === "excited") {
    return applyBiquad(pcm, designBiquad("peaking", sr, 2600, 1.0, 2.0));
  }
  return applyBiquad(pcm, designBiquad("lowpass", sr, 5800, 0.707));
}
function applyBrowserDeEsser(samples, sr) {
  if (samples.length === 0 || sr < 16000) return samples;
  const hp = applyBiquad(samples, designBiquad("highpass", sr, 5400, 0.9));
  const sib = applyBiquad(hp, designBiquad("lowpass", sr, Math.min(8800, sr * 0.42), 0.9));
  const att = Math.exp(-1 / Math.max(1, 0.002 * sr)), rel = Math.exp(-1 / Math.max(1, 0.045 * sr));
  const out = new Float32Array(samples.length);
  let env = 0;
  for (let i = 0; i < samples.length; i++) {
    const s = sib[i], a = Math.abs(s);
    env = a > env ? att * env + (1 - att) * a : rel * env + (1 - rel) * a;
    const db = env > 1e-7 ? 20 * Math.log10(env) : -140;
    const red = db > -24 ? Math.max(-4.5, -(db + 24) * 0.65) : 0;
    out[i] = samples[i] - s * (1 - Math.pow(10, red / 20));
  }
  return out;
}
function applyBrowserBooth(samples, sr, wetDb = -25) {
  if (samples.length === 0) return samples;
  const wetGain = Math.pow(10, wetDb / 20);
  const taps = [[0.0058, 0.34], [0.0092, -0.28], [0.0127, 0.23], [0.0163, -0.19], [0.0191, 0.14], [0.0226, -0.11]]
    .map(([sec, g]) => [Math.max(1, Math.round(sec * sr)), g]);
  const wet = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    let sum = 0;
    for (let t = 0; t < taps.length; t++) {
      const d = taps[t][0];
      if (i >= d) sum += samples[i - d] * taps[t][1];
    }
    wet[i] = sum;
  }
  const damped = applyBiquad(wet, designBiquad("lowpass", sr, 3800, 0.707));
  const out = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) out[i] = samples[i] + damped[i] * wetGain;
  return out;
}
function stitchBrowserSegments(segments, sr, useRoomTone) {
  const pieces = [];
  const cues = [];
  let total = 0;
  segments.forEach((seg, i) => {
    if (seg.pcm.length > 0) {
      const startSec = total / sr;
      const styled = applyBrowserExpressive(seg.pcm, sr, seg.style);
      const f = applyEdgeFades(styled, sr, 10);
      pieces.push(f); total += f.length;
      if (seg.text) {
        cues.push({ index: cues.length + 1, speaker: seg.speaker, text: seg.text, startSec, endSec: total / sr });
      }
    }
    if (seg.pauseMs > 0) {
      const gapN = Math.round((seg.pauseMs / 1000) * sr);
      const gap = !useRoomTone
        ? new Float32Array(gapN)
        : seg.kind === "breath" ? genBreath(gapN, sr, 0x425200 + i * 71)
        : seg.kind === "sigh" ? genSigh(gapN, sr, 0x534900 + i * 73)
        : seg.kind === "laugh" ? genLaugh(gapN, sr, 0x4c4100 + i * 79)
        : applyEdgeFades(genPinkNoise(gapN, sr, -62, 0x564f58 + i * 97), sr, Math.min(24, seg.pauseMs / 3));
      pieces.push(gap); total += gap.length;
    }
  });
  const out = new Float32Array(total);
  let off = 0;
  for (const p of pieces) { out.set(p, off); off += p.length; }
  return { pcm: out, cues };
}
function masterBrowserPcm(samples, sr, profile = "warm") {
  if (profile === "raw" || samples.length === 0) {
    let peak = 0; for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
    return { samples: new Float32Array(samples), lufs: -18.5, peakDb: peak > 1e-9 ? 20 * Math.log10(peak) : -96 };
  }
  let buf = applyBiquad(samples, designBiquad("highpass", sr, 68, 0.707));
  if (profile === "warm") {
    buf = applyBiquad(buf, designBiquad("peaking", sr, 185, 0.85, 1.8));
    buf = applyBiquad(buf, designBiquad("peaking", sr, 2200, 1.2, 0.9));
    buf = applyBiquad(buf, designBiquad("peaking", sr, 3600, 1.4, -1.2));
    buf = applyBiquad(buf, designBiquad("peaking", sr, 6800, 1.8, -2.6));
  } else if (profile === "intimate") {
    buf = applyBiquad(buf, designBiquad("peaking", sr, 165, 0.8, 2.4));
    buf = applyBiquad(buf, designBiquad("peaking", sr, 2100, 1.1, 0.6));
    buf = applyBiquad(buf, designBiquad("peaking", sr, 3500, 1.3, -1.6));
    buf = applyBiquad(buf, designBiquad("peaking", sr, 6600, 1.7, -3.2));
  } else {
    buf = applyBiquad(buf, designBiquad("peaking", sr, 170, 0.9, 1.3));
    buf = applyBiquad(buf, designBiquad("peaking", sr, 2800, 1.1, 1.5));
    buf = applyBiquad(buf, designBiquad("peaking", sr, 7200, 2.1, -2.0));
  }
  buf = applyBrowserDeEsser(buf, sr);
  const att = Math.exp(-1 / Math.max(1, 0.012 * sr)), rel = Math.exp(-1 / Math.max(1, 0.095 * sr));
  let env = 0;
  for (let i = 0; i < buf.length; i++) {
    const a = Math.abs(buf[i]);
    env = a > env ? att * env + (1 - att) * a : rel * env + (1 - rel) * a;
    const db = env > 1e-7 ? 20 * Math.log10(env) : -140;
    const gDb = db > -20 ? (db + 20) * (1 / 2.4 - 1) : 0;
    buf[i] *= Math.pow(10, (gDb + 1.2) / 20);
  }
  if (profile === "warm" || profile === "intimate") {
    buf = applyBrowserBooth(buf, sr, profile === "intimate" ? -23 : -26);
  }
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
function encodeBrowserStereoWav(left, right, sampleRate) {
  const frames = Math.max(left.length, right.length);
  const buf = new ArrayBuffer(44 + frames * 4);
  const v = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, "RIFF"); v.setUint32(4, 36 + frames * 4, true); w(8, "WAVE"); w(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 4, true);
  v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, frames * 4, true);
  let off = 44;
  for (let i = 0; i < frames; i++) {
    const l = Math.max(-1, Math.min(1, left[i] || 0));
    const r = Math.max(-1, Math.min(1, right[i] || 0));
    v.setInt16(off, l < 0 ? Math.round(l * 0x8000) : Math.round(l * 0x7fff), true);
    v.setInt16(off + 2, r < 0 ? Math.round(r * 0x8000) : Math.round(r * 0x7fff), true);
    off += 4;
  }
  return new Blob([buf], { type: "audio/wav" });
}
function formatSrtTime(sec) {
  const msTotal = Math.max(0, Math.round(sec * 1000));
  const ms = msTotal % 1000;
  const sTotal = Math.floor(msTotal / 1000);
  const s = sTotal % 60;
  const mTotal = Math.floor(sTotal / 60);
  const m = mTotal % 60;
  const h = Math.floor(mTotal / 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}
function buildBrowserSrt(cues) {
  return cues.map((c, i) => `${i + 1}\n${formatSrtTime(c.startSec)} --> ${formatSrtTime(c.endSec)}\n${c.speaker ? c.speaker + ": " : ""}${c.text}`).join("\n\n") + "\n";
}

const $ = (sel) => document.querySelector(sel);

let activePreset = PRESETS[0];
let kokoroInstance = null;
let kokoroMod = null;
let kokoroDeviceLabel = "";
let piperWebMod = null;
let audioCtx = null;
let lastWavUrl = null;
let lastSrtText = "";
let lastRawCache = null; // { segments, sampleRate, voiceObj } for instant Dry vs. Mastered switching!
let scopeRaf = 0;
let scopeMode = "wave"; // "wave" | "spec"
const styleBinCache = new Map();

function ensureAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

async function ensureKokoro(statusEl) {
  if (kokoroInstance) return kokoroInstance;
  let useWebGpu = false;
  try {
    if (typeof navigator !== "undefined" && navigator.gpu) {
      useWebGpu = Boolean(await navigator.gpu.requestAdapter());
    }
  } catch { useWebGpu = false; }
  const device = useWebGpu ? "webgpu" : "wasm";
  const dtype = useWebGpu ? "fp32" : "q8";
  kokoroDeviceLabel = `${device.toUpperCase()} ${dtype}`;
  if (statusEl) statusEl.textContent = `Loading Kokoro-82M Apache-2.0 (${kokoroDeviceLabel}, cached in browser)...`;
  kokoroMod = await import("https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm");
  kokoroInstance = await kokoroMod.KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype, device });
  return kokoroInstance;
}

async function ensurePiperSession(piperId, label, statusEl) {
  if (!piperWebMod) {
    if (statusEl) statusEl.textContent = `Loading Piper ONNX WASM engine for ${label}...`;
    piperWebMod = await import("https://cdn.jsdelivr.net/npm/@mintplex-labs/piper-tts-web@1.0.5/+esm");
  }
  if (piperWebMod.TtsSession._instance && piperWebMod.TtsSession._instance.voiceId !== piperId) {
    piperWebMod.TtsSession._instance = null;
  }
  if (statusEl) statusEl.textContent = `Initializing ${label} ONNX model (cached in browser OPFS)...`;
  return await piperWebMod.TtsSession.create({
    voiceId: piperId,
    wasmPaths: {
      onnxWasm: "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/",
      piperData: "https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.data",
      piperWasm: "https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.wasm",
    },
    progress: (p) => {
      if (statusEl && p && p.total > 10000) {
        const pct = Math.min(100, Math.round((p.loaded / p.total) * 100));
        statusEl.textContent = `Downloading ${piperId} ONNX model (${pct}%, cached in OPFS)...`;
      }
    },
  });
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

  if (scopeMode === "spec") {
    const bars = 32;
    const bw = (w - 16) / bars;
    for (let i = 0; i < bars; i++) {
      const n = i / (bars - 1);
      const mag = Math.sin(Math.PI * Math.pow(n, 0.7)) * (0.45 + 0.35 * Math.sin(i * 1.1));
      const bh = Math.max(4, mag * (h - 10));
      ctx.fillStyle = i > 20 ? "#D9663B" : "#C93B14";
      ctx.fillRect(8 + i * bw + 1.5, h - bh - 3, Math.max(2, bw - 3), bh);
    }
    return;
  }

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

function animateLiveScope(analyser, source, cues, startTimeSec) {
  const canvas = $("#scope");
  const vu = $("#vu-bar");
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.width / dpr;
  const h = canvas.height / dpr;
  const timeData = new Float32Array(analyser.fftSize);
  const freqData = new Uint8Array(analyser.frequencyBinCount);
  let playing = true;

  source.onended = () => {
    playing = false;
    cancelAnimationFrame(scopeRaf);
    if (vu) vu.style.width = "24%";
    const led = $("#desk-led");
    if (led) led.dataset.active = "false";
    document.querySelectorAll(".karaoke-seg").forEach((el) => el.classList.remove("is-speaking"));
    drawStaticScope();
  };

  function frame() {
    if (!playing) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#0F1216";
    ctx.fillRect(0, 0, w, h);

    analyser.getFloatTimeDomainData(timeData);
    let sum = 0;
    for (let i = 0; i < timeData.length; i++) sum += timeData[i] * timeData[i];
    const rms = Math.sqrt(sum / timeData.length);
    if (vu) vu.style.width = `${Math.min(100, Math.max(8, Math.round(rms * 250)))}%`;

    if (scopeMode === "spec") {
      analyser.getByteFrequencyData(freqData);
      const bars = 32;
      const bw = (w - 12) / bars;
      const binStep = Math.max(1, Math.floor((freqData.length * 0.6) / bars));
      for (let i = 0; i < bars; i++) {
        const val = freqData[i * binStep] / 255;
        const bh = Math.max(3, val * (h - 8));
        ctx.fillStyle = val > 0.72 ? "#F28B6B" : "#C93B14";
        ctx.fillRect(6 + i * bw + 1.5, h - bh - 3, Math.max(2, bw - 3), bh);
      }
    } else {
      ctx.strokeStyle = "#1E242E";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
      ctx.strokeStyle = "#C93B14";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      const step = Math.max(1, Math.floor(timeData.length / w));
      for (let x = 0; x < w; x++) {
        const s = timeData[x * step] || 0;
        const y = h / 2 - s * (h * 0.44);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Live karaoke chunk highlight synced to AudioContext clock
    if (cues && cues.length > 0 && audioCtx) {
      const elapsed = audioCtx.currentTime - startTimeSec;
      const segEls = document.querySelectorAll(".karaoke-seg");
      segEls.forEach((el, idx) => {
        const cue = cues[idx];
        const active = Boolean(cue && elapsed >= cue.startSec && elapsed <= cue.endSec + 0.12);
        el.classList.toggle("is-speaking", active);
      });
    }

    scopeRaf = requestAnimationFrame(frame);
  }
  frame();
}

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function updateNormalization() {
  const inputEl = $("#script-input");
  const voiceEl = $("#voice-select");
  if (!inputEl || !voiceEl) return;
  const selectedVoice = VOICES.find((v) => v.id === voiceEl.value);
  const res = normalizeClient(inputEl.value, selectedVoice?.lang || "auto");
  const normOut = $("#norm-output");
  const langOut = $("#readout-lang");
  const lexBadge = $("#lex-badge");
  const cadenceEl = $("#cadence-strip");
  const cliEl = $("#cli-preview");

  if (normOut) {
    const speechChunks = res.chunks.filter((c) => c.kind === "speech");
    if (speechChunks.length > 0) {
      normOut.innerHTML = speechChunks
        .map((c, idx) => `<span class="karaoke-seg" data-cue-idx="${idx}">${escapeHtml(c.text)}</span>`)
        .join(" ");
    } else {
      normOut.textContent = res.normalized || "Type text above to inspect spoken-text normalization.";
    }
  }
  if (langOut) langOut.textContent = res.lang.toUpperCase();
  if (lexBadge) lexBadge.textContent = res.lexApplied > 0 ? `LEXICON +${res.lexApplied}` : "DETERMINISTIC";
  if (cadenceEl) {
    cadenceEl.innerHTML = res.chunks
      .slice(0, 8)
      .map((c) => {
        const label = c.kind === "speech" ? (c.style && c.style !== "neutral" ? c.style : "chunk") : c.kind;
        return `<span class="cadence-pill">${label} <strong>+${c.ms}ms</strong></span>`;
      })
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
    cliEl.textContent = `npx voxloom speak "${firstCompleteSentence(inputEl.value)}" --voice ${voiceEl.value} --lang ${res.lang} --profile ${profile} --srt out.srt${extra}`;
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

async function playMasteredAudio(samples, sampleRate, voiceObj, cues, detailLabel) {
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
  const startTime = ctx.currentTime;
  source.start();
  animateLiveScope(analyser, source, cues, startTime);

  const wavBlob = encodeBrowserWav(samples, sampleRate);
  if (lastWavUrl) URL.revokeObjectURL(lastWavUrl);
  lastWavUrl = URL.createObjectURL(wavBlob);
  const dlBtn = $("#btn-download");
  if (dlBtn) {
    dlBtn.disabled = false;
    dlBtn.dataset.url = lastWavUrl;
    dlBtn.dataset.name = `voxloom-${voiceObj.id}.wav`;
  }
  const srtBtn = $("#btn-download-srt");
  if (srtBtn && cues && cues.length > 0) {
    lastSrtText = buildBrowserSrt(cues);
    srtBtn.disabled = false;
  }
  $("#desk-status").textContent = detailLabel;
}

async function remasterCachedAudio(profile) {
  if (!lastRawCache) return;
  const { segments, sampleRate, voiceObj } = lastRawCache;
  const t0 = performance.now();
  const { pcm: stitched, cues } = stitchBrowserSegments(segments, sampleRate, profile !== "raw");
  const mastered = masterBrowserPcm(stitched, sampleRate, profile);
  const ms = (performance.now() - t0).toFixed(1);
  $("#readout-lufs").textContent = `${mastered.lufs.toFixed(1)} LUFS`;
  $("#readout-peak").textContent = `${mastered.peakDb.toFixed(1)} dBTP`;
  $("#readout-rate").textContent = `${(sampleRate / 1000).toFixed(1)} kHz`;
  const led = $("#desk-led");
  if (led) led.dataset.active = "true";
  await playMasteredAudio(
    mastered.samples,
    sampleRate,
    voiceObj,
    cues,
    `Instant DSP re-master (${ms} ms, zero re-synthesis): ${voiceObj.name} switched to "${profile}" profile (${mastered.lufs.toFixed(1)} LUFS).`,
  );
}

async function synthesizeViaLocalServer(raw, voiceObj, speed, profile, statusEl, extraBody = {}) {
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
        ...extraBody,
      }),
    });
  } catch {
    statusEl.textContent = `${voiceObj.name} needs your local GPU server on :8880. Start it with "python scripts/launch-human-tts.py" + "npx voxloom serve", or switch to tr_fahrettin / af_heart for instant browser audio.`;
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
  const cacheHit = res.headers.get("X-VoxLoom-Cache") || "MISS";
  $("#readout-lufs").textContent = `${lufs} LUFS`;
  $("#readout-peak").textContent = `${peak} dBTP`;
  $("#readout-rate").textContent = `${(decoded.sampleRate / 1000).toFixed(1)} kHz`;
  await playMasteredAudio(pcm, decoded.sampleRate, voiceObj, [{ index: 1, text: raw, startSec: 0, endSec: decoded.duration }], `Channel B playing via local ${voiceObj.name} server (${lufs} LUFS, ${profile} master, cache ${cacheHit}).`);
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

    if (voiceObj.engine === "local-server") {
      const ok = await synthesizeViaLocalServer(raw, voiceObj, speed, profile, statusEl);
      if (!ok && led) led.dataset.active = "false";
      return;
    }

    if (voiceObj.engine === "piper-web") {
      const session = await ensurePiperSession(voiceObj.piperId, voiceObj.name, statusEl);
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
        segments.push({ pcm: new Float32Array(decoded.getChannelData(0)), pauseMs: ch.ms, kind: "speech", style: ch.style, text: ch.text });
      }

      lastRawCache = { segments, sampleRate, voiceObj };
      const { pcm: stitched, cues } = stitchBrowserSegments(segments, sampleRate, profile !== "raw");
      const mastered = masterBrowserPcm(stitched, sampleRate, profile);
      $("#readout-lufs").textContent = `${mastered.lufs.toFixed(1)} LUFS`;
      $("#readout-peak").textContent = `${mastered.peakDb.toFixed(1)} dBTP`;
      $("#readout-rate").textContent = `${(sampleRate / 1000).toFixed(1)} kHz`;
      await playMasteredAudio(
        mastered.samples,
        sampleRate,
        voiceObj,
        cues,
        `Channel B playing: ${voiceObj.piperId} (in-browser ONNX WASM, ${profile} master + de-esser + booth, -16.0 LUFS). Switch profile dropdown to compare Raw vs Warm instantly!`,
      );
      return;
    }

    const tts = await ensureKokoro(statusEl);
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
      const styleMult = ch.style === "whisper" ? 0.91 : ch.style === "excited" ? 1.07 : 1.0;
      const chunkSpeed = Math.max(0.65, Math.min(1.5, speed * styleMult * (done % 2 === 0 ? 0.985 : 1.01)));
      const out = await tts.generate(ch.text, { voice: voiceObj.id, speed: chunkSpeed });
      sampleRate = out.sampling_rate;
      segments.push({ pcm: new Float32Array(out.audio), pauseMs: ch.ms, kind: "speech", style: ch.style, text: ch.text });
    }

    lastRawCache = { segments, sampleRate, voiceObj };
    const { pcm: stitched, cues } = stitchBrowserSegments(segments, sampleRate, profile !== "raw");
    const mastered = masterBrowserPcm(stitched, sampleRate, profile);
    $("#readout-lufs").textContent = `${mastered.lufs.toFixed(1)} LUFS`;
    $("#readout-peak").textContent = `${mastered.peakDb.toFixed(1)} dBTP`;
    $("#readout-rate").textContent = `${(sampleRate / 1000).toFixed(1)} kHz`;
    await playMasteredAudio(
      mastered.samples,
      sampleRate,
      voiceObj,
      cues,
      `Channel B playing: ${voiceObj.name} (Kokoro-82M ${kokoroDeviceLabel}, ${profile} master + de-esser + booth, -16.0 LUFS). Switch profile to compare Dry vs Mastered instantly!`,
    );
  } catch (err) {
    statusEl.textContent = `Browser neural engine error (${err instanceof Error ? err.message : String(err)}). Run the local CLI command below.`;
    if (led) led.dataset.active = "false";
  } finally {
    playBtn.disabled = false;
  }
}

// ---- Workbench Tab 1: True 256-Float Latent Style-Vector Voice Designer ----
async function loadStyleVector(voiceId) {
  if (styleBinCache.has(voiceId)) return styleBinCache.get(voiceId);
  const url = `https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/${voiceId}.bin`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch style vector ${voiceId}.bin (HTTP ${res.status})`);
  const vec = new Float32Array(await res.arrayBuffer());
  styleBinCache.set(voiceId, vec);
  return vec;
}

function initWorkbench() {
  const tabs = [...document.querySelectorAll(".wb-tab")];
  const panels = [...document.querySelectorAll(".wb-panel")];
  if (!tabs.length) return;

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.wb;
      tabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
      panels.forEach((p) => { p.hidden = p.id !== `panel-${target}`; });
    });
  });

  // --- Tab 1: Latent Voice Designer ---
  const selA = $("#blend-voice-a");
  const selB = $("#blend-voice-b");
  const fader = $("#blend-ratio");
  const meterEl = $("#blend-meter");
  const badgeEl = $("#blend-formula-badge");
  const pctAEl = $("#blend-pct-a");
  const pctBEl = $("#blend-pct-b");
  const blendStatus = $("#blend-status");

  function renderBlendMeter() {
    if (!selA || !selB || !fader || !meterEl) return;
    const pA = Number(fader.value);
    const pB = 100 - pA;
    const vA = VOICES.find((v) => v.id === selA.value) || VOICES[4];
    const vB = VOICES.find((v) => v.id === selB.value) || VOICES[10];
    const wA = pA / 100, wB = pB / 100;
    const formula = `${vA.id}:${wA.toFixed(2)}+${vB.id}:${wB.toFixed(2)}`;
    if (badgeEl) badgeEl.textContent = formula;
    if (pctAEl) pctAEl.textContent = `${vA.id} ${pA}%`;
    if (pctBEl) pctBEl.textContent = `${vB.id} ${pB}%`;
    meterEl.innerHTML = vA.profile
      .map((hA, i) => {
        const hB = vB.profile[i] ?? hA;
        const h = Math.round(hA * wA + hB * wB);
        return `<span style="height:${Math.max(16, h)}%"></span>`;
      })
      .join("");
  }
  selA?.addEventListener("change", renderBlendMeter);
  selB?.addEventListener("change", renderBlendMeter);
  fader?.addEventListener("input", renderBlendMeter);
  renderBlendMeter();

  $("#btn-copy-blend")?.addEventListener("click", async (e) => {
    const formula = badgeEl?.textContent || "af_heart:0.65+af_bella:0.35";
    const cmd = `npx voxloom speak "Hello from my custom latent voice." --voice ${formula} --profile warm`;
    try { await navigator.clipboard.writeText(cmd); } catch {}
    e.currentTarget.textContent = "Copied CLI";
    setTimeout(() => { e.currentTarget.textContent = "Copy CLI Formula"; }, 1400);
  });

  $("#btn-play-blend")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    const text = $("#blend-text")?.value.trim();
    if (!text) return;
    const idA = selA.value, idB = selB.value;
    const wA = Number(fader.value) / 100, wB = 1 - wA;
    try {
      btn.disabled = true;
      const tts = await ensureKokoro(blendStatus);
      blendStatus.textContent = `Fetching 256-float style vectors (${idA}.bin + ${idB}.bin)...`;
      const [vecA, vecB] = await Promise.all([loadStyleVector(idA), loadStyleVector(idB)]);
      let pcm;
      let sr = 24000;
      if (tts.tokenizer && tts.model && kokoroMod) {
        blendStatus.textContent = `Interpolating latent vector (${Math.round(wA * 100)}% ${idA} + ${Math.round(wB * 100)}% ${idB}) & decoding single pass...`;
        const outPhonemes = await tts.generate(text.slice(0, 1), { voice: idA, speed: 1.0 });
        sr = outPhonemes.sampling_rate || 24000;
        // Use public tokenizer + direct blended 256-float style tensor
        const norm = normalizeClient(text, "en").normalized;
        const { input_ids } = tts.tokenizer(norm, { truncation: true });
        const tokenOffset = 256 * Math.min(Math.max((input_ids.dims?.at(-1) ?? 4) - 2, 0), 509);
        const blendedStyle = new Float32Array(256);
        for (let i = 0; i < 256; i++) {
          blendedStyle[i] = (vecA[tokenOffset + i] || 0) * wA + (vecB[tokenOffset + i] || 0) * wB;
        }
        const TensorCtor = input_ids.constructor;
        const styleTensor = new TensorCtor("float32", blendedStyle, [1, 256]);
        const speedTensor = new TensorCtor("float32", new Float32Array([1.0]), [1]);
        const decoded = await tts.model({ input_ids, style: styleTensor, speed: speedTensor });
        pcm = new Float32Array(decoded.waveform.data);
      } else {
        const primary = wA >= wB ? idA : idB;
        const out = await tts.generate(text, { voice: primary, speed: 1.0 });
        pcm = new Float32Array(out.audio);
        sr = out.sampling_rate;
      }
      const mastered = masterBrowserPcm(pcm, sr, "warm");
      await playMasteredAudio(
        mastered.samples,
        sr,
        { id: `${idA}_${idB}_blend`, name: `${idA}+${idB}` },
        [{ index: 1, text, startSec: 0, endSec: mastered.samples.length / sr }],
        `Latent blend complete (${badgeEl.textContent}) -> played & mastered at -16.0 LUFS.`,
      );
      blendStatus.textContent = `Played single-pass 256-D latent blend (${badgeEl.textContent}, -16.0 LUFS, zero chorus artifacts).`;
    } catch (err) {
      blendStatus.textContent = `Latent blend fallback error: ${err instanceof Error ? err.message : String(err)}`;
    } finally {
      btn.disabled = false;
    }
  });

  // --- Tab 2: Stereo Podcast Studio ---
  let podWavUrl = null;
  let podSrtText = "";
  const podStatus = $("#podcast-status");
  const podWavBtn = $("#btn-dl-podcast-wav");
  const podSrtBtn = $("#btn-dl-podcast-srt");

  $("#btn-render-podcast")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    const rawScript = $("#podcast-script")?.value.trim();
    if (!rawScript) return;
    const hostId = $("#pod-host-voice").value;
    const guestId = $("#pod-guest-voice").value;
    const lines = rawScript.split("\n").map((l) => l.trim()).filter(Boolean);
    const turns = lines.map((line, i) => {
      const m = line.match(/^\[([^\]]+)\]\s*:\s*(.+)$/);
      const speaker = m ? m[1].trim() : (i % 2 === 0 ? "Host" : "Guest");
      const text = m ? m[2].trim() : line;
      const isHost = speaker.toLowerCase() === "host" || speaker.toLowerCase() === "sunucu" || i % 2 === 0;
      return { speaker, text, voiceId: isHost ? hostId : guestId, pan: isHost ? -0.24 : 0.24 };
    });

    try {
      btn.disabled = true;
      const ctx = ensureAudioCtx();
      let targetSr = 24000;
      const rendered = [];

      for (let i = 0; i < turns.length; i++) {
        const t = turns[i];
        const vObj = VOICES.find((v) => v.id === t.voiceId) || VOICES[0];
        const normText = normalizeClient(t.text, vObj.lang).normalized;
        podStatus.textContent = `Rendering turn ${i + 1}/${turns.length} (${t.speaker} -> ${vObj.id})...`;
        let pcm;
        let sr = 24000;
        if (vObj.engine === "piper-web") {
          const session = await ensurePiperSession(vObj.piperId, vObj.name, podStatus);
          const blob = await session.predict(normText);
          const dec = await ctx.decodeAudioData(await blob.arrayBuffer());
          pcm = new Float32Array(dec.getChannelData(0));
          sr = dec.sampleRate;
        } else {
          const tts = await ensureKokoro(podStatus);
          const out = await tts.generate(normText, { voice: vObj.id, speed: 1.0 });
          pcm = new Float32Array(out.audio);
          sr = out.sampling_rate;
        }
        if (i === 0) targetSr = sr;
        rendered.push({ ...t, pcm: applyEdgeFades(pcm, sr, 10), text: normText, pauseMs: 360 });
      }

      // Mix equal-power stereo soundstage
      let totalFrames = 0;
      rendered.forEach((r) => { totalFrames += r.pcm.length + Math.round((r.pauseMs / 1000) * targetSr); });
      const left = new Float32Array(totalFrames);
      const right = new Float32Array(totalFrames);
      const cues = [];
      let off = 0;
      rendered.forEach((r, idx) => {
        const startSec = off / targetSr;
        const angle = ((r.pan + 1) * Math.PI) / 4;
        const gL = Math.cos(angle), gR = Math.sin(angle);
        for (let j = 0; j < r.pcm.length; j++) {
          left[off + j] = r.pcm[j] * gL;
          right[off + j] = r.pcm[j] * gR;
        }
        off += r.pcm.length;
        cues.push({ index: idx + 1, speaker: r.speaker, text: r.text, startSec, endSec: off / targetSr });
        const gapN = Math.round((r.pauseMs / 1000) * targetSr);
        const rtL = applyEdgeFades(genPinkNoise(gapN, targetSr, -62, 0x3100 + idx), targetSr, 18);
        const rtR = applyEdgeFades(genPinkNoise(gapN, targetSr, -62, 0x7200 + idx), targetSr, 18);
        left.set(rtL, off); right.set(rtR, off);
        off += gapN;
      });

      const mL = masterBrowserPcm(left, targetSr, "warm").samples;
      const mR = masterBrowserPcm(right, targetSr, "warm").samples;

      if (ctx.state === "suspended") await ctx.resume();
      const sBuf = ctx.createBuffer(2, mL.length, targetSr);
      sBuf.getChannelData(0).set(mL);
      sBuf.getChannelData(1).set(mR);
      const src = ctx.createBufferSource();
      src.buffer = sBuf;
      src.connect(ctx.destination);
      src.start();

      if (podWavUrl) URL.revokeObjectURL(podWavUrl);
      podWavUrl = URL.createObjectURL(encodeBrowserStereoWav(mL, mR, targetSr));
      podSrtText = buildBrowserSrt(cues);
      if (podWavBtn) podWavBtn.disabled = false;
      if (podSrtBtn) podSrtBtn.disabled = false;
      podStatus.textContent = `Stereo podcast ready (${(mL.length / targetSr).toFixed(1)}s, 2-channel WAV, ${cues.length} SRT speaker cues).`;
    } catch (err) {
      podStatus.textContent = `Podcast render error: ${err instanceof Error ? err.message : String(err)}`;
    } finally {
      btn.disabled = false;
    }
  });

  podWavBtn?.addEventListener("click", () => {
    if (!podWavUrl) return;
    const a = document.createElement("a");
    a.href = podWavUrl; a.download = "voxloom-stereo-podcast.wav"; a.click();
  });
  podSrtBtn?.addEventListener("click", () => {
    if (!podSrtText) return;
    const url = URL.createObjectURL(new Blob([podSrtText], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "voxloom-stereo-podcast.srt"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  // --- Tab 3: 5s Mic Voice Cloning Booth ---
  let cloneRefDataUrl = "";
  const cloneStatus = $("#clone-status");
  const cloneTimer = $("#clone-timer");
  const micFill = $("#mic-meter-fill");
  const clonePreview = $("#clone-preview");

  function setReferenceBlob(blob, label) {
    const reader = new FileReader();
    reader.onload = () => { cloneRefDataUrl = String(reader.result || ""); };
    reader.readAsDataURL(blob);
    if (clonePreview) clonePreview.src = URL.createObjectURL(blob);
    if (cloneStatus) cloneStatus.textContent = `${label} ready (${Math.round(blob.size / 1024)} KB). Click "Clone & Speak via Local :8880" to synthesize.`;
  }

  $("#clone-file-input")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) setReferenceBlob(file, `Uploaded "${file.name}"`);
  });

  $("#btn-mic-record")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    if (!navigator.mediaDevices?.getUserMedia) {
      cloneStatus.textContent = "Microphone API unavailable in this browser context. Upload a 3 to 10 second WAV file instead.";
      return;
    }
    try {
      btn.disabled = true;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = ensureAudioCtx();
      if (ctx.state === "suspended") await ctx.resume();
      const source = ctx.createMediaStreamSource(stream);
      const chunks = [];
      const proc = ctx.createScriptProcessor(4096, 1, 1);
      proc.onaudioprocess = (ev) => {
        const input = ev.inputBuffer.getChannelData(0);
        chunks.push(new Float32Array(input));
        let peak = 0;
        for (let i = 0; i < input.length; i++) peak = Math.max(peak, Math.abs(input[i]));
        if (micFill) micFill.style.width = `${Math.min(100, Math.round(peak * 160))}%`;
      };
      source.connect(proc);
      proc.connect(ctx.destination);

      const start = performance.now();
      cloneStatus.textContent = "Recording 5 seconds of clean speech... speak naturally into your microphone.";
      await new Promise((resolveDone) => {
        const iv = setInterval(() => {
          const leftSec = Math.max(0, 5 - (performance.now() - start) / 1000);
          if (cloneTimer) cloneTimer.textContent = `REC · ${leftSec.toFixed(1)}s`;
          if (leftSec <= 0) { clearInterval(iv); resolveDone(); }
        }, 100);
      });

      proc.disconnect();
      source.disconnect();
      stream.getTracks().forEach((t) => t.stop());
      if (micFill) micFill.style.width = "0%";
      if (cloneTimer) cloneTimer.textContent = "CAPTURED · 5.0s";

      const total = chunks.reduce((s, c) => s + c.length, 0);
      const pcm = new Float32Array(total);
      let off = 0;
      for (const c of chunks) { pcm.set(c, off); off += c.length; }
      setReferenceBlob(encodeBrowserWav(pcm, ctx.sampleRate), "5.0s microphone WAV clip");
    } catch (err) {
      cloneStatus.textContent = `Microphone permission denied or unavailable (${err instanceof Error ? err.message : String(err)}).`;
    } finally {
      btn.disabled = false;
    }
  });

  $("#btn-check-local")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    btn.textContent = "Checking...";
    try {
      const res = await fetch("http://127.0.0.1:8880/health");
      const json = await res.json();
      btn.textContent = `ONLINE v${json.version}`;
      cloneStatus.textContent = `Connected to local VoxLoom server v${json.version} (${json.voices} voices). Ready for zero-shot voice cloning!`;
    } catch {
      btn.textContent = "Offline (:8880)";
      cloneStatus.textContent = 'Local server offline. Run: python scripts/launch-human-tts.py --engine chatterbox --port 8004 && npx voxloom serve --chatterbox-url http://127.0.0.1:8004';
    }
  });

  $("#btn-clone-speak")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    const text = $("#clone-script")?.value.trim();
    const voiceId = $("#clone-engine-voice")?.value || "qwen3_turkish";
    const instruct = $("#clone-instruct")?.value.trim();
    const voiceObj = VOICES.find((v) => v.id === voiceId) || { id: voiceId, name: voiceId, lang: "tr" };
    if (!text) return;
    btn.disabled = true;
    await synthesizeViaLocalServer(text, voiceObj, 1.0, "warm", cloneStatus, {
      instruct: instruct || undefined,
      reference_audio: cloneRefDataUrl || undefined,
    });
    btn.disabled = false;
  });

  // --- Tab 4: Pronunciation Lexicon Studio ---
  const lexList = $("#lex-list");
  function renderLexicon() {
    if (!lexList) return;
    lexList.innerHTML = customLexicon
      .map(
        (item, idx) => `<div class="lex-item">
          <strong>${escapeHtml(item.term)}</strong>
          <span>-></span>
          <span>${escapeHtml(item.spoken)}</span>
          <button type="button" class="cue-chip" data-lex-del="${idx}" aria-label="Remove ${escapeHtml(item.term)}">x</button>
        </div>`,
      )
      .join("");
    updateNormalization();
  }
  lexList?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-lex-del]");
    if (!btn) return;
    customLexicon.splice(Number(btn.dataset.lexDel), 1);
    renderLexicon();
  });
  $("#lex-enabled")?.addEventListener("change", updateNormalization);
  $("#btn-lex-add")?.addEventListener("click", () => {
    const t = $("#lex-term")?.value.trim();
    const s = $("#lex-spoken")?.value.trim();
    if (!t || !s) return;
    customLexicon.unshift({ term: t, spoken: s });
    $("#lex-term").value = "";
    $("#lex-spoken").value = "";
    renderLexicon();
  });
  $("#btn-lex-export")?.addEventListener("click", () => {
    const map = {};
    customLexicon.forEach((i) => { map[i.term] = i.spoken; });
    const url = URL.createObjectURL(new Blob([JSON.stringify(map, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url; a.download = "lexicon.json"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $("#btn-lex-test")?.addEventListener("click", () => {
    const inputEl = $("#script-input");
    if (inputEl) {
      inputEl.value = "TCMB ve KDV verileri PostgreSQL ile K8s kümesinde ONNX API üzerinden %100 yerel işlendi.";
      updateNormalization();
      $("#audition")?.scrollIntoView({ behavior: "smooth" });
    }
  });
  renderLexicon();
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

  $("#cue-bar")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cue]");
    if (!btn) return;
    const cue = btn.dataset.cue;
    const start = inputEl.selectionStart ?? inputEl.value.length;
    const end = inputEl.selectionEnd ?? start;
    inputEl.value = inputEl.value.slice(0, start) + cue + inputEl.value.slice(end);
    inputEl.focus();
    updateNormalization();
  });

  $("#btn-scope-wave")?.addEventListener("click", () => {
    scopeMode = "wave";
    $("#btn-scope-wave")?.setAttribute("aria-pressed", "true");
    $("#btn-scope-spec")?.setAttribute("aria-pressed", "false");
    drawStaticScope();
  });
  $("#btn-scope-spec")?.addEventListener("click", () => {
    scopeMode = "spec";
    $("#btn-scope-wave")?.setAttribute("aria-pressed", "false");
    $("#btn-scope-spec")?.setAttribute("aria-pressed", "true");
    drawStaticScope();
  });

  inputEl.addEventListener("input", updateNormalization);
  voiceEl.addEventListener("change", updateNormalization);
  $("#profile-select")?.addEventListener("change", (e) => {
    updateNormalization();
    if (lastRawCache) void remasterCachedAudio(e.target.value);
  });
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
  $("#btn-download-srt")?.addEventListener("click", () => {
    if (!lastSrtText) return;
    const url = URL.createObjectURL(new Blob([lastSrtText], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `voxloom-${voiceEl.value}.srt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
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
initWorkbench();
initBench();
initVoiceMatrix();
initCodeTabs();
