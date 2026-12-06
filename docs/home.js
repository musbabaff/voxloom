import {
  DEFAULT_LEXICON,
  VOICES,
  buildVisemesClient,
  createAcousticMonitor,
  getAudioCtx,
  masterPcm,
  normalizeText,
  stitchSegments,
  synthesizeVoicePcm,
} from "./audio-core.js";

const $ = (s) => document.querySelector(s);

const HOME_SAMPLES = {
  tr: {
    voiceId: "tr_zerre_a",
    text: "Dr. Ayşe 15.03.2026'da saat 14:30'da ₺1.250,50 raporu %85 hızlandırdı. VoxLoom yeni 24 kHz Zerre sinir ağı ve sıcak stüdyo mastering ile konuşur.",
  },
  en: {
    voiceId: "af_heart",
    text: "Release v1.1.0 replaces paid ElevenLabs and OpenAI TTS endpoints with local open-weight speech, client-side Pocket TTS voice cloning, and -16 LUFS mastering.",
  },
};

const HOME_SNIPPETS = {
  elevenlabs: `// Replace paid ElevenLabs API with local VoxLoom in 1 line ($0/month!)
const res = await fetch("http://127.0.0.1:8880/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM/with-timestamps", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    text: "Rachel voice ID maps automatically to local open-weight speech with visemes & SRT!",
    voice_settings: { speed: 1.0, style: 0.55 },
  }),
});
const { audio_base64, visemes, srt } = await res.json();`,
  openai: `import OpenAI from "openai";
import { writeFileSync } from "node:fs";

const openai = new OpenAI({ baseURL: "http://127.0.0.1:8880/v1", apiKey: "local" });
const speech = await openai.audio.speech.create({
  model: "tts-1",
  voice: "qwen3_turkish", // or "chatterbox_tr", "tr_fahrettin", "af_heart"
  input: "1995'te kurulan sistem 14:30'da %85 hızlandı.",
  response_format: "wav",
});
writeFileSync("studio.wav", Buffer.from(await speech.arrayBuffer()));`,
  dub: `# 1. Pitch-safe WSOLA time-aligned SRT video dubbing
npx voxloom dub translated-tr.srt --voice tr_fahrettin --out dubbed-tr.wav

# 2. NotebookLM-style article or URL -> 2-speaker stereo podcast + SRT
npx voxloom podify https://example.com/article --out episode.wav --srt episode.srt

# 3. Export Oculus / Unity / Godot lip-sync visemes JSON alongside WAV
npx voxloom speak "Merhaba, oyun karakteri hazır!" --out npc.wav --visemes npc.visemes.json`,
  hook: `# Give Claude Code, Cursor, or your terminal a live natural voice!
npx voxloom hook install --target claude --voice tr_fahrettin --lang tr
npx voxloom serve --port 8880

# Now whenever an agent finishes tasks or needs approval, it speaks aloud naturally.`,
};

let activeLang = "tr";
const monitor = createAcousticMonitor(
  $("#home-scope"),
  $("#home-mouth"),
  $("#home-viseme"),
  $("#home-vu"),
);

function setSample(lang) {
  activeLang = lang;
  $("#home-lang-tr")?.setAttribute("aria-pressed", String(lang === "tr"));
  $("#home-lang-en")?.setAttribute("aria-pressed", String(lang === "en"));
  const box = $("#home-sample-line");
  if (box) box.textContent = HOME_SAMPLES[lang].text;
}
$("#home-lang-tr")?.addEventListener("click", () => setSample("tr"));
$("#home-lang-en")?.addEventListener("click", () => setSample("en"));

