// VoxLoom v1.1.0 Shared Browser Acoustic Core (Zerre-TR 24kHz + Kikiri Kokoro-TR + Pocket TTS Browser Cloning + Kokoro-82M + Piper + DSP v3)

export const VOICES = [
  { id: "tr_zerre_a", name: "Zerre SES-A (24kHz TR)", lang: "tr", group: "tr", locale: "tr-TR", engine: "zerre-tr", zerreVoiceIdx: 0, rate: "24 kHz", live: true, badge: "8.5MB 24kHz TR", license: "Apache-2.0", featured: true, profile: [42, 66, 82, 90, 80, 68, 56, 44, 34, 26], desc: "Next-gen 8.5 MB Apache-2.0 24 kHz Turkish ONNX voice with neural stress & pitch dynamics (1.3% WER, loads in ~1.5s)." },
  { id: "tr_zerre_b", name: "Zerre SES-B Female (24kHz TR)", lang: "tr", group: "tr", locale: "tr-TR", engine: "zerre-tr", zerreVoiceIdx: 1, rate: "24 kHz", live: true, badge: "8.5MB 24kHz TR", license: "Apache-2.0", featured: true, profile: [30, 54, 76, 88, 90, 78, 64, 50, 38, 28], desc: "Warm female 24 kHz Turkish ONNX voice running client-side with neural prosody & stress control." },
  { id: "tr_nisan", name: "Nisan Kumru Kokoro-82M (TR)", lang: "tr", group: "tr", locale: "tr-TR", engine: "kikiri-tr", rate: "24 kHz", live: true, badge: "Kokoro-82M TR", license: "CC-BY-SA-3.0", featured: true, profile: [46, 70, 86, 92, 84, 72, 60, 48, 38, 30], desc: "24 kHz Turkish Kokoro-82M StyleTTS2 ONNX trained on 53h Turkish with adversarial prosody." },
  { id: "trendyol_tr", name: "Trendyol-TTS 48kHz (VoxCPM2)", lang: "tr", group: "tr", locale: "tr-TR", engine: "local-server", rate: "48 kHz", live: false, badge: "48kHz 2B HD", license: "Apache-2.0", featured: true, profile: [48, 74, 90, 96, 92, 84, 74, 64, 54, 44], desc: "Flagship native 48 kHz studio Turkish built on VoxCPM2 LoRA (runs via local GPU or Hugging Face Space)." },
  { id: "tr_fahrettin", name: "Fahrettin Piper (TR)", lang: "tr", group: "tr", locale: "tr-TR", engine: "piper-web", piperId: "tr_TR-fahrettin-medium", rate: "22.05 kHz", live: true, badge: "Piper WASM", license: "MIT", featured: true, profile: [38, 62, 78, 86, 68, 54, 48, 36, 30, 26], desc: "Classic Piper VITS Turkish neural voice enhanced with VoxLoom phonetic lexicon & harmonic air restoration." },
  { id: "tr_dfki", name: "DFKI Broadcast Piper (TR)", lang: "tr", group: "tr", locale: "tr-TR", engine: "piper-web", piperId: "tr_TR-dfki-medium", rate: "22.05 kHz", live: true, badge: "Piper WASM", license: "MIT", featured: false, profile: [32, 58, 72, 84, 78, 66, 54, 44, 34, 24], desc: "Crisp broadcast Turkish Piper ONNX voice running client-side via WASM." },
  { id: "qwen3_turkish", name: "Qwen3 Turkish Studio", lang: "tr", group: "tr", locale: "tr-TR", engine: "local-server", rate: "24 kHz", live: false, badge: "2B GPU / HF", license: "Apache-2.0", featured: true, profile: [44, 68, 84, 92, 86, 74, 64, 52, 42, 32], desc: "Ultra-human native Turkish with style acting prompts and 3s zero-shot voice cloning." },
  { id: "chatterbox_tr", name: "Chatterbox Turkish", lang: "tr", group: "tr", locale: "tr-TR", engine: "local-server", rate: "24 kHz", live: false, badge: "2B GPU MIT", license: "MIT", featured: true, profile: [40, 66, 86, 90, 82, 72, 60, 48, 38, 28], desc: "Lifelike Turkish and 23 languages with emotion exaggeration and natural human breaths." },
  { id: "af_heart", name: "Heart (US)", lang: "en", group: "en", locale: "en-US", engine: "kokoro", rate: "24 kHz", live: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: true, profile: [28, 48, 68, 88, 92, 76, 62, 52, 42, 30], desc: "Grade-A expressive US flagship narrator running in full fp32 WebGPU precision." },
  { id: "am_michael", name: "Michael (US)", lang: "en", group: "en", locale: "en-US", engine: "kokoro", rate: "24 kHz", live: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: true, profile: [52, 76, 84, 72, 60, 48, 40, 32, 24, 18], desc: "Grounded close-mic baritone tuned for podcasts, documentaries, and walkthroughs." },
  { id: "bf_emma", name: "Emma (UK)", lang: "en", group: "en", locale: "en-GB", engine: "kokoro", rate: "24 kHz", live: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: true, profile: [24, 44, 66, 82, 88, 80, 68, 54, 44, 34], desc: "Articulate British studio narrator running live in fp32 WebGPU without buzz." },
  { id: "ef_dora", name: "Dora (ES)", lang: "es", group: "eu", locale: "es-ES", engine: "kokoro", rate: "24 kHz", live: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: true, profile: [30, 52, 74, 86, 82, 72, 60, 48, 36, 26], desc: "Bright Castilian Spanish voice tuned for clear narration and natural dialogue." },
  { id: "tr_fettah", name: "Fettah Piper (TR)", lang: "tr", group: "tr", locale: "tr-TR", engine: "piper-web", piperId: "tr_TR-fettah-medium", rate: "22.05 kHz", live: true, badge: "Piper WASM", license: "MIT", featured: false, profile: [46, 70, 82, 76, 64, 52, 44, 34, 28, 22], desc: "Measured documentary Turkish ONNX voice running directly inside the browser." },
  { id: "ahenk_tr", name: "Ahenk VoxCPM2 (TR)", lang: "tr", group: "tr", locale: "tr-TR", engine: "local-server", rate: "24 kHz", live: false, badge: "2B GPU TR", license: "Apache-2.0", featured: false, profile: [34, 58, 78, 88, 86, 74, 62, 50, 38, 28], desc: "Dedicated 2B Turkish model with 6 emotions, laughter, and authentic intonation." },
  { id: "af_bella", name: "Bella (US)", lang: "en", group: "en", locale: "en-US", engine: "kokoro", rate: "24 kHz", live: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [28, 50, 72, 86, 84, 74, 60, 48, 38, 28], desc: "Conversational US storytelling voice ideal for 256-D latent voice blends." },
  { id: "am_adam", name: "Adam (US)", lang: "en", group: "en", locale: "en-US", engine: "kokoro", rate: "24 kHz", live: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [56, 80, 86, 70, 58, 46, 38, 30, 22, 16], desc: "Deep studio announcer baritone for trailers and product launches." },
  { id: "bm_george", name: "George (UK)", lang: "en", group: "en", locale: "en-GB", engine: "kokoro", rate: "24 kHz", live: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [52, 76, 84, 74, 62, 50, 42, 34, 26, 20], desc: "Classic British broadcast anchor voice." },
  { id: "ff_siwis", name: "Siwis (FR)", lang: "fr", group: "eu", locale: "fr-FR", engine: "kokoro", rate: "24 kHz", live: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [26, 46, 64, 78, 86, 78, 66, 52, 40, 32], desc: "Composed French editorial narrator with crisp consonant articulation." },
  { id: "if_sara", name: "Sara (IT)", lang: "it", group: "eu", locale: "it-IT", engine: "kokoro", rate: "24 kHz", live: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [28, 50, 70, 86, 84, 74, 62, 48, 38, 28], desc: "Expressive Italian voice for narration and conversational apps." },
  { id: "jf_alpha", name: "Alpha (JA)", lang: "ja", group: "asia", locale: "ja-JP", engine: "kokoro", rate: "24 kHz", live: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [22, 42, 62, 80, 90, 84, 72, 58, 46, 36], desc: "Natural Japanese studio voice suited for assistants and long-form reading." },
  { id: "zf_xiaoxiao", name: "Xiaoxiao (ZH)", lang: "zh", group: "asia", locale: "zh-CN", engine: "kokoro", rate: "24 kHz", live: true, badge: "WebGPU fp32", license: "Apache-2.0", featured: false, profile: [24, 46, 66, 84, 88, 80, 68, 54, 42, 32], desc: "Balanced Mandarin Chinese studio voice running in WebGPU." },
  { id: "ar_kareem", name: "Kareem (AR)", lang: "ar", group: "asia", locale: "ar-JO", engine: "piper-web", piperId: "ar_JO-kareem-medium", rate: "22.05 kHz", live: true, badge: "Piper WASM", license: "MIT", featured: false, profile: [46, 72, 82, 74, 62, 52, 42, 34, 26, 20], desc: "Clear Modern Standard Arabic ONNX voice running directly inside the browser." },
];

export const DEFAULT_LEXICON = [
  { term: "VoxLoom", spoken: "Voks Lum" },
  { term: "K8s", spoken: "Kubernetes" },
  { term: "TCMB", spoken: "Türkiye Cumhuriyet Merkez Bankası" },
  { term: "PostgreSQL", spoken: "Post-gres Kü El" },
  { term: "ONNX", spoken: "Oniks" },
  { term: "WASM", spoken: "Vazım" },
  { term: "WebGPU", spoken: "Veb Ci Pi Yu" },
  { term: "KDV", spoken: "Ka De Ve" },
  { term: "API", spoken: "Ey Pi Ay" },
  { term: "SDK", spoken: "Es Di Key" },
  { term: "CLI", spoken: "Si El Ay" },
  { term: "GPU", spoken: "Ci Pi Yu" },
  { term: "CPU", spoken: "Si Pi Yu" },
  { term: "LLM", spoken: "El El Em" },
  { term: "TTS", spoken: "Ti Ti Es" },
  { term: "GitHub", spoken: "Git Hab" },
  { term: "OpenAI", spoken: "Opın Ey Ay" },
  { term: "ChatGPT", spoken: "Çet Ci Pi Ti" },
  { term: "Claude", spoken: "Klod" },
  { term: "Gemini", spoken: "Cemini" },
  { term: "ElevenLabs", spoken: "İlevın Lebs" },
  { term: "Hugging Face", spoken: "Haging Feys" },
  { term: "YouTube", spoken: "Yutub" },
  { term: "WhatsApp", spoken: "Vatsap" },
  { term: "Spotify", spoken: "Sıpotifay" },
  { term: "Netflix", spoken: "Netfliks" },
  { term: "Discord", spoken: "Diskord" },
  { term: "Docker", spoken: "Dakır" },
  { term: "Python", spoken: "Paytın" },
  { term: "TypeScript", spoken: "Tayp Skript" },
  { term: "JavaScript", spoken: "Cava Skript" },
  { term: "React", spoken: "Riekt" },
  { term: "NVIDIA", spoken: "Envidya" },
  { term: "iPhone", spoken: "Ayfon" },
  { term: "Apple", spoken: "Epıl" },
  { term: "Google", spoken: "Gugıl" },
  { term: "Podcast", spoken: "Podkest" },
  { term: "Shorts", spoken: "Şorts" },
  { term: "Reels", spoken: "Rils" },
  { term: "Startup", spoken: "Startap" },
  { term: "Online", spoken: "Onlayn" },
  { term: "Offline", spoken: "Oflayn" },
  { term: "Wi-Fi", spoken: "Vayfay" },
  { term: "Bluetooth", spoken: "Blutut" },
  { term: "PDF", spoken: "Pi Di Ef" },
  { term: "AI", spoken: "Yapay Zeka" },
];

export function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// ---- Spoken-Text Normalizer ----
const TR_O = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const TR_T = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];
const TR_S = ["", "bin", "milyon", "milyar"];
const TR_M = ["", "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const EN_O = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const EN_T = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const EN_S = ["", "thousand", "million", "billion"];
const EN_M = ["", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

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
export function detectLang(text) {
  if (/[\u3040-\u30ff]/.test(text)) return "ja";
  if (/[\u4e00-\u9fff]/.test(text)) return "zh";
  if (/[\u0600-\u06ff]/.test(text)) return "ar";
  if (/[çğıİöşüÇĞÖŞÜ₺]/.test(text)) return "tr";
  return "en";
}

export function normalizeText(input, forcedLang = "auto", lexiconList = []) {
  const lang = forcedLang && forcedLang !== "auto" ? forcedLang : detectLang(input);
  const cues = [];
  let text = input.replace(/<emphasis\b[^>]*>([\s\S]*?)<\/emphasis>/gi, "[excited] $1 [/excited]");
  text = text.replace(
    /\[(?:pause(?:\s+\d+(?:\.\d+)?\s*m?s)?|breath|sigh|laugh|iç\s*çekiş|gülme|\/?(?:whisper|excited|calm|fısıldayarak|heyecanlı|sakin))\]|<break\b(?:\s+time\s*=\s*["'](\d+(?:\.\d+)?)\s*(ms|s)["'])?[^>]*\/?>/gi,
    (m, num, unit) => {
      const idx = cues.length;
      if (m.startsWith("<")) cues.push(num && unit ? `[pause ${num}${unit.toLowerCase()}]` : "[pause]");
      else {
        const l = m.toLowerCase().replace(/\s+/g, " ");
        cues.push(
          l === "[iç çekiş]" ? "[sigh]"
          : l === "[gülme]" ? "[laugh]"
          : l === "[fısıldayarak]" ? "[whisper]"
          : l === "[/fısıldayarak]" ? "[/whisper]"
          : l === "[heyecanlı]" ? "[excited]"
          : l === "[/heyecanlı]" ? "[/excited]"
          : l,
        );
      }
      return `\uE000CUE_${idx}\uE001`;
    },
  );
  text = text.replace(/(\*\*|__|~~)(.*?)\1/g, "$2").replace(/`([^`]+)`/g, "$1").replace(/<\/?[a-z][^>]*>/gi, " ");

  function expandNums(seg) {
    const sp = lang === "tr" ? numTr : numEn;
    const months = lang === "tr" ? TR_M : EN_M;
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
  for (const item of [...lexiconList].sort((a, b) => b.term.length - a.term.length)) {
    if (!item.term?.trim() || !item.spoken?.trim()) continue;
    const isAcr = /^[A-ZÇĞİÖŞÜ0-9]{2,}$/.test(item.term);
    const esc = item.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(?<![\\p{L}\\p{N}_])${esc}(?![\\p{L}\\p{N}_])`, isAcr ? "gu" : "giu");
    text = text.replace(re, () => { lexApplied++; return item.spoken; });
  }

  cues.forEach((c, i) => { text = text.replace(`\uE000CUE_${i}\uE001`, ` ${c} `); });
  text = text.replace(/[ \t]+/g, " ").trim();

  const rawParts = text
    .split(/(\[pause[^\]]*\]|\[breath\]|\[sigh\]|\[laugh\]|\[\/?(?:whisper|excited|calm)\]|(?<=[.!?。])\s+)/i)
    .map((s) => s.trim())
    .filter(Boolean);
  const chunks = [];
  let style = "neutral";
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
    if (sm) { style = sm[1] ? "neutral" : sm[2].toLowerCase(); continue; }
    chunks.push({ kind: "speech", ms: part.endsWith("?") || part.endsWith("!") ? 340 : 280, text: part, style });
  }
  return { lang, normalized: text, chunks, lexApplied };
}