$("#home-play-a")?.addEventListener("click", () => {
  const statusEl = $("#home-status");
  if (!("speechSynthesis" in window)) {
    if (statusEl) statusEl.textContent = "Browser speechSynthesis is unavailable in this environment.";
    return;
  }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(HOME_SAMPLES[activeLang].text);
  u.lang = activeLang === "tr" ? "tr-TR" : "en-US";
  $("#home-led").dataset.active = "true";
  if (statusEl) statusEl.textContent = `Channel A active: flat Browser/OS speechSynthesis (${u.lang}). Now click Play B to compare.`;
  u.onend = () => { $("#home-led").dataset.active = "false"; };
  window.speechSynthesis.speak(u);
});

$("#home-play-b")?.addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  const statusEl = $("#home-status");
  const sample = HOME_SAMPLES[activeLang];
  const voiceObj = VOICES.find((v) => v.id === sample.voiceId) || VOICES[0];
  try {
    btn.disabled = true;
    $("#home-led").dataset.active = "true";
    const norm = normalizeText(sample.text, voiceObj.lang, DEFAULT_LEXICON);
    const segments = [];
    let sr = 24000;
    for (const ch of norm.chunks) {
      if (ch.kind !== "speech") { segments.push({ pcm: new Float32Array(0), pauseMs: ch.ms, kind: ch.kind }); continue; }
      const res = await synthesizeVoicePcm(ch.text, voiceObj, 1.0, (m) => { if (statusEl) statusEl.textContent = m; }, ch.style);
      sr = res.sampleRate;
      segments.push({ pcm: res.pcm, pauseMs: ch.ms, kind: "speech", text: ch.text });
    }
    const { pcm } = stitchSegments(segments, sr, true);
    const mastered = masterPcm(pcm, sr, "warm");
    const visemes = buildVisemesClient(norm.normalized, mastered.samples, sr);
    $("#home-lufs").textContent = `${mastered.lufs.toFixed(1)} LUFS`;
    $("#home-peak").textContent = `${mastered.peakDb.toFixed(1)} dBTP`;

    const ctx = getAudioCtx();
    if (ctx.state === "suspended") await ctx.resume();
    const buf = ctx.createBuffer(1, mastered.samples.length, sr);
    buf.getChannelData(0).set(mastered.samples);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    src.connect(analyser);
    analyser.connect(ctx.destination);
    const detach = monitor.attachLive(analyser, visemes, ctx.currentTime, () => {
      $("#home-led").dataset.active = "false";
    });
    src.onended = detach;
    src.start();
    if (statusEl) statusEl.textContent = `Playing ${voiceObj.name} (de-esser + booth ambience + -16.0 LUFS + real-time lip-sync rig).`;
  } catch (err) {
    if (statusEl) statusEl.textContent = `Synthesis error: ${err instanceof Error ? err.message : String(err)}`;
    $("#home-led").dataset.active = "false";
  } finally {
    btn.disabled = false;
  }
});

function highlightCode(src) {
  return src
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .split("\n")
    .map((line) => /^\s*(#|\/\/)/.test(line)
      ? `<span class="tok-c">${line}</span>`
      : line
          .replace(/(&quot;|")([^"\n]*)"/g, '<span class="tok-s">"$2"</span>')
          .replace(/\b(import|from|const|await|new)\b/g, '<span class="tok-k">$1</span>')
          .replace(/(--[a-z-]+)/g, '<span class="tok-f">$1</span>'))
    .join("\n");
}

let activeCode = "elevenlabs";
const codeTabs = [...document.querySelectorAll("[data-hcode]")];
function showHomeCode(k) {
  activeCode = k;
  const out = $("#home-code-out");
  if (out) out.innerHTML = highlightCode(HOME_SNIPPETS[k] || "");
  codeTabs.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.hcode === k)));
}
codeTabs.forEach((b) => b.addEventListener("click", () => showHomeCode(b.dataset.hcode)));
$("#home-copy-code")?.addEventListener("click", async (e) => {
  try { await navigator.clipboard.writeText(HOME_SNIPPETS[activeCode] || ""); } catch {}
  e.currentTarget.textContent = "Copied";
  setTimeout(() => { e.currentTarget.textContent = "Copy snippet"; }, 1300);
});
showHomeCode("elevenlabs");