// ---- DSP v2 (Biquad + De-Esser + Booth Ambience + Compressor + WSOLA + LUFS Limiter) ----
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
export function applyEdgeFades(s, sr, ms = 10) {
  const o = new Float32Array(s);
  const n = Math.min(Math.floor(o.length / 2), Math.max(1, Math.round((ms / 1000) * sr)));
  for (let i = 0; i < n; i++) {
    const g = 0.5 * (1 - Math.cos((Math.PI * i) / n));
    o[i] *= g; o[o.length - 1 - i] *= g;
  }
  return o;
}
export function genPinkNoise(n, sr, levelDb, seed) {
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
  let s = applyBiquad(genPinkNoise(n, sr, -46, seed), designBiquad("highpass", sr, 420, 0.707));
  s = applyBiquad(s, designBiquad("lowpass", sr, 2600, 0.707));
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1);
    const e = t < 0.38 ? Math.sin((t / 0.38) * (Math.PI / 2)) : Math.cos(((t - 0.38) / 0.62) * (Math.PI / 2));
    s[i] *= e * e;
  }
  return s;
}
function genSigh(n, sr, seed) {
  let s = applyBiquad(genPinkNoise(n, sr, -43, seed), designBiquad("highpass", sr, 280, 0.707));
  s = applyBiquad(s, designBiquad("lowpass", sr, 1750, 0.707));
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1);
    const e = t < 0.22 ? Math.sin((t / 0.22) * (Math.PI / 2)) : Math.pow(Math.cos(((t - 0.22) / 0.78) * (Math.PI / 2)), 1.6);
    s[i] *= e;
  }
  return s;
}
function applyExpressive(pcm, sr, style) {
  if (!style || style === "neutral" || pcm.length === 0) return pcm;
  if (style === "whisper") {
    let b = applyBiquad(applyBiquad(pcm, designBiquad("highpass", sr, 260, 0.707)), designBiquad("lowpass", sr, 4600, 0.707));
    const bed = genPinkNoise(b.length, sr, -38, 0x574849);
    for (let i = 0; i < b.length; i++) b[i] = b[i] * 0.62 + bed[i] * Math.min(1, Math.abs(b[i]) * 5.5);
    return b;
  }
  if (style === "excited") return applyBiquad(pcm, designBiquad("peaking", sr, 2600, 1.0, 2.0));
  return applyBiquad(pcm, designBiquad("lowpass", sr, 5800, 0.707));
}
export function timeStretchWsola(samples, sr, rate) {
  const r = Math.max(0.55, Math.min(1.85, rate));
  if (samples.length < 512 || Math.abs(r - 1) < 0.02) return new Float32Array(samples);
  const win = Math.max(256, Math.round(0.028 * sr));
  const synHop = Math.floor(win / 2);
  const anaHop = Math.max(16, Math.round(synHop * r));
  const search = Math.max(16, Math.round(0.008 * sr));
  const hann = new Float32Array(win);
  for (let i = 0; i < win; i++) hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (win - 1)));
  const outLen = Math.max(win, Math.round(samples.length / r));
  const out = new Float32Array(outLen);
  const norm = new Float32Array(outLen);
  let inPos = 0, outPos = 0;
  while (outPos + win <= outLen && inPos < samples.length) {
    let best = 0;
    if (outPos > 0) {
      let bestC = -Infinity;
      const minD = Math.max(-search, -inPos), maxD = Math.min(search, samples.length - win - inPos);
      for (let d = minD; d <= maxD; d += 4) {
        let c = 0;
        for (let k = 0; k < synHop; k += 4) c += out[outPos + k] * samples[inPos + d + k];
        if (c > bestC) { bestC = c; best = d; }
      }
    }
    const src = Math.max(0, Math.min(samples.length - 1, inPos + best));
    for (let i = 0; i < win; i++) {
      out[outPos + i] += (samples[src + i] || 0) * hann[i];
      norm[outPos + i] += hann[i];
    }
    inPos += anaHop; outPos += synHop;
  }
  for (let i = 0; i < outLen; i++) if (norm[i] > 1e-4) out[i] /= norm[i];
  return out;
}
export function crossfadeJoinClient(a, b, sr, fadeMs = 14) {
  if (!a.length) return new Float32Array(b);
  if (!b.length) return new Float32Array(a);
  const fade = Math.min(Math.floor(a.length / 2), Math.floor(b.length / 2), Math.max(1, Math.round((fadeMs / 1000) * sr)));
  if (fade <= 1) {
    const out = new Float32Array(a.length + b.length);
    out.set(a, 0); out.set(b, a.length);
    return out;
  }
  const out = new Float32Array(a.length + b.length - fade);
  out.set(a.subarray(0, a.length - fade), 0);
  const base = a.length - fade;
  for (let i = 0; i < fade; i++) {
    const t = i / fade;
    out[base + i] = a[base + i] * Math.cos(t * Math.PI * 0.5) + b[i] * Math.sin(t * Math.PI * 0.5);
  }
  out.set(b.subarray(fade), a.length);
  return out;
}
export function enhanceBandwidthAirClient(samples, sr, amount = 0.08) {
  if (!samples.length || sr < 22000 || amount <= 0) return samples;
  const mh = applyBiquad(applyBiquad(samples, designBiquad("highpass", sr, 3200, 0.707)), designBiquad("lowpass", sr, Math.min(6800, sr * 0.42), 0.707));
  const exc = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) exc[i] = Math.tanh(mh[i] * 2.4) - mh[i] * 0.7;
  const air = applyBiquad(exc, designBiquad("highpass", sr, Math.min(7200, sr * 0.34), 0.707));
  const out = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) out[i] = samples[i] + air[i] * amount;
  return out;
}
export function stitchSegments(segments, sr, useRoomTone) {
  const pieces = [], cues = [];
  let total = 0;
  segments.forEach((seg, i) => {
    if (seg.pcm.length > 0) {
      const startSec = total / sr;
      const f = applyEdgeFades(applyExpressive(seg.pcm, sr, seg.style), sr, 10);
      pieces.push(f); total += f.length;
      if (seg.text) cues.push({ index: cues.length + 1, speaker: seg.speaker, text: seg.text, startSec, endSec: total / sr });
    }
    if (seg.pauseMs > 0) {
      const n = Math.round((seg.pauseMs / 1000) * sr);
      const gap = !useRoomTone
        ? new Float32Array(n)
        : seg.kind === "breath" ? genBreath(n, sr, 0x425200 + i * 71)
        : seg.kind === "sigh" ? genSigh(n, sr, 0x534900 + i * 73)
        : applyEdgeFades(genPinkNoise(n, sr, -62, 0x564f58 + i * 97), sr, Math.min(24, seg.pauseMs / 3));
      pieces.push(gap); total += gap.length;
    }
  });
  if (pieces.length === 0) return { pcm: new Float32Array(0), cues };
  let pcm = pieces[0];
  for (let i = 1; i < pieces.length; i++) {
    pcm = crossfadeJoinClient(pcm, pieces[i], sr, 12);
  }
  return { pcm, cues };
}
export function masterPcm(samples, sr, profile = "warm") {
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
    buf = applyBiquad(buf, designBiquad("peaking", sr, 3500, 1.3, -1.6));
    buf = applyBiquad(buf, designBiquad("peaking", sr, 6600, 1.7, -3.2));
  } else {
    buf = applyBiquad(buf, designBiquad("peaking", sr, 170, 0.9, 1.3));
    buf = applyBiquad(buf, designBiquad("peaking", sr, 2800, 1.1, 1.5));
    buf = applyBiquad(buf, designBiquad("peaking", sr, 7200, 2.1, -2.0));
  }
  // Dynamic De-Esser (5.4-8.8 kHz)
  if (sr >= 16000) {
    const sib = applyBiquad(applyBiquad(buf, designBiquad("highpass", sr, 5400, 0.9)), designBiquad("lowpass", sr, Math.min(8800, sr * 0.42), 0.9));
    const aD = Math.exp(-1 / Math.max(1, 0.002 * sr)), rD = Math.exp(-1 / Math.max(1, 0.045 * sr));
    let eD = 0;
    for (let i = 0; i < buf.length; i++) {
      const s = sib[i], a = Math.abs(s);
      eD = a > eD ? aD * eD + (1 - aD) * a : rD * eD + (1 - rD) * a;
      const db = eD > 1e-7 ? 20 * Math.log10(eD) : -140;
      const red = db > -24 ? Math.max(-4.5, -(db + 24) * 0.65) : 0;
      buf[i] -= s * (1 - Math.pow(10, red / 20));
    }
  }
  // 2.4:1 RMS Vocal Compressor
  const att = Math.exp(-1 / Math.max(1, 0.012 * sr)), rel = Math.exp(-1 / Math.max(1, 0.095 * sr));
  let env = 0;
  for (let i = 0; i < buf.length; i++) {
    const a = Math.abs(buf[i]);
    env = a > env ? att * env + (1 - att) * a : rel * env + (1 - rel) * a;
    const db = env > 1e-7 ? 20 * Math.log10(env) : -140;
    buf[i] *= Math.pow(10, ((db > -20 ? (db + 20) * (1 / 2.4 - 1) : 0) + 1.2) / 20);
  }
  // Treated vocal booth early reflections
  if (profile === "warm" || profile === "intimate") {
    const wg = Math.pow(10, (profile === "intimate" ? -23 : -26) / 20);
    const taps = [[0.0058, 0.34], [0.0092, -0.28], [0.0127, 0.23], [0.0163, -0.19], [0.0191, 0.14], [0.0226, -0.11]]
      .map(([sec, g]) => [Math.max(1, Math.round(sec * sr)), g]);
    const wet = new Float32Array(buf.length);
    for (let i = 0; i < buf.length; i++) {
      let s = 0;
      for (let t = 0; t < taps.length; t++) if (i >= taps[t][0]) s += buf[i - taps[t][0]] * taps[t][1];
      wet[i] = s;
    }
    const damped = applyBiquad(wet, designBiquad("lowpass", sr, 3800, 0.707));
    for (let i = 0; i < buf.length; i++) buf[i] += damped[i] * wg;
  }
  // K-weighted LUFS -> -16.0 LUFS + -1.0 dBTP limiter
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

// ---- Encoders: WAV, Stereo WAV, SRT, Visemes ----
export function encodeWav(samples, sampleRate) {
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
export function encodeStereoWav(left, right, sampleRate) {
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
function fmtSrtTime(sec) {
  const msTotal = Math.max(0, Math.round(sec * 1000));
  const ms = msTotal % 1000, sT = Math.floor(msTotal / 1000), s = sT % 60, mT = Math.floor(sT / 60), m = mT % 60, h = Math.floor(mT / 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}
export function buildSrt(cues) {
  return cues.map((c, i) => `${i + 1}\n${fmtSrtTime(c.startSec)} --> ${fmtSrtTime(c.endSec)}\n${c.speaker ? c.speaker + ": " : ""}${c.text}`).join("\n\n") + "\n";
}
export function parseSrtClient(input) {
  const clean = input.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/^WEBVTT[^\n]*\n+/i, "");
  const toSec = (t) => {
    const m = t.trim().match(/(?:(\d{1,2}):)?(\d{2}):(\d{2})[,.](\d{1,3})/);
    return m ? Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4].padEnd(3, "0")) / 1000 : 0;
  };
  const cues = [];
  for (const blk of clean.split(/\n{2,}/)) {
    const lines = blk.split("\n").map((l) => l.trim()).filter(Boolean);
    const ti = lines.findIndex((l) => l.includes("-->"));
    if (ti < 0) continue;
    const [a, b] = lines[ti].split("-->");
    const startSec = toSec(a), endSec = Math.max(startSec + 0.15, toSec((b || "").trim().split(/\s+/)[0] || ""));
    const text = lines.slice(ti + 1).join(" ").replace(/<[^>]+>/g, "").trim();
    if (text) cues.push({ index: cues.length + 1, startSec, endSec, text });
  }
  return cues.sort((x, y) => x.startSec - y.startSec);
}
export function buildVisemesClient(text, pcm, sr) {
  const lower = text.toLocaleLowerCase("tr-TR");
  const seq = [];
  for (const ch of lower) {
    if (/[aâ]/.test(ch)) seq.push("aa");
    else if (/[e]/.test(ch)) seq.push("E");
    else if (/[iıîy]/.test(ch)) seq.push("I");
    else if (/[oö]/.test(ch)) seq.push("O");
    else if (/[uüw]/.test(ch)) seq.push("U");
    else if (/[pbm]/.test(ch)) seq.push("PP");
    else if (/[fv]/.test(ch)) seq.push("FF");
    else if (/[çşcj]/.test(ch)) seq.push("CH");
    else if (/[sz]/.test(ch)) seq.push("SS");
  }
  const shapes = seq.length ? seq : ["sil"];
  const dur = pcm.length / Math.max(1, sr);
  const fps = 30, total = Math.max(1, Math.ceil(dur * fps));
  const frames = [];
  for (let f = 0; f < total; f++) {
    const t = f / fps;
    const s0 = Math.floor(t * sr), s1 = Math.min(pcm.length, Math.ceil((t + 1 / fps) * sr));
    let sum = 0; for (let i = s0; i < s1; i++) sum += pcm[i] * pcm[i];
    const rms = Math.sqrt(sum / Math.max(1, s1 - s0));
    const viseme = rms < 0.008 ? "sil" : shapes[Math.min(shapes.length - 1, Math.floor((t / Math.max(0.05, dur)) * shapes.length))];
    frames.push({ timeSec: Number(t.toFixed(3)), viseme, openness: Number(Math.min(1, rms * 5.2).toFixed(3)) });
  }
  return { fps, durationSec: Number(dur.toFixed(3)), frames };
}

// ---- Neural Engine Singletons (Zerre-TR 24kHz, Kikiri Kokoro-TR 24kHz, Pocket TTS Cloning, Kokoro-82M, Piper WASM) ----
let audioCtx = null;
let kokoroInstance = null;
let kokoroMod = null;
let kokoroDevice = "";
let piperMod = null;
let ortMod = null;
let zerreState = null; // { session, config, symbols }
let kikiriState = null; // { session, vocab, voice, inputKey, sampleRate }
let pocketWorker = null;
const styleCache = new Map();

const ORT_CDN = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";
const MODEL_CACHE_NAME = "voxloom-neural-onnx-v1";

// ---- Pure-JS Turkish IPA & Morphological Stress Phonemizer (Powers Zerre-TR & Kikiri Kokoro-TR) ----
const TR_VOWELS = new Set(["a", "e", "i", "o", "u", "y", "ø", "œ", "ɯ"]);
const TR_BACK = new Set(["a", "ı", "o", "u"]);
const TR_FRONT = new Set(["e", "i", "ö", "ü"]);
const TR_BASE_IPA = {
  a: "a", â: "aː", b: "b", c: "dʒ", ç: "tʃ", d: "d", e: "e", f: "f",
  g: "g", h: "h", ı: "ɯ", i: "i", î: "iː", j: "ʒ", k: "k", l: "l",
  m: "m", n: "n", o: "o", ö: "œ", p: "p", r: "ɾ", s: "s", ş: "ʃ",
  t: "t", u: "u", û: "uː", ü: "y", v: "v", y: "j", z: "z", w: "v", q: "k",
};
const TR_IRREGULAR_STRESS = {
  nasıl: 0, neden: 0, niçin: 0, niye: 0, nerede: 0, nereye: 0, nereden: 0,
  hangi: 0, acaba: 0, belki: 0, şimdi: 0, hemen: 0, artık: 0, zaten: 0,
  sadece: 0, yalnız: 0, bütün: 0, sonra: 0, önce: 0, ancak: 0, fakat: 0,
  ama: 0, çünkü: 0, sanki: 0, yoksa: 0, hatta: 0, tekrar: 0, beraber: 1,
  birlikte: 1, elbette: 1, gerçekten: 0, özellikle: 1, mutlaka: 0,
  türkiye: 0, istanbul: 1, ankara: 0, izmir: 0, antalya: 1, bursa: 0,
  avrupa: 1, azerbaycan: 2, bakü: 0,
  de: -1, da: -1, ki: -1, mı: -1, mi: -1, mu: -1, mü: -1,
  mısın: -1, misin: -1, musun: -1, müsün: -1, ve: -1, ile: -1,
};
const TR_PRESTRESS_SFX = [
  "miyorum", "mıyorum", "muyorum", "müyorum", "miyorsun", "mıyorsun",
  "miyor", "mıyor", "muyor", "müyor", "medim", "madım", "medi", "madı",
  "meyecek", "mayacak", "mez", "maz", "meden", "madan", "ken", "iken",
  "dır", "dir", "dur", "dür", "tır", "tir", "tur", "tür",
];

function phonemizeTrWord(raw) {
  const word = raw.toLocaleLowerCase("tr-TR").replace(/['’]/g, "");
  const phones = [], stress = [];
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    if (ch === "ğ") {
      if (phones.length && TR_VOWELS.has(phones[phones.length - 1].replace("ː", "")) && !phones[phones.length - 1].endsWith("ː")) {
        phones[phones.length - 1] += "ː";
      }
      continue;
    }
    if (ch === "x") { phones.push("k", "s"); stress.push(0, 0); continue; }
    const mapped = TR_BASE_IPA[ch];
    if (!mapped) continue;
    const prev = word[i - 1] || "", next = word[i + 1] || "";
    const front = TR_FRONT.has(next) || (i === word.length - 1 && TR_FRONT.has(prev));
    const back = TR_BACK.has(prev) || TR_BACK.has(next);
    let ph = mapped;
    if (ch === "k" && front) ph = "c";
    else if (ch === "g" && front) ph = "ɟ";
    else if (ch === "l" && back && !TR_FRONT.has(next)) ph = "ɫ";
    else if (ch === "n" && (next === "k" || next === "g")) ph = "ŋ";
    phones.push(ph);
    stress.push(0);
  }
  const vpos = [];
  for (let i = 0; i < phones.length; i++) if (TR_VOWELS.has(phones[i].replace("ː", ""))) vpos.push(i);
  if (vpos.length > 0) {
    let tgt = vpos.length - 1;
    if (word in TR_IRREGULAR_STRESS) tgt = TR_IRREGULAR_STRESS[word];
    else if (vpos.length >= 2) {
      for (const sfx of TR_PRESTRESS_SFX) {
        if (word.length > sfx.length + 1 && word.endsWith(sfx)) {
          const stemV = (word.slice(0, word.length - sfx.length).match(/[aeıioöuüâîû]/g) || []).length;
          if (stemV >= 1) { tgt = Math.min(vpos.length - 1, stemV - 1); break; }
        }
      }
    }
    if (tgt >= 0) stress[vpos[Math.min(vpos.length - 1, Math.max(0, tgt))]] = 1;
  }
  return { phones, stress };
}

function phonemizeTrForZerre(text, symbols) {
  const idx = new Map(symbols.map((s, i) => [s, i]));
  const ids = [], stress = [];
  const push = (sym, lv) => { const id = idx.get(sym); if (id !== undefined) { ids.push(id); stress.push(lv || 0); } };
  push("<bos>", 0);
  let lastWord = false;
  for (const tok of text.match(/[\p{L}]+|[.,!?;:—…]/gu) || []) {
    if (/^[\p{L}]+$/u.test(tok)) {
      if (lastWord) push("<sp>", 0);
      const w = phonemizeTrWord(tok);
      w.phones.forEach((p, k) => push(p, w.stress[k]));
      lastWord = true;
    } else {
      push(tok, 0);
      lastWord = false;
    }
  }
  push("<eos>", 0);
  return { ids, stress };
}

function phonemizeTrForKikiri(text) {
  const parts = [];
  for (const tok of text.match(/[\p{L}]+|[.,!?;:—…"()]/gu) || []) {
    if (/^[\p{L}]+$/u.test(tok)) {
      const w = phonemizeTrWord(tok);
      let ipa = "";
      for (let i = 0; i < w.phones.length; i++) {
        let p = w.phones[i];
        if (p === "ɫ") p = "l";
        else if (p === "g") p = "ɡ";
        else if (p === "tʃ") p = "ʧ";
        else if (p === "dʒ") p = "ʤ";
        else if (p === "œ") p = "ø";
        else if (p === "œː") p = "øː";
        if (w.stress[i] === 1) ipa += "ˈ";
        ipa += p;
      }
      if (parts.length > 0) parts.push(" ");
      parts.push(ipa);
    } else {
      parts.push(tok);
    }
  }
  return parts.join("").replace(/\s+/g, " ").trim();
}

async function fetchCachedModelBytes(url, label, onStatus) {
  let cache = null;
  try { if (typeof caches !== "undefined") cache = await caches.open(MODEL_CACHE_NAME); } catch {}
  if (cache) {
    const hit = await cache.match(url);
    if (hit) return new Uint8Array(await hit.arrayBuffer());
  }
  onStatus?.(`Downloading ${label} (cached in browser)...`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  const total = Number(res.headers.get("content-length")) || 0;
  let bytes;
  if (res.body && total > 0) {
    const reader = res.body.getReader();
    const chunks = [];
    let got = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      const pct = Math.min(100, Math.round((got / total) * 100));
      onStatus?.(`Downloading ${label} (${pct}%, cached locally)...`);
    }
    bytes = new Uint8Array(got);
    let off = 0;
    for (const c of chunks) { bytes.set(c, off); off += c.length; }
  } else {
    bytes = new Uint8Array(await res.arrayBuffer());
  }
  if (cache) {
    try { await cache.put(url, new Response(bytes, { headers: { "Content-Type": "application/octet-stream" } })); } catch {}
  }
  return bytes;
}

async function ensureOrt(onStatus) {
  if (ortMod) return ortMod;
  onStatus?.("Loading ONNX Runtime Web...");
  const mod = await import(`${ORT_CDN}ort.min.mjs`);
  const ort = mod.default || mod;
  ort.env.wasm.wasmPaths = ORT_CDN;
  ort.env.wasm.numThreads = 1;
  ortMod = ort;
  return ort;
}

export async function ensureZerre(onStatus) {
  if (zerreState) return zerreState;
  const ort = await ensureOrt(onStatus);
  const base = "https://huggingface.co/erkint/zerre-tts/resolve/main/onnx/";
  const cfgBytes = await fetchCachedModelBytes(`${base}model.json`, "Zerre-TR config", onStatus);
  const config = JSON.parse(new TextDecoder().decode(cfgBytes));
  const modelBytes = await fetchCachedModelBytes(`${base}model-int8.onnx`, "Zerre-TR 24kHz ONNX (8.5 MB)", onStatus);
  onStatus?.("Initializing Zerre-TR 24kHz neural engine...");
  const session = await ort.InferenceSession.create(modelBytes, { executionProviders: ["wasm"] });
  zerreState = { ort, session, config, symbols: config.symbols };
  return zerreState;
}

export async function ensureKikiri(onStatus) {
  if (kikiriState) return kikiriState;
  const ort = await ensureOrt(onStatus);
  const base = "https://huggingface.co/duxx/kikiri_turkish_nisanONNX/resolve/main/";
  const tokBytes = await fetchCachedModelBytes(`${base}tokenizer.json`, "Kikiri Kokoro-TR tokenizer", onStatus);
  const tokJson = JSON.parse(new TextDecoder().decode(tokBytes));
  const vocab = tokJson.model?.vocab || {};
  const voiceBytes = await fetchCachedModelBytes(`${base}voices/tf_nisan.bin`, "Nisan Kumru voice style (510 KB)", onStatus);
  const voice = new Float32Array(voiceBytes.buffer, voiceBytes.byteOffset, voiceBytes.byteLength / 4);
  const modelBytes = await fetchCachedModelBytes(`${base}onnx/model.onnx`, "Kikiri Kokoro-82M Turkish ONNX (317 MB, cached once)", onStatus);
  let useWebGpu = false;
  try { if (navigator.gpu) useWebGpu = Boolean(await navigator.gpu.requestAdapter()); } catch {}
  onStatus?.(`Initializing Kikiri Kokoro-82M Turkish (${useWebGpu ? "WebGPU" : "WASM"})...`);
  let session;
  try {
    session = await ort.InferenceSession.create(modelBytes, { executionProviders: useWebGpu ? ["webgpu", "wasm"] : ["wasm"] });
  } catch {
    session = await ort.InferenceSession.create(modelBytes, { executionProviders: ["wasm"] });
  }
  const inputKey = session.inputNames.includes("input_ids") ? "input_ids" : session.inputNames[0];
  kikiriState = { ort, session, vocab, voice, inputKey, sampleRate: 24000 };
  return kikiriState;
}

export function resampleLinear(samples, srcRate, dstRate) {
  if (srcRate === dstRate || !samples.length) return new Float32Array(samples);
  const ratio = srcRate / dstRate;
  const outLen = Math.max(1, Math.round(samples.length / ratio));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const i0 = Math.floor(pos);
    const i1 = Math.min(samples.length - 1, i0 + 1);
    const f = pos - i0;
    out[i] = samples[i0] * (1 - f) + samples[i1] * f;
  }
  return out;
}

export function synthesizePocketClone(text, refPcm24k, onStatus) {
  return new Promise((resolve, reject) => {
    if (!pocketWorker) {
      pocketWorker = new Worker(new URL("./pocket-worker.js", import.meta.url));
    }
    const reqId = `pk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const onMsg = (ev) => {
      const msg = ev.data || {};
      if (msg.type === "status") { onStatus?.(msg.message); return; }
      if (msg.id !== reqId) return;
      pocketWorker.removeEventListener("message", onMsg);
      if (msg.type === "error") reject(new Error(msg.message || "Pocket TTS clone error"));
      else if (msg.type === "done") resolve({ pcm: msg.pcm, sampleRate: msg.sampleRate || 24000 });
    };
    pocketWorker.addEventListener("message", onMsg);
    const copy = refPcm24k ? new Float32Array(refPcm24k) : null;
    pocketWorker.postMessage(
      { id: reqId, type: "clone_speak", text, audio: copy },
      copy ? [copy.buffer] : [],
    );
  });
}

export function getAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}
export async function ensureKokoro(onStatus) {
  if (kokoroInstance) return { tts: kokoroInstance, mod: kokoroMod, label: kokoroDevice };
  let useWebGpu = false;
  try { if (navigator.gpu) useWebGpu = Boolean(await navigator.gpu.requestAdapter()); } catch {}
  const device = useWebGpu ? "webgpu" : "wasm";
  const dtype = useWebGpu ? "fp32" : "q8";
  kokoroDevice = `${device.toUpperCase()} ${dtype}`;
  onStatus?.(`Loading Kokoro-82M Apache-2.0 (${kokoroDevice}, cached in browser)...`);
  kokoroMod = await import("https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm");
  kokoroInstance = await kokoroMod.KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype, device });
  return { tts: kokoroInstance, mod: kokoroMod, label: kokoroDevice };
}
export async function ensurePiper(piperId, label, onStatus) {
  if (!piperMod) {
    onStatus?.(`Loading Piper ONNX WASM engine for ${label}...`);
    piperMod = await import("https://cdn.jsdelivr.net/npm/@mintplex-labs/piper-tts-web@1.0.5/+esm");
  }
  if (piperMod.TtsSession._instance && piperMod.TtsSession._instance.voiceId !== piperId) {
    piperMod.TtsSession._instance = null;
  }
  onStatus?.(`Initializing ${label} ONNX model (cached in browser OPFS)...`);
  return await piperMod.TtsSession.create({
    voiceId: piperId,
    wasmPaths: {
      onnxWasm: "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/",
      piperData: "https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.data",
      piperWasm: "https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.wasm",
    },
    progress: (p) => {
      if (p && p.total > 10000) {
        const pct = Math.min(100, Math.round((p.loaded / p.total) * 100));
        onStatus?.(`Downloading ${piperId} ONNX model (${pct}%, cached in OPFS)...`);
      }
    },
  });
}
export async function loadKokoroStyleBin(voiceId) {
  if (styleCache.has(voiceId)) return styleCache.get(voiceId);
  const res = await fetch(`https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/${voiceId}.bin`);
  if (!res.ok) throw new Error(`HTTP ${res.status} loading ${voiceId}.bin`);
  const arr = new Float32Array(await res.arrayBuffer());
  styleCache.set(voiceId, arr);
  return arr;
}
export async function synthesizeVoicePcm(text, voiceObj, speed = 1.0, onStatus, style = "neutral") {
  if (voiceObj.engine === "zerre-tr") {
    const { ort, session, config, symbols } = await ensureZerre(onStatus);
    const ph = phonemizeTrForZerre(text, symbols);
    if (ph.ids.length < 3) return { pcm: new Float32Array(0), sampleRate: config.sample_rate || 24000 };
    const maxTok = config.max_tokens || 512;
    const ids = ph.ids.slice(0, maxTok);
    const stress = ph.stress.slice(0, maxTok);
    // Neural pitch & expressiveness dynamics straight into Zerre's acoustic model
    let pitchShift = 0.0;
    let pitchRange = 1.04;
    if (style === "excited" || text.trim().endsWith("!")) { pitchShift = 0.06; pitchRange = 1.18; }
    else if (text.trim().endsWith("?")) { pitchShift = 0.04; pitchRange = 1.14; }
    else if (style === "calm" || style === "whisper") { pitchShift = -0.05; pitchRange = 0.86; }
    const out = await session.run({
      tokens: new ort.Tensor("int64", BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
      stress: new ort.Tensor("int64", BigInt64Array.from(stress.map(BigInt)), [1, stress.length]),
      voice: new ort.Tensor("int64", BigInt64Array.from([BigInt(voiceObj.zerreVoiceIdx || 0)]), [1]),
      speed: new ort.Tensor("float32", Float32Array.from([speed]), [1]),
      pitch_shift: new ort.Tensor("float32", Float32Array.from([pitchShift]), [1]),
      pitch_range: new ort.Tensor("float32", Float32Array.from([pitchRange]), [1]),
    });
    return { pcm: new Float32Array(out.audio.data), sampleRate: config.sample_rate || 24000 };
  }
  if (voiceObj.engine === "kikiri-tr") {
    const { ort, session, vocab, voice, inputKey, sampleRate } = await ensureKikiri(onStatus);
    const ipa = phonemizeTrForKikiri(text);
    const rawIds = [];
    for (const ch of ipa) {
      const id = vocab[ch];
      if (id !== undefined) rawIds.push(id);
    }
    const clipped = rawIds.slice(0, 508);
    if (!clipped.length) return { pcm: new Float32Array(0), sampleRate };
    const inputIds = [0, ...clipped, 0];
    const row = Math.min(clipped.length, Math.floor(voice.length / 256) - 1);
    const styleVec = voice.slice(row * 256, row * 256 + 256);
    const feeds = {
      [inputKey]: new ort.Tensor("int64", BigInt64Array.from(inputIds.map(BigInt)), [1, inputIds.length]),
      style: new ort.Tensor("float32", styleVec, [1, 256]),
      speed: new ort.Tensor("float32", Float32Array.from([speed]), [1]),
    };
    const out = await session.run(feeds);
    const audioTensor = out.waveform || out[session.outputNames[0]];
    return { pcm: new Float32Array(audioTensor.data), sampleRate };
  }
  if (voiceObj.engine === "piper-web") {
    const session = await ensurePiper(voiceObj.piperId, voiceObj.name, onStatus);
    const ctx = getAudioCtx();
    const blob = await session.predict(text);
    const dec = await ctx.decodeAudioData(await blob.arrayBuffer());
    const raw = new Float32Array(dec.getChannelData(0));
    return { pcm: enhanceBandwidthAirClient(raw, dec.sampleRate, 0.08), sampleRate: dec.sampleRate };
  }
  const { tts } = await ensureKokoro(onStatus);
  const out = await tts.generate(text, { voice: voiceObj.id, speed });
  return { pcm: new Float32Array(out.audio), sampleRate: out.sampling_rate };
}

// ---- Breathing Idle + Live Oscilloscope & SVG Lip-Sync Aperture ----
export function createAcousticMonitor(canvas, mouthPath, visemeCodeEl, vuBar) {
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let mode = "wave";
  let liveAnalyser = null;
  let liveVisemes = null;
  let liveStartSec = 0;
  let pointerX = 0.5;
  let rafId = 0;
  let t = 0;

  window.addEventListener("pointermove", (e) => {
    pointerX = Math.max(0.1, Math.min(0.9, e.clientX / Math.max(1, window.innerWidth)));
  }, { passive: true });

  function setMouth(openness, code) {
    if (visemeCodeEl) visemeCodeEl.textContent = code || "IDLE";
    if (!mouthPath) return;
    const h = 3 + openness * 24;
    const w = code === "O" || code === "U" ? 18 : code === "E" || code === "I" ? 36 : 28;
    mouthPath.setAttribute("d", `M ${50 - w} 50 Q 50 ${50 - h} ${50 + w} 50 Q 50 ${50 + h} ${50 - w} 50 Z`);
  }

  function drawFrame() {
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || 440;
    const h = canvas.clientHeight || 76;
    if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
    if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#07090C";
    ctx.fillRect(0, 0, w, h);

    // Subtle calibration grid
    ctx.strokeStyle = "#171C26";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 38) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();

    if (liveAnalyser) {
      const td = new Float32Array(liveAnalyser.fftSize);
      liveAnalyser.getFloatTimeDomainData(td);
      let sum = 0;
      for (let i = 0; i < td.length; i++) sum += td[i] * td[i];
      const rms = Math.sqrt(sum / td.length);
      if (vuBar) vuBar.style.width = `${Math.min(100, Math.max(8, Math.round(rms * 260)))}%`;

      if (mode === "spec") {
        const fd = new Uint8Array(liveAnalyser.frequencyBinCount);
        liveAnalyser.getByteFrequencyData(fd);
        const bars = 32, bw = (w - 12) / bars, step = Math.max(1, Math.floor((fd.length * 0.6) / bars));
        for (let i = 0; i < bars; i++) {
          const val = fd[i * step] / 255;
          const bh = Math.max(3, val * (h - 10));
          ctx.fillStyle = val > 0.7 ? "#FF6238" : "#D64118";
          ctx.fillRect(6 + i * bw + 1.5, h - bh - 4, Math.max(2, bw - 3), bh);
        }
      } else {
        ctx.strokeStyle = "#FF6238";
        ctx.lineWidth = 2;
        ctx.beginPath();
        const step = Math.max(1, Math.floor(td.length / w));
        for (let x = 0; x < w; x++) {
          const y = h / 2 - (td[x * step] || 0) * (h * 0.44);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      if (liveVisemes && audioCtx) {
        const elapsed = audioCtx.currentTime - liveStartSec;
        const idx = Math.min(liveVisemes.frames.length - 1, Math.max(0, Math.floor(elapsed * liveVisemes.fps)));
        const fr = liveVisemes.frames[idx];
        if (fr) setMouth(fr.openness, fr.viseme);
      } else {
        setMouth(Math.min(1, rms * 5), rms > 0.02 ? "aa" : "sil");
      }
    } else {
      // Calm, breathing idle acoustic signal (satisfies living instrument feel; frozen under reduced motion)
      if (!reduced) t += 0.028;
      if (mode === "spec") {
        const bars = 32, bw = (w - 12) / bars;
        for (let i = 0; i < bars; i++) {
          const n = i / (bars - 1);
          const wave = 0.25 + 0.22 * Math.sin(t + i * 0.35) + 0.14 * Math.cos(t * 0.6 + pointerX * 5 + i * 0.2);
          const bh = Math.max(4, Math.sin(Math.PI * n) * wave * (h - 12));
          ctx.fillStyle = "#D64118";
          ctx.fillRect(6 + i * bw + 1.5, h - bh - 4, Math.max(2, bw - 3), bh);
        }
      } else {
        ctx.strokeStyle = "#FF6238";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 2) {
          const n = x / w;
          const env = Math.sin(Math.PI * n);
          const y = h / 2 + Math.sin(n * Math.PI * 10 + t) * env * 13 + Math.sin(n * Math.PI * 22 - t * 1.4 + pointerX * 3) * env * 4;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      setMouth(0.08 + 0.05 * Math.sin(t * 1.2), "READY");
    }

    if (!reduced || liveAnalyser) rafId = requestAnimationFrame(drawFrame);
  }

  drawFrame();
  return {
    setMode(m) { mode = m; if (reduced && !liveAnalyser) drawFrame(); },
    attachLive(analyser, visemes, startSec, onEnded) {
      liveAnalyser = analyser;
      liveVisemes = visemes;
      liveStartSec = startSec;
      if (!rafId) drawFrame();
      return () => {
        liveAnalyser = null;
        liveVisemes = null;
        if (vuBar) vuBar.style.width = "24%";
        setMouth(0.08, "READY");
        onEnded?.();
      };
    },
  };
}

// ---- Browser Shorts / Reels / TikTok Video Clip Exporter (.webm via Canvas + WebAudio + MediaRecorder) ----
export async function exportShortsVideo(samples, sampleRate, cues, voiceLabel, onProgress) {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("MediaRecorder is not supported in this browser.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 1280; // 9:16 vertical Shorts/Reels format
  const ctx2d = canvas.getContext("2d");

  const actx = getAudioCtx();
  if (actx.state === "suspended") await actx.resume();
  const dest = actx.createMediaStreamDestination();
  const buf = actx.createBuffer(1, samples.length, sampleRate);
  buf.getChannelData(0).set(samples);
  const src = actx.createBufferSource();
  src.buffer = buf;
  const analyser = actx.createAnalyser();
  analyser.fftSize = 256;
  src.connect(analyser);
  analyser.connect(dest);

  const stream = new MediaStream([
    ...canvas.captureStream(30).getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);
  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
    ? "video/webm;codecs=vp9,opus"
    : "video/webm";
  const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_500_000 });
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };

  const donePromise = new Promise((resolve) => {
    rec.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
  });

  const freq = new Uint8Array(analyser.frequencyBinCount);
  const startSec = actx.currentTime;
  const totalSec = samples.length / sampleRate;
  let running = true;

  src.onended = () => {
    running = false;
    setTimeout(() => rec.stop(), 180);
  };

  function drawVideoFrame() {
    const elapsed = Math.min(totalSec, actx.currentTime - startSec);
    onProgress?.(Math.min(99, Math.round((elapsed / Math.max(0.1, totalSec)) * 100)));

    ctx2d.fillStyle = "#0B0D11";
    ctx2d.fillRect(0, 0, 720, 1280);

    // Subtle header badge
    ctx2d.fillStyle = "#FF6238";
    ctx2d.beginPath(); ctx2d.arc(64, 90, 8, 0, Math.PI * 2); ctx2d.fill();
    ctx2d.fillStyle = "#F2F4F8";
    ctx2d.font = "700 28px 'Space Grotesk', sans-serif";
    ctx2d.fillText("voxloom studio", 86, 100);
    ctx2d.fillStyle = "#9AA5B8";
    ctx2d.font = "500 20px 'JetBrains Mono', monospace";
    ctx2d.fillText(`${voiceLabel} · -16.0 LUFS`, 64, 138);

    // Live 32-band kinetic spectrum
    analyser.getByteFrequencyData(freq);
    const bars = 32, bw = 600 / bars;
    for (let i = 0; i < bars; i++) {
      const val = freq[i * 2] / 255;
      const bh = Math.max(10, val * 240);
      ctx2d.fillStyle = val > 0.65 ? "#FF6238" : "#D64118";
      ctx2d.fillRect(60 + i * bw + 3, 560 - bh / 2, bw - 6, bh);
    }

    // Active karaoke caption centered
    const activeCue = cues.find((c) => elapsed >= c.startSec && elapsed <= c.endSec + 0.15) || cues[cues.length - 1];
    if (activeCue) {
      ctx2d.fillStyle = "#F2F4F8";
      ctx2d.font = "600 42px 'Space Grotesk', sans-serif";
      const words = activeCue.text.split(/\s+/);
      let line = "", y = 820;
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx2d.measureText(test).width > 590) {
          ctx2d.fillText(line, 64, y);
          line = word; y += 56;
        } else line = test;
      }
      if (line) ctx2d.fillText(line, 64, y);
    }

    // Progress bar & subtle open-source watermark
    ctx2d.fillStyle = "#232938";
    ctx2d.fillRect(64, 1170, 592, 6);
    ctx2d.fillStyle = "#FF6238";
    ctx2d.fillRect(64, 1170, 592 * (elapsed / Math.max(0.1, totalSec)), 6);
    ctx2d.fillStyle = "#7D8799";
    ctx2d.font = "500 18px 'JetBrains Mono', monospace";
    ctx2d.fillText("github.com/musbabaff/voxloom · MIT Open Source", 64, 1218);

    if (running) requestAnimationFrame(drawVideoFrame);
  }

  rec.start(100);
  src.start();
  drawVideoFrame();
  return await donePromise;
}


// ─── v0.9.0 Client-Side DSP v3: Environments, Voice Isolator, Auto-Prosody, SFX, Recipes & Video Dub Muxer ───

export const CLIENT_RECIPES = [
  { id: "gece-radyosu-tr", title: "Gece Radyosu (TR · Zerre 24kHz)", voice: "tr_zerre_a", profile: "intimate", env: "radio", rate: 0.94, prosody: true, text: "İyi geceler... [breath] Saat 23:45, şehrin ışıkları kısılırken stüdyoda yine birlikteyiz." },
  { id: "turkce-kadin-podcast", title: "Türkçe Podcast (TR · Zerre Kadın)", voice: "tr_zerre_b", profile: "warm", env: "booth", rate: 0.98, prosody: true, text: "Merhaba! Bugün GitHub, OpenAI ve yapay zeka ses motorlarının nasıl çalıştığını konuşuyoruz." },
  { id: "nisan-kokoro-belgesel", title: "Kokoro-82M Belgesel (TR · Nisan)", voice: "tr_nisan", profile: "warm", env: "booth", rate: 0.96, prosody: true, text: "1995'te başlayan bu yolculuk, bugün dünyanın dört bir yanında milyonlarca insana ulaşıyor." },
  { id: "haber-spikeri-tr", title: "Haber Spikeri (TR)", voice: "tr_zerre_a", profile: "broadcast", env: "radio", rate: 1.04, prosody: false, text: "Saat 19:00 ana haber bültenine hoş geldiniz. TCMB raporu %85 oranında hızlanma öngörüyor." },
  { id: "shorts-viral-tr", title: "Shorts Hook (TR)", voice: "tr_zerre_b", profile: "broadcast", env: "booth", rate: 1.06, prosody: true, text: "Dur! [pause 200ms] Hala yapay ses API'lerine ayda yüzlerce dolar mı ödüyorsun?" },
  { id: "late-night-fm", title: "Late Night FM (EN)", voice: "am_michael", profile: "intimate", env: "radio", rate: 0.94, prosody: true, text: "You're tuned into midnight frequencies. [breath] Let's slow down and listen closely." },
  { id: "bbc-documentary", title: "British Documentary", voice: "bf_emma", profile: "warm", env: "booth", rate: 0.96, prosody: true, text: "Beneath the surface of the Atlantic, sound travels nearly five times faster than in air." },
  { id: "asmr-whisper", title: "ASMR Whisper", voice: "af_bella", profile: "intimate", env: "asmr", rate: 0.88, prosody: true, text: "[whisper] Take a slow breath in... [breath] everything is calm, quiet, and unhurried. [/whisper]" },
  { id: "radio-dispatch", title: "Walkie-Talkie / Tel", voice: "am_michael", profile: "broadcast", env: "telephone", rate: 1.05, prosody: false, text: "Control to Alpha Seven: carrier signal locked at 14:30. Proceed to sector four." },
  { id: "game-npc-forge", title: "Game NPC / Hall", voice: "bm_george", profile: "intimate", env: "hall", rate: 0.9, prosody: true, text: "The iron remembers every strike. [pause 320ms] Step forward, traveler, and claim your blade." },
];

export function directProsodyClient(input, lang = "tr") {
  let text = String(input || "").trim();
  if (!text) return text;
  text = text.replace(/\.\.\.(?!\s*\[pause)/g, "... [pause 260ms]");
  text = text.replace(/(?<!\d):(?!\d|\s*\[pause)\s+/g, ": [pause 190ms] ");
  text = text.replace(/\(([^()]{8,90})\)/g, (_, inner) => `[pause 140ms] [calm] ${inner.trim()} [/calm] [pause 140ms]`);
  const piv = lang === "tr" || lang === "az"
    ? /([,;.!?]\s+|\]\s+)(ama|fakat|ancak|üstelik|aslında|kısacası)\b/gi
    : /([,;.!?]\s+|\]\s+)(however|actually|meanwhile|suddenly|honestly|finally)\b/gi;
  text = text.replace(piv, (m, sep, w) => (m.includes("[breath]") ? m : `${sep}[breath] ${w}`));
  return text.replace(/\s{2,}/g, " ").trim();
}

export function applyEnvironmentClient(samples, sr, env = "booth") {
  if (!samples || !samples.length || env === "none" || env === "booth") return new Float32Array(samples);
  if (env === "radio") {
    let x = applyBiquad(samples, designBiquad("lowshelf", sr, 130, 0.7, 3.0));
    x = applyBiquad(x, designBiquad("peaking", sr, 3100, 1.1, 2.4));
    const out = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) out[i] = Math.tanh(x[i] * 1.18) / 1.12;
    return out;
  }
  if (env === "telephone") {
    let x = applyBiquad(samples, designBiquad("highpass", sr, 320, 0.85));
    x = applyBiquad(x, designBiquad("lowpass", sr, 3300, 0.85));
    x = applyBiquad(x, designBiquad("peaking", sr, 1650, 1.4, 3.2));
    const out = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) out[i] = Math.tanh(x[i] * 1.35) * 0.86;
    return out;
  }
  if (env === "hall") {
    const taps = [[23, 0.14], [37, 0.12], [59, 0.1], [83, 0.08], [113, 0.06], [149, 0.045]];
    const damped = applyBiquad(samples, designBiquad("lowpass", sr, 3800, 0.7));
    const out = new Float32Array(samples.length);
    for (let i = 0; i < samples.length; i++) {
      let wet = 0;
      for (const [ms, g] of taps) {
        const d = Math.round((ms / 1000) * sr);
        if (i >= d) wet += damped[i - d] * g;
      }
      out[i] = samples[i] * 0.88 + wet;
    }
    return out;
  }
  // asmr
  let x = applyBiquad(samples, designBiquad("lowshelf", sr, 145, 0.75, 3.2));
  return applyBiquad(x, designBiquad("highshelf", sr, 8800, 0.7, 2.8));
}

export function isolateVoiceClient(samples, sr, reductionDb = -28) {
  const floorGain = Math.pow(10, Math.max(-48, Math.min(-6, reductionDb)) / 20);
  let clean = applyBiquad(samples, designBiquad("highpass", sr, 85, 0.85));
  clean = applyBiquad(clean, designBiquad("highpass", sr, 85, 0.85));
  if (sr > 24000) clean = applyBiquad(clean, designBiquad("lowpass", sr, 11500, 0.75));
  const frameLen = Math.max(64, Math.round(sr * 0.015));
  const numFrames = Math.max(1, Math.ceil(clean.length / frameLen));
  const rmsArr = [];
  for (let f = 0; f < numFrames; f++) {
    let s = 0, st = f * frameLen, en = Math.min(clean.length, st + frameLen);
    for (let i = st; i < en; i++) s += clean[i] * clean[i];
    rmsArr.push(Math.sqrt(s / Math.max(1, en - st)));
  }
  const sorted = [...rmsArr].sort((a, b) => a - b);
  const p15 = sorted[Math.floor(sorted.length * 0.15)] || 1e-5;
  const p92 = sorted[Math.floor(sorted.length * 0.92)] || 0.1;
  const openTh = Math.max(p15 * 2.4, p92 * 0.06);
  const closeTh = openTh * 0.45;
  const atk = Math.exp(-1 / Math.max(1, sr * 0.006));
  const rel = Math.exp(-1 / Math.max(1, sr * 0.095));
  const gated = new Float32Array(clean.length);
  let env = floorGain;
  for (let f = 0; f < numFrames; f++) {
    const r = rmsArr[f];
    const tgt = r >= openTh ? 1 : r <= closeTh ? floorGain : floorGain + (1 - floorGain) * Math.pow((r - closeTh) / Math.max(1e-9, openTh - closeTh), 2);
    const st = f * frameLen, en = Math.min(clean.length, st + frameLen);
    for (let i = st; i < en; i++) {
      const c = tgt > env ? atk : rel;
      env = c * env + (1 - c) * tgt;
      gated[i] = clean[i] * env;
    }
  }
  const mastered = masterPcm(gated, sr, "warm");
  return {
    samples: mastered.samples,
    lufs: mastered.lufs,
    peakDb: mastered.peakDb,
    noiseFloorDb: Number((20 * Math.log10(Math.max(1e-6, p15))).toFixed(1)),
  };
}

export function synthesizeSfxClient(name = "whoosh", sr = 24000) {
  let seed = 0x53465800 + name.charCodeAt(0) * 131 + name.length * 17;
  const rng = () => { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return (seed / 0xffffffff) * 2 - 1; };
  if (name === "chime" || name === "notification") {
    const dur = name === "chime" ? 1.15 : 0.52;
    const n = Math.round(sr * dur), out = new Float32Array(n);
    const notes = name === "chime" ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 987.77];
    const step = name === "chime" ? 0.09 : 0.11;
    notes.forEach((f, k) => {
      const st = Math.round(k * step * sr);
      for (let i = st; i < n; i++) {
        const t = (i - st) / sr;
        out[i] += (0.24 * Math.sin(2 * Math.PI * f * t) + 0.08 * Math.sin(4 * Math.PI * f * t)) * Math.exp(-t * (name === "chime" ? 3.8 : 7.5)) * Math.min(1, t / 0.008);
      }
    });
    return applyEdgeFades(out, sr, 10);
  }
  if (name === "applause") {
    const n = Math.round(sr * 1.8), out = new Float32Array(n);
    for (let c = 0; c < 28; c++) {
      const st = Math.round(((rng() + 1) * 0.5) * (n - sr * 0.15));
      const len = Math.round(sr * (0.04 + ((rng() + 1) * 0.03)));
      for (let i = 0; i < len && st + i < n; i++) out[st + i] += rng() * Math.exp(-(i / len) * 6.5) * 0.14;
    }
    return applyEdgeFades(applyBiquad(applyBiquad(out, designBiquad("highpass", sr, 700, 0.7)), designBiquad("lowpass", sr, 4600, 0.7)), sr, 80);
  }
  if (name === "rain") {
    return applyEdgeFades(genPinkNoise(Math.round(sr * 2.5), sr, -18, 0x524149), sr, 120);
  }
  if (name === "typewriter") {
    const n = Math.round(sr * 0.9), out = new Float32Array(n);
    [0.05, 0.17, 0.28, 0.42, 0.53, 0.67, 0.79].forEach((sec) => {
      const st = Math.round(sec * sr), len = Math.round(0.028 * sr);
      for (let i = 0; i < len && st + i < n; i++) {
        const t = i / sr;
        out[st + i] += (rng() * 0.4 + Math.sin(2 * Math.PI * 1900 * t) * 0.25) * Math.exp(-t * 160);
      }
    });
    return applyEdgeFades(out, sr, 10);
  }
  if (name === "heartbeat") {
    const n = Math.round(sr * 1.2), out = new Float32Array(n);
    [0.08, 0.28, 0.72, 0.92].forEach((sec, b) => {
      const st = Math.round(sec * sr), len = Math.round(0.16 * sr), amp = b % 2 === 0 ? 0.62 : 0.42;
      for (let i = 0; i < len && st + i < n; i++) {
        const t = i / sr;
        out[st + i] += Math.sin(2 * Math.PI * Math.max(28, 62 - t * 140) * t) * Math.exp(-t * 24) * amp;
      }
    });
    return applyEdgeFades(out, sr, 12);
  }
  // whoosh default
  const n = Math.round(sr * 0.65), out = new Float32Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const p = i / n;
    lp += (0.04 + 0.42 * Math.sin(Math.PI * p)) * (rng() - lp);
    out[i] = lp * Math.pow(Math.sin(Math.PI * p), 1.6) * 0.55;
  }
  return applyEdgeFades(out, sr, 15);
}

export async function exportDubbedVideo(videoEl, dubbedSamples, sr, onProgress) {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("MediaRecorder is not supported in this browser.");
  }
  const w = Math.min(1280, videoEl.videoWidth || 1280);
  const h = Math.min(720, videoEl.videoHeight || 720);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx2d = canvas.getContext("2d");

  const actx = getAudioCtx();
  if (actx.state === "suspended") await actx.resume();
  const abuf = actx.createBuffer(1, dubbedSamples.length, sr);
  abuf.getChannelData(0).set(dubbedSamples);
  const src = actx.createBufferSource();
  src.buffer = abuf;
  const dest = actx.createMediaStreamDestination();
  src.connect(dest);

  const stream = new MediaStream([
    ...canvas.captureStream(30).getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);
  const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
    ? "video/webm;codecs=vp9,opus"
    : "video/webm";
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_800_000 });
  const chunks = [];
  rec.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
  const done = new Promise((res) => { rec.onstop = () => res(new Blob(chunks, { type: "video/webm" })); });

  const totalSec = dubbedSamples.length / sr;
  let running = true;
  videoEl.muted = true;
  videoEl.currentTime = 0;
  await videoEl.play().catch(() => {});

  const startSec = actx.currentTime;
  src.onended = () => {
    running = false;
    videoEl.pause();
    setTimeout(() => rec.stop(), 160);
  };
  function draw() {
    const el = Math.min(totalSec, actx.currentTime - startSec);
    onProgress?.(Math.min(99, Math.round((el / Math.max(0.1, totalSec)) * 100)));
    ctx2d.fillStyle = "#080A0E";
    ctx2d.fillRect(0, 0, w, h);
    if (videoEl.readyState >= 2) ctx2d.drawImage(videoEl, 0, 0, w, h);
    if (running) requestAnimationFrame(draw);
  }
  rec.start(100);
  src.start();
  draw();
  return await done;
}
