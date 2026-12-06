import {
  CLIENT_RECIPES,
  DEFAULT_LEXICON,
  VOICES,
  applyEnvironmentClient,
  buildSrt,
  buildVisemesClient,
  createAcousticMonitor,
  directProsodyClient,
  encodeWav,
  ensureKokoro,
  escapeHtml,
  exportShortsVideo,
  getAudioCtx,
  isolateVoiceClient,
  loadKokoroStyleBin,
  masterPcm,
  normalizeText,
  resampleLinear,
  stitchSegments,
  synthesizePocketClone,
  synthesizeVoicePcm,
} from "./audio-core.js";

const $ = (s) => document.querySelector(s);

const PRESETS = [
  { id: "tr", voice: "tr_zerre_a", text: "Dr. Ayşe 15.03.2026'da saat 14:30'da ₺1.250,50 tutarındaki raporu %85 hızlandırdı. [breath] [pause 350ms] VoxLoom yeni 24 kHz Zerre sinir ağıyla metni doğal Türkçeye çevirir ve sıcak stüdyo tonunda seslendirir." },
  { id: "en-us", voice: "af_heart", text: "Release v1.1.0 shipped at 19:05 with $1,250.50 saved and 98.4% faster response. [breath] [pause 350ms] Notice how de-essing, booth ambience, and -16 LUFS mastering remove metallic sheen." },
  { id: "en-gb", voice: "bf_emma", text: "Good evening. This broadcast runs in full fp32 WebGPU precision with dynamic de-essing, vocal compression, and a -1.0 dBTP ceiling." },
  { id: "es", voice: "ef_dora", text: "Hola, esta voz neural funciona directamente en tu navegador con pesos abiertos y masterización cálida de estudio." },
  { id: "fr", voice: "ff_siwis", text: "Bonjour. Cette synthèse vocale ouverte tourne en local sur WebGPU, sans frais par caractère ni voix robotique." },
  { id: "ja", voice: "jf_alpha", text: "こんにちは。オープンウェイトの音声モデルで、自然な抑揚とスタジオ品質のラウドネスを実現します。" },
  { id: "expressive", voice: "tr_zerre_b", text: "[whisper] GitHub, K8s ve TCMB sistemleri sabaha kadar sessizce çalıştı. [/whisper] [sigh] [excited] Saat 09:05'te tüm testler %100 yeşil geçti! [/excited]" },
];

let lexicon = [...DEFAULT_LEXICON];
let lastWavUrl = null;
let lastSrt = "";
let lastVisemes = null;
let lastMastered = null; // { samples, sr, cues, voiceLabel }
let lastRawCache = null; // { segments, sr, voiceObj }

const monitor = createAcousticMonitor(
  $("#scope"),
  $("#studio-mouth"),
  $("#studio-viseme"),
  $("#vu-bar"),
);

// ---- Tabs ----
const dawTabs = [...document.querySelectorAll("[data-daw]")];
const dawPanels = [...document.querySelectorAll(".daw-panel")];
function selectDawTab(id) {
  dawTabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.daw === id)));
  dawPanels.forEach((p) => { p.hidden = p.id !== `panel-${id}`; });
}
dawTabs.forEach((t) => t.addEventListener("click", () => selectDawTab(t.dataset.daw)));

// ---- Populate voices & URL deep-link (?voice=...) ----
const voiceEl = $("#voice-select");
if (voiceEl) {
  voiceEl.innerHTML = VOICES.map((v) => `<option value="${v.id}">${v.id} (${v.locale}, ${v.badge})</option>`).join("");
  const paramVoice = new URLSearchParams(window.location.search).get("voice");
  voiceEl.value = VOICES.some((v) => v.id === paramVoice) ? paramVoice : "tr_zerre_a";
}

function firstSentence(raw) {
  const flat = raw.replace(/\s+/g, " ").replace(/\[(pause[^\]]*|breath|sigh|laugh|\/?(?:whisper|excited|calm))\]|<break[^>]*>/gi, "").trim();
  const masked = flat.replace(/\b(Dr|Mr|Mrs|Ms|Prof|Av|St)\./gi, "$1\uE002");
  return (masked.match(/^.+?[.!?。](?=\s|$)/)?.[0] || masked).replace(/\uE002/g, ".").replace(/"/g, '\\"');
}

function updateNorm() {
  const inputEl = $("#script-input");
  if (!inputEl || !voiceEl) return;
  const vObj = VOICES.find((v) => v.id === voiceEl.value);
  const activeLex = $("#lex-enabled")?.checked ? lexicon : [];
  const res = normalizeText(inputEl.value, vObj?.lang || "auto", activeLex);
  const speechChunks = res.chunks.filter((c) => c.kind === "speech");
  const normOut = $("#norm-output");
  if (normOut) {
    normOut.innerHTML = speechChunks.length
      ? speechChunks.map((c, i) => `<span class="karaoke-seg" data-kidx="${i}">${escapeHtml(c.text)}</span>`).join(" ")
      : escapeHtml(res.normalized || "Type text above.");
  }
  $("#readout-lang").textContent = res.lang.toUpperCase();
  $("#lex-badge").textContent = res.lexApplied > 0 ? `LEXICON +${res.lexApplied}` : "DETERMINISTIC";
  $("#cadence-strip").innerHTML = res.chunks
    .slice(0, 8)
    .map((c) => `<span class="cadence-pill">${c.kind === "speech" ? (c.style !== "neutral" ? c.style : "chunk") : c.kind} <strong>+${c.ms}ms</strong></span>`)
    .join("");
  const prof = $("#profile-select")?.value || "warm";
  $("#cli-preview").textContent = `npx voxloom speak "${firstSentence(inputEl.value)}" --voice ${voiceEl.value} --lang ${res.lang} --profile ${prof} --srt out.srt --visemes out.visemes.json`;
}

async function playAndUnlock(samples, sr, voiceObj, cues, visemes, statusMsg) {
  const ctx = getAudioCtx();
  if (ctx.state === "suspended") await ctx.resume();
  const buf = ctx.createBuffer(1, samples.length, sr);
  buf.getChannelData(0).set(samples);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  src.connect(analyser);
  analyser.connect(ctx.destination);
  const startSec = ctx.currentTime;

  let karaokeRaf = 0;
  function tickKaraoke() {
    const el = ctx.currentTime - startSec;
    document.querySelectorAll(".karaoke-seg").forEach((node, idx) => {
      const c = cues[idx];
      node.classList.toggle("is-speaking", Boolean(c && el >= c.startSec && el <= c.endSec + 0.12));
    });
    karaokeRaf = requestAnimationFrame(tickKaraoke);
  }
  tickKaraoke();

  const detach = monitor.attachLive(analyser, visemes, startSec, () => {
    cancelAnimationFrame(karaokeRaf);
    document.querySelectorAll(".karaoke-seg").forEach((n) => n.classList.remove("is-speaking"));
    $("#desk-led").dataset.active = "false";
  });
  src.onended = detach;
  src.start();

  if (lastWavUrl) URL.revokeObjectURL(lastWavUrl);
  lastWavUrl = URL.createObjectURL(encodeWav(samples, sr));
  lastSrt = buildSrt(cues);
  lastVisemes = visemes;
  lastMastered = { samples, sr, cues, voiceLabel: voiceObj.name };

  $("#btn-download").disabled = false;
  $("#btn-download").dataset.name = `voxloom-${voiceObj.id}.wav`;
  $("#btn-download-srt").disabled = false;
  $("#btn-download-visemes").disabled = false;
  $("#btn-export-shorts").disabled = false;
  $("#desk-status").textContent = statusMsg;
}

async function remasterNow(profile) {
  if (!lastRawCache) return;
  const t0 = performance.now();
  const env = $("#env-select")?.value || "booth";
  const { segments, sr, voiceObj, normalized } = lastRawCache;
  const { pcm, cues } = stitchSegments(segments, sr, profile !== "raw");
  const shaped = profile === "raw" ? pcm : applyEnvironmentClient(pcm, sr, env);
  const mastered = masterPcm(shaped, sr, profile);
  const visemes = buildVisemesClient(normalized, mastered.samples, sr);
  $("#readout-lufs").textContent = `${mastered.lufs.toFixed(1)} LUFS`;
  $("#readout-peak").textContent = `${mastered.peakDb.toFixed(1)} dBTP`;
  $("#readout-rate").textContent = `${(sr / 1000).toFixed(1)} kHz`;
  $("#desk-led").dataset.active = "true";
  await playAndUnlock(
    mastered.samples,
    sr,
    voiceObj,
    cues,
    visemes,
    `Instant DSP switch (${(performance.now() - t0).toFixed(1)} ms): "${profile}" + "${env}" environment active.`,
  );
}

async function speakViaRemoteBridge(endpoint, body, voiceObj, statusEl) {
  const url = `${endpoint.replace(/\/+$/, "")}/v1/audio/speech`;
  statusEl.textContent = `Sending request to ${url}...`;
  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    statusEl.textContent = `Bridge unreachable at ${endpoint}. Start local server ("npx voxloom serve") or paste your Hugging Face Space URL.`;
    return false;
  }
  if (!res.ok) {
    statusEl.textContent = `Bridge returned HTTP ${res.status}.`;
    return false;
  }
  const ctx = getAudioCtx();
  const dec = await ctx.decodeAudioData(await res.arrayBuffer());
  const pcm = new Float32Array(dec.getChannelData(0));
  const cues = [{ index: 1, text: body.input, startSec: 0, endSec: dec.duration }];
  const vis = buildVisemesClient(body.input, pcm, dec.sampleRate);
  await playAndUnlock(pcm, dec.sampleRate, voiceObj, cues, vis, `Played via ${endpoint} (${voiceObj.name}, ${dec.duration.toFixed(1)}s).`);
  return true;
}

// ---- Synthesizer Events ----
$("#preset-bar")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-preset]");
  if (!btn) return;
  const p = PRESETS.find((x) => x.id === btn.dataset.preset);
  if (!p) return;
  $("#script-input").value = p.text;
  voiceEl.value = p.voice;
  document.querySelectorAll("[data-preset]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
  updateNorm();
});
$("#cue-bar")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-cue]");
  if (!btn) return;
  const el = $("#script-input");
  const s = el.selectionStart ?? el.value.length;
  el.value = el.value.slice(0, s) + btn.dataset.cue + el.value.slice(el.selectionEnd ?? s);
  el.focus();
  updateNorm();
});
$("#btn-scope-wave")?.addEventListener("click", () => {
  monitor.setMode("wave");
  $("#btn-scope-wave").setAttribute("aria-pressed", "true");
  $("#btn-scope-spec").setAttribute("aria-pressed", "false");
});
$("#btn-scope-spec")?.addEventListener("click", () => {
  monitor.setMode("spec");
  $("#btn-scope-wave").setAttribute("aria-pressed", "false");
  $("#btn-scope-spec").setAttribute("aria-pressed", "true");
});
$("#script-input")?.addEventListener("input", updateNorm);
voiceEl?.addEventListener("change", updateNorm);
$("#profile-select")?.addEventListener("change", (e) => {
  updateNorm();
  if (lastRawCache) void remasterNow(e.target.value);
});
$("#speed-range")?.addEventListener("input", (e) => {
  $("#speed-val").textContent = `${Number(e.target.value).toFixed(2)}x`;
});

$("#btn-play-a")?.addEventListener("click", () => {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const vObj = VOICES.find((v) => v.id === voiceEl.value);
  const u = new SpeechSynthesisUtterance($("#script-input").value.trim());
  u.lang = vObj?.locale || "tr-TR";
  u.rate = Number($("#speed-range").value) || 1;
  $("#desk-led").dataset.active = "true";
  $("#desk-status").textContent = `Channel A active: flat unmastered OS/Browser speechSynthesis (${u.lang}).`;
  u.onend = () => { $("#desk-led").dataset.active = "false"; };
  window.speechSynthesis.speak(u);
});

$("#btn-play-b")?.addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  const statusEl = $("#desk-status");
  const raw = $("#script-input").value.trim();
  const voiceObj = VOICES.find((v) => v.id === voiceEl.value) || VOICES[0];
  const speed = Number($("#speed-range").value) || 1.0;
  const profile = $("#profile-select").value;
  if (!raw) return;

  try {
    btn.disabled = true;
    $("#desk-led").dataset.active = "true";
    if (voiceObj.engine === "local-server") {
      const ep = $("#gpu-endpoint-url")?.value.trim() || "http://127.0.0.1:8880";
      const ok = await speakViaRemoteBridge(ep, { model: "tts-1", input: raw, voice: voiceObj.id, lang: voiceObj.lang, speed, profile }, voiceObj, statusEl);
      if (!ok) $("#desk-led").dataset.active = "false";
      return;
    }

    const activeLex = $("#lex-enabled")?.checked ? lexicon : [];
    const directedRaw = $("#auto-prosody-chk")?.checked ? directProsodyClient(raw, voiceObj.lang) : raw;
    const norm = normalizeText(directedRaw, voiceObj.lang, activeLex);
    const segments = [];
    let sr = 24000;
    const total = norm.chunks.filter((c) => c.kind === "speech").length;
    let idx = 0;

    // Gapless streaming playback for multi-chunk scripts (first audio plays immediately after chunk 1)
    const streamPlay = total > 1;
    const env = $("#env-select")?.value || "booth";
    const ctx = getAudioCtx();
    if (streamPlay && ctx.state === "suspended") await ctx.resume();
    let streamNextSec = ctx.currentTime + 0.05;
    let lastStreamSrc = null;

    for (const ch of norm.chunks) {
      if (ch.kind !== "speech") {
        segments.push({ pcm: new Float32Array(0), pauseMs: ch.ms, kind: ch.kind });
        if (streamPlay) streamNextSec += ch.ms / 1000;
        continue;
      }
      idx++;
      statusEl.textContent = `Synthesizing ${voiceObj.name} chunk ${idx}/${total}...`;
      const styleMult = ch.style === "whisper" ? 0.9 : ch.style === "excited" ? 1.07 : 1.0;
      const res = await synthesizeVoicePcm(
        ch.text,
        voiceObj,
        Math.max(0.65, Math.min(1.5, speed * styleMult)),
        (m) => { statusEl.textContent = m; },
        ch.style,
      );
      sr = res.sampleRate;
      const seg = { pcm: res.pcm, pauseMs: ch.ms, kind: "speech", style: ch.style, text: ch.text };
      segments.push(seg);

      if (streamPlay && res.pcm.length > 0) {
        const chunkShaped = profile === "raw" ? res.pcm : applyEnvironmentClient(res.pcm, sr, env);
        const chunkMaster = masterPcm(chunkShaped, sr, profile);
        const cBuf = ctx.createBuffer(1, chunkMaster.samples.length, sr);
        cBuf.getChannelData(0).set(chunkMaster.samples);
        const cSrc = ctx.createBufferSource();
        cSrc.buffer = cBuf;
        const cAnalyser = ctx.createAnalyser();
        cAnalyser.fftSize = 1024;
        cSrc.connect(cAnalyser);
        cAnalyser.connect(ctx.destination);
        const startAt = Math.max(ctx.currentTime + 0.03, streamNextSec);
        if (idx === 1) {
          monitor.attachLive(cAnalyser, buildVisemesClient(ch.text, chunkMaster.samples, sr), startAt);
        }
        cSrc.start(startAt);
        lastStreamSrc = cSrc;
        streamNextSec = startAt + chunkMaster.samples.length / sr + (ch.ms / 1000);
        statusEl.textContent = `Streaming ${voiceObj.name} (${idx}/${total}) live while synthesizing next sentence...`;
      }
    }

    lastRawCache = { segments, sr, voiceObj, normalized: norm.normalized };
    const { pcm, cues } = stitchSegments(segments, sr, profile !== "raw");
    const shaped = profile === "raw" ? pcm : applyEnvironmentClient(pcm, sr, env);
    const mastered = masterPcm(shaped, sr, profile);
    const visemes = buildVisemesClient(norm.normalized, mastered.samples, sr);
    $("#readout-lufs").textContent = `${mastered.lufs.toFixed(1)} LUFS`;
    $("#readout-peak").textContent = `${mastered.peakDb.toFixed(1)} dBTP`;
    $("#readout-rate").textContent = `${(sr / 1000).toFixed(1)} kHz`;

    if (streamPlay) {
      if (lastWavUrl) URL.revokeObjectURL(lastWavUrl);
      lastWavUrl = URL.createObjectURL(encodeWav(mastered.samples, sr));
      lastSrt = buildSrt(cues);
      lastVisemes = visemes;
      lastMastered = { samples: mastered.samples, sr, cues, voiceLabel: voiceObj.name };
      $("#btn-download").disabled = false;
      $("#btn-download").dataset.name = `voxloom-${voiceObj.id}.wav`;
      $("#btn-download-srt").disabled = false;
      $("#btn-download-visemes").disabled = false;
      $("#btn-export-shorts").disabled = false;
      if (lastStreamSrc) {
        lastStreamSrc.onended = () => { $("#desk-led").dataset.active = "false"; };
      } else {
        $("#desk-led").dataset.active = "false";
      }
      statusEl.textContent = `Streamed ${voiceObj.name} (${total} chunks, ${profile} + ${env}, -16.0 LUFS). Full WAV/SRT/Shorts ready!`;
    } else {
      await playAndUnlock(mastered.samples, sr, voiceObj, cues, visemes, `Playing ${voiceObj.name} (${profile} + ${env} env + Lip-Sync). Switch Profile/Environment to compare instantly!`);
    }
  } catch (err) {
    statusEl.textContent = `Engine error: ${err instanceof Error ? err.message : String(err)}`;
    $("#desk-led").dataset.active = "false";
  } finally {
    btn.disabled = false;
  }
});

$("#btn-download")?.addEventListener("click", (e) => {
  if (!lastWavUrl) return;
  const a = document.createElement("a");
  a.href = lastWavUrl; a.download = e.currentTarget.dataset.name || "voxloom.wav"; a.click();
});
$("#btn-download-srt")?.addEventListener("click", () => {
  if (!lastSrt) return;
  const u = URL.createObjectURL(new Blob([lastSrt], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a"); a.href = u; a.download = `voxloom-${voiceEl.value}.srt`; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
});
$("#btn-download-visemes")?.addEventListener("click", () => {
  if (!lastVisemes) return;
  const u = URL.createObjectURL(new Blob([JSON.stringify(lastVisemes, null, 2)], { type: "application/json" }));
  const a = document.createElement("a"); a.href = u; a.download = `voxloom-${voiceEl.value}.visemes.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
});
$("#btn-export-shorts")?.addEventListener("click", async (e) => {
  if (!lastMastered) return;
  const btn = e.currentTarget;
  try {
    btn.disabled = true;
    $("#desk-status").textContent = "Rendering 9:16 vertical Shorts/Reels clip (.webm) with live karaoke captions...";
    const webm = await exportShortsVideo(
      lastMastered.samples,
      lastMastered.sr,
      lastMastered.cues,
      lastMastered.voiceLabel,
      (pct) => { $("#desk-status").textContent = `Recording vertical 9:16 Shorts video (${pct}%)...`; },
    );
    const u = URL.createObjectURL(webm);
    const a = document.createElement("a"); a.href = u; a.download = `voxloom-shorts-${Date.now()}.webm`; a.click();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
    $("#desk-status").textContent = `Downloaded vertical Shorts/Reels video (${Math.round(webm.size / 1024)} KB .webm)!`;
  } catch (err) {
    $("#desk-status").textContent = `Video export error: ${err instanceof Error ? err.message : String(err)}`;
  } finally {
    btn.disabled = false;
  }
});
$("#btn-copy-cli")?.addEventListener("click", async (e) => {
  try { await navigator.clipboard.writeText($("#cli-preview").textContent || ""); } catch {}
  e.currentTarget.textContent = "Copied";
  setTimeout(() => { e.currentTarget.textContent = "Copy"; }, 1300);
});

// ---- Tab 2: 256-D Latent Voice Designer ----
const selA = $("#blend-voice-a"), selB = $("#blend-voice-b"), fader = $("#blend-ratio");
function renderBlend() {
  const pA = Number(fader.value), pB = 100 - pA;
  const vA = VOICES.find((v) => v.id === selA.value) || VOICES[4];
  const vB = VOICES.find((v) => v.id === selB.value) || VOICES[10];
  $("#blend-formula-badge").textContent = `${vA.id}:${(pA / 100).toFixed(2)}+${vB.id}:${(pB / 100).toFixed(2)}`;
  $("#blend-pct-a").textContent = `${vA.id} ${pA}%`;
  $("#blend-pct-b").textContent = `${vB.id} ${pB}%`;
  $("#blend-meter").innerHTML = vA.profile.map((hA, i) => `<span style="height:${Math.max(16, Math.round(hA * (pA / 100) + (vB.profile[i] ?? hA) * (pB / 100)))}%"></span>`).join("");
}
selA?.addEventListener("change", renderBlend);
selB?.addEventListener("change", renderBlend);
fader?.addEventListener("input", renderBlend);
renderBlend();

$("#btn-copy-blend")?.addEventListener("click", async (e) => {
  try { await navigator.clipboard.writeText(`npx voxloom speak "Hello custom voice." --voice ${$("#blend-formula-badge").textContent}`); } catch {}
  e.currentTarget.textContent = "Copied CLI";
  setTimeout(() => { e.currentTarget.textContent = "Copy CLI Formula"; }, 1300);
});
$("#btn-play-blend")?.addEventListener("click", async (e) => {
  const btn = e.currentTarget, st = $("#blend-status"), text = $("#blend-text").value.trim();
  if (!text) return;
  const idA = selA.value, idB = selB.value, wA = Number(fader.value) / 100, wB = 1 - wA;
  try {
    btn.disabled = true;
    const { tts } = await ensureKokoro((m) => { st.textContent = m; });
    st.textContent = `Fetching real 256-float style vectors (${idA}.bin + ${idB}.bin)...`;
    const [vecA, vecB] = await Promise.all([loadKokoroStyleBin(idA), loadKokoroStyleBin(idB)]);
    let pcm, sr = 24000;
    if (tts.tokenizer && tts.model) {
      const norm = normalizeText(text, "en").normalized;
      const { input_ids } = tts.tokenizer(norm, { truncation: true });
      const off = 256 * Math.min(Math.max((input_ids.dims?.at(-1) ?? 4) - 2, 0), 509);
      const blended = new Float32Array(256);
      for (let i = 0; i < 256; i++) blended[i] = (vecA[off + i] || 0) * wA + (vecB[off + i] || 0) * wB;
      const T = input_ids.constructor;
      const out = await tts.model({ input_ids, style: new T("float32", blended, [1, 256]), speed: new T("float32", new Float32Array([1.0]), [1]) });
      pcm = new Float32Array(out.waveform.data);
    } else {
      const out = await tts.generate(text, { voice: wA >= wB ? idA : idB, speed: 1.0 });
      pcm = new Float32Array(out.audio); sr = out.sampling_rate;
    }
    const mastered = masterPcm(pcm, sr, "warm");
    const ctx = getAudioCtx(); if (ctx.state === "suspended") await ctx.resume();
    const b = ctx.createBuffer(1, mastered.samples.length, sr);
    b.getChannelData(0).set(mastered.samples);
    const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start();
    st.textContent = `Played single-pass 256-D latent blend (${$("#blend-formula-badge").textContent}, -16.0 LUFS).`;
  } catch (err) {
    st.textContent = `Blend error: ${err instanceof Error ? err.message : String(err)}`;
  } finally {
    btn.disabled = false;
  }
});

// ---- Tab 3: 5s Mic Cloning (100% Browser Pocket TTS + Mimi OR Local / HF Space 2B Bridge) ----
let cloneRefDataUrl = "";
let cloneRefPcm24k = null;
async function setCloneClip(blob, label) {
  const r = new FileReader();
  r.onload = () => { cloneRefDataUrl = String(r.result || ""); };
  r.readAsDataURL(blob);
  $("#clone-preview").src = URL.createObjectURL(blob);
  try {
    const ctx = getAudioCtx();
    const dec = await ctx.decodeAudioData(await blob.arrayBuffer());
    cloneRefPcm24k = resampleLinear(new Float32Array(dec.getChannelData(0)), dec.sampleRate, 24000);
  } catch {
    cloneRefPcm24k = null;
  }
  $("#clone-status").textContent = `${label} captured (${Math.round(blob.size / 1024)} KB, 24 kHz ready). Click "Clone & Speak" for 100% browser cloning or 2B GPU bridge.`;
}
$("#clone-file-input")?.addEventListener("change", (e) => {
  const f = e.target.files?.[0];
  if (f) void setCloneClip(f, `Uploaded ${f.name}`);
});
$("#btn-mic-record")?.addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  if (!navigator.mediaDevices?.getUserMedia) { $("#clone-status").textContent = "Microphone unavailable; upload a WAV file instead."; return; }
  try {
    btn.disabled = true;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ctx = getAudioCtx(); if (ctx.state === "suspended") await ctx.resume();
    const src = ctx.createMediaStreamSource(stream);
    const proc = ctx.createScriptProcessor(4096, 1, 1);
    const chunks = [];
    proc.onaudioprocess = (ev) => {
      const inp = ev.inputBuffer.getChannelData(0);
      chunks.push(new Float32Array(inp));
      let pk = 0; for (let i = 0; i < inp.length; i++) pk = Math.max(pk, Math.abs(inp[i]));
      $("#mic-meter-fill").style.width = `${Math.min(100, Math.round(pk * 160))}%`;
    };
    src.connect(proc); proc.connect(ctx.destination);
    const t0 = performance.now();
    await new Promise((done) => {
      const iv = setInterval(() => {
        const left = Math.max(0, 5 - (performance.now() - t0) / 1000);
        $("#clone-timer").textContent = `REC · ${left.toFixed(1)}s`;
        if (left <= 0) { clearInterval(iv); done(); }
      }, 100);
    });
    proc.disconnect(); src.disconnect(); stream.getTracks().forEach((t) => t.stop());
    $("#mic-meter-fill").style.width = "0%";
    $("#clone-timer").textContent = "CAPTURED · 5.0s";
    const total = chunks.reduce((a, c) => a + c.length, 0);
    const pcm = new Float32Array(total);
    let o = 0; chunks.forEach((c) => { pcm.set(c, o); o += c.length; });
    setCloneClip(encodeWav(pcm, ctx.sampleRate), "5.0s Mic WAV");
  } catch (err) {
    $("#clone-status").textContent = `Mic error: ${err instanceof Error ? err.message : String(err)}`;
  } finally {
    btn.disabled = false;
  }
});
$("#btn-check-local")?.addEventListener("click", async (e) => {
  const btn = e.currentTarget, ep = $("#gpu-endpoint-url").value.trim().replace(/\/+$/, "");
  btn.textContent = "Pinging...";
  try {
    const res = await fetch(`${ep}/health`);
    const j = await res.json();
    btn.textContent = `ONLINE v${j.version || "ok"}`;
    $("#clone-status").textContent = `Connected to ${ep} (${j.service || "voxloom"}, ${j.voices || 71} voices).`;
  } catch {
    btn.textContent = "Offline";
    $("#clone-status").textContent = `Offline at ${ep}. Run "npx voxloom serve" locally or deploy huggingface-space/ to Hugging Face Spaces.`;
  }
});
$("#btn-clone-speak")?.addEventListener("click", async (e) => {
  const btn = e.currentTarget, ep = $("#gpu-endpoint-url").value.trim();
  const voiceId = $("#clone-engine-voice").value;
  const script = $("#clone-script").value.trim();
  const statusEl = $("#clone-status");
  if (!script) return;
  btn.disabled = true;
  try {
    if (voiceId === "pocket_browser") {
      if (!cloneRefPcm24k || cloneRefPcm24k.length < 4800) {
        statusEl.textContent = "Record 5s from your microphone or upload a WAV clip first — Kyutai Pocket TTS clones your voice 100% locally in your browser!";
        return;
      }
      $("#desk-led").dataset.active = "true";
      const out = await synthesizePocketClone(script, cloneRefPcm24k, (m) => { statusEl.textContent = m; });
      const mastered = masterPcm(out.pcm, out.sampleRate, $("#profile-select")?.value || "warm");
      const cues = [{ index: 1, text: script, startSec: 0, endSec: mastered.samples.length / out.sampleRate }];
      const vis = buildVisemesClient(script, mastered.samples, out.sampleRate);
      await playAndUnlock(
        mastered.samples,
        out.sampleRate,
        { id: "pocket_clone", name: "Cloned Voice (Kyutai Pocket TTS Browser)", lang: "en" },
        cues,
        vis,
        `Cloned & spoke 100% locally in browser via Kyutai Pocket TTS + Mimi 24kHz (${(mastered.samples.length / out.sampleRate).toFixed(1)}s, -16.0 LUFS)!`,
      );
      statusEl.textContent = `100% Client-Side Voice Clone complete (${(mastered.samples.length / out.sampleRate).toFixed(1)}s · Zero server used)!`;
      return;
    }
    const vObj = VOICES.find((v) => v.id === voiceId) || { id: voiceId, name: voiceId, lang: "tr" };
    await speakViaRemoteBridge(ep, {
      input: script,
      voice: voiceId,
      lang: vObj.lang,
      instruct: $("#clone-instruct").value.trim() || undefined,
      reference_audio: cloneRefDataUrl || undefined,
    }, vObj, statusEl);
  } catch (err) {
    statusEl.textContent = `Clone error: ${err instanceof Error ? err.message : String(err)}`;
    $("#desk-led").dataset.active = "false";
  } finally {
    btn.disabled = false;
  }
});

// ---- Tab 4: Live Voice Assistant ----
function appendChat(role, text) {
  const div = document.createElement("div");
  div.className = `chat-msg chat-msg--${role}`;
  div.textContent = text;
  const log = $("#agent-log");
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}
async function handleAgentTurn(userText) {
  if (!userText.trim()) return;
  appendChat("user", userText);
  $("#agent-state").textContent = "THINKING";
  const vObj = VOICES.find((v) => v.id === $("#agent-voice-sel").value) || VOICES[0];
  const llmUrl = $("#agent-llm-url").value.trim();
  let reply = "";

  if (llmUrl) {
    try {
      const r = await fetch(`${llmUrl.replace(/\/+$/, "")}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "llama3.2",
          messages: [
            { role: "system", content: "Reply concisely in 1 or 2 natural spoken sentences matching the user's language." },
            { role: "user", content: userText },
          ],
        }),
      });
      if (r.ok) reply = (await r.json()).choices?.[0]?.message?.content?.trim() || "";
    } catch {}
  }

  if (!reply) {
    const isTr = vObj.lang === "tr" || /[çğıöşü]/i.test(userText);
    reply = isTr
      ? `Mesajını aldım: "${userText.slice(0, 70)}". VoxLoom şu an tamamen yerel sinir ağı ve eksi on altı LUFS mastering ile yanıt veriyor.`
      : `Heard you clearly: "${userText.slice(0, 70)}". VoxLoom is answering locally with neural speech and -16 LUFS mastering.`;
  }

  appendChat("bot", reply);
  $("#agent-state").textContent = "SPEAKING";
  try {
    const norm = normalizeText(reply, vObj.lang).normalized;
    const res = await synthesizeVoicePcm(norm, vObj, 1.0, (m) => { $("#agent-status").textContent = m; });
    const mastered = masterPcm(res.pcm, res.sampleRate, "warm");
    const ctx = getAudioCtx(); if (ctx.state === "suspended") await ctx.resume();
    const b = ctx.createBuffer(1, mastered.samples.length, res.sampleRate);
    b.getChannelData(0).set(mastered.samples);
    const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination);
    activeBotSource = s;
    s.onended = () => { activeBotSource = null; $("#agent-state").textContent = "IDLE"; };
    s.start();
    $("#agent-status").textContent = `Spoken live via ${vObj.name} (-16.0 LUFS).`;
  } catch (err) {
    $("#agent-status").textContent = `Assistant voice error: ${err instanceof Error ? err.message : String(err)}`;
    $("#agent-state").textContent = "IDLE";
  }
}
$("#btn-agent-send")?.addEventListener("click", () => {
  const el = $("#agent-text-in");
  const txt = el.value.trim();
  el.value = "";
  void handleAgentTurn(txt);
});
$("#btn-agent-mic")?.addEventListener("click", () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { $("#agent-status").textContent = "Web SpeechRecognition unavailable in this browser; type your message and click Send & Speak."; return; }
  const rec = new SR();
  const vObj = VOICES.find((v) => v.id === $("#agent-voice-sel").value) || VOICES[0];
  rec.lang = vObj.locale;
  rec.interimResults = false;
  $("#agent-state").textContent = "LISTENING";
  $("#agent-status").textContent = `Listening (${rec.lang})... speak now.`;
  rec.onresult = (ev) => { void handleAgentTurn(ev.results[0][0].transcript); };
  rec.onerror = (ev) => { $("#agent-status").textContent = `Mic recognition error: ${ev.error}`; $("#agent-state").textContent = "IDLE"; };
  rec.start();
});

// ---- Tab 5: Lexicon ----
function renderLex() {
  $("#lex-list").innerHTML = lexicon
    .map((item, idx) => `<div class="lex-item"><strong>${escapeHtml(item.term)}</strong><span>-&gt;</span><span>${escapeHtml(item.spoken)}</span><button type="button" class="cue-chip" data-del="${idx}" aria-label="Delete ${escapeHtml(item.term)}">x</button></div>`)
    .join("");
  updateNorm();
}
$("#lex-list")?.addEventListener("click", (e) => {
  const b = e.target.closest("[data-del]");
  if (!b) return;
  lexicon.splice(Number(b.dataset.del), 1);
  renderLex();
});
$("#lex-enabled")?.addEventListener("change", updateNorm);
$("#btn-lex-add")?.addEventListener("click", () => {
  const t = $("#lex-term").value.trim(), s = $("#lex-spoken").value.trim();
  if (!t || !s) return;
  lexicon.unshift({ term: t, spoken: s });
  $("#lex-term").value = ""; $("#lex-spoken").value = "";
  renderLex();
});
$("#btn-lex-export")?.addEventListener("click", () => {
  const m = {}; lexicon.forEach((i) => { m[i.term] = i.spoken; });
  const u = URL.createObjectURL(new Blob([JSON.stringify(m, null, 2)], { type: "application/json" }));
  const a = document.createElement("a"); a.href = u; a.download = "lexicon.json"; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
});
$("#btn-lex-test")?.addEventListener("click", () => {
  $("#script-input").value = "TCMB ve KDV verileri PostgreSQL ile K8s kümesinde ONNX API üzerinden %100 yerel işlendi.";
  selectDawTab("synth");
  updateNorm();
});

renderLex();


// ---- v0.9.0: Voice Recipes, Shareable Recipe URL, Acoustic Environment, Voice Isolator & Barge-In VAD ----
const recipeSel = $("#recipe-select");
if (recipeSel) {
  recipeSel.innerHTML = `<option value="">Custom Studio Settings</option>` + CLIENT_RECIPES.map((r) => `<option value="${r.id}">${r.title}</option>`).join("");
  const applyRecipeObj = (r) => {
    if (!r) return;
    if (voiceEl && VOICES.some((v) => v.id === r.voice)) voiceEl.value = r.voice;
    if ($("#profile-select")) $("#profile-select").value = r.profile;
    if ($("#env-select")) $("#env-select").value = r.env;
    if ($("#speed-range")) { $("#speed-range").value = String(r.rate); $("#speed-val").textContent = `${r.rate.toFixed(2)}x`; }
    if ($("#auto-prosody-chk")) $("#auto-prosody-chk").checked = Boolean(r.prosody);
    if ($("#script-input") && r.text) $("#script-input").value = r.text;
    updateNorm();
  };
  recipeSel.addEventListener("change", () => applyRecipeObj(CLIENT_RECIPES.find((r) => r.id === recipeSel.value)));

  const sp = new URLSearchParams(window.location.search);
  const recParam = sp.get("recipe");
  if (recParam) {
    const found = CLIENT_RECIPES.find((r) => r.id === recParam);
    if (found) { recipeSel.value = found.id; applyRecipeObj(found); }
  }
  if (sp.get("profile") && $("#profile-select")) $("#profile-select").value = sp.get("profile");
  if (sp.get("env") && $("#env-select")) $("#env-select").value = sp.get("env");
  if (sp.get("rate") && $("#speed-range")) {
    $("#speed-range").value = sp.get("rate");
    $("#speed-val").textContent = `${Number(sp.get("rate")).toFixed(2)}x`;
  }
  if (sp.get("prosody") === "1" && $("#auto-prosody-chk")) $("#auto-prosody-chk").checked = true;
}

$("#env-select")?.addEventListener("change", () => {
  if (lastRawCache) void remasterNow($("#profile-select")?.value || "warm");
});

$("#btn-share-recipe")?.addEventListener("click", async (e) => {
  const url = new URL(window.location.href);
  url.searchParams.set("voice", voiceEl?.value || "tr_fahrettin");
  url.searchParams.set("profile", $("#profile-select")?.value || "warm");
  url.searchParams.set("env", $("#env-select")?.value || "booth");
  url.searchParams.set("rate", Number($("#speed-range")?.value || 1).toFixed(2));
  if ($("#auto-prosody-chk")?.checked) url.searchParams.set("prosody", "1"); else url.searchParams.delete("prosody");
  if (recipeSel?.value) url.searchParams.set("recipe", recipeSel.value); else url.searchParams.delete("recipe");
  try { await navigator.clipboard.writeText(url.toString()); } catch {}
  const btn = e.currentTarget;
  const prev = btn.textContent;
  btn.textContent = "Recipe Link Copied";
  setTimeout(() => { btn.textContent = prev; }, 1400);
});

let isoRawPcm = null, isoCleanPcm = null, isoSr = 24000, isoCleanUrl = null;
function runIsolatorPipeline(samples, sr, label) {
  isoRawPcm = samples; isoSr = sr;
  const depth = Number($("#iso-depth")?.value || -28);
  const res = isolateVoiceClient(samples, sr, depth);
  isoCleanPcm = res.samples;
  if (isoCleanUrl) URL.revokeObjectURL(isoCleanUrl);
  isoCleanUrl = URL.createObjectURL(encodeWav(isoCleanPcm, sr));
  $("#iso-floor").textContent = `FLOOR ${res.noiseFloorDb} dBFS`;
  $("#iso-lufs").textContent = `${res.lufs.toFixed(1)} LUFS · ${res.peakDb.toFixed(1)} dBTP`;
  $("#btn-iso-play-raw").disabled = false;
  $("#btn-iso-play-clean").disabled = false;
  $("#btn-iso-dl").disabled = false;
  $("#iso-status").textContent = `Isolated "${label}" (${(samples.length / sr).toFixed(1)}s, gate ${depth} dB -> ${res.lufs.toFixed(1)} LUFS). Compare Original vs Clean!`;
}
$("#iso-depth")?.addEventListener("input", (e) => {
  $("#iso-depth-val").textContent = `${e.target.value} dB`;
  if (isoRawPcm) runIsolatorPipeline(isoRawPcm, isoSr, "Re-tuned Clip");
});
$("#iso-file-in")?.addEventListener("change", async (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  try {
    const ctx = getAudioCtx();
    const dec = await ctx.decodeAudioData(await f.arrayBuffer());
    runIsolatorPipeline(new Float32Array(dec.getChannelData(0)), dec.sampleRate, f.name);
  } catch (err) {
    $("#iso-status").textContent = `Decode error: ${err instanceof Error ? err.message : String(err)}`;
  }
});
$("#btn-iso-rec")?.addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  try {
    btn.disabled = true;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ctx = getAudioCtx(); if (ctx.state === "suspended") await ctx.resume();
    const src = ctx.createMediaStreamSource(stream);
    const proc = ctx.createScriptProcessor(4096, 1, 1);
    const chunks = [];
    proc.onaudioprocess = (ev) => chunks.push(new Float32Array(ev.inputBuffer.getChannelData(0)));
    src.connect(proc); proc.connect(ctx.destination);
    $("#iso-status").textContent = "Recording 5.0s microphone sample...";
    await new Promise((r) => setTimeout(r, 5000));
    proc.disconnect(); src.disconnect(); stream.getTracks().forEach((t) => t.stop());
    const total = chunks.reduce((a, c) => a + c.length, 0);
    const pcm = new Float32Array(total);
    let o = 0; chunks.forEach((c) => { pcm.set(c, o); o += c.length; });
    runIsolatorPipeline(pcm, ctx.sampleRate, "5s Mic Capture");
  } catch (err) {
    $("#iso-status").textContent = `Mic error: ${err instanceof Error ? err.message : String(err)}`;
  } finally { btn.disabled = false; }
});
function playMonoBuffer(pcm, sr) {
  if (!pcm) return;
  const ctx = getAudioCtx();
  void ctx.resume().then(() => {
    const b = ctx.createBuffer(1, pcm.length, sr);
    b.getChannelData(0).set(pcm);
    const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start();
  });
}
$("#btn-iso-play-raw")?.addEventListener("click", () => playMonoBuffer(isoRawPcm, isoSr));
$("#btn-iso-play-clean")?.addEventListener("click", () => playMonoBuffer(isoCleanPcm, isoSr));
$("#btn-iso-dl")?.addEventListener("click", () => {
  if (!isoCleanUrl) return;
  const a = document.createElement("a"); a.href = isoCleanUrl; a.download = "voxloom-isolated.wav"; a.click();
});

let vadActive = false, vadStream = null, vadRaf = 0, activeBotSource = null;
$("#btn-agent-vad")?.addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  if (vadActive) {
    vadActive = false;
    cancelAnimationFrame(vadRaf);
    vadStream?.getTracks().forEach((t) => t.stop());
    vadStream = null;
    btn.textContent = "Enable Barge-In VAD";
    $("#agent-status").textContent = "Barge-In VAD paused.";
    return;
  }
  try {
    vadStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ctx = getAudioCtx(); if (ctx.state === "suspended") await ctx.resume();
    const src = ctx.createMediaStreamSource(vadStream);
    const an = ctx.createAnalyser(); an.fftSize = 512;
    src.connect(an);
    const buf = new Float32Array(an.fftSize);
    vadActive = true;
    btn.textContent = "Stop Barge-In VAD";
    $("#agent-status").textContent = "Barge-In VAD active: start speaking at any moment to interrupt the assistant immediately.";
    let hotFrames = 0;
    const pollVad = () => {
      if (!vadActive) return;
      an.getFloatTimeDomainData(buf);
      let sq = 0; for (let i = 0; i < buf.length; i++) sq += buf[i] * buf[i];
      if (Math.sqrt(sq / buf.length) > 0.045) {
        hotFrames++;
        if (hotFrames >= 4 && $("#agent-state")?.textContent === "SPEAKING") {
          try { activeBotSource?.stop(); } catch {}
          window.speechSynthesis?.cancel();
          $("#agent-state").textContent = "BARGE-IN";
          $("#agent-status").textContent = "Barge-In triggered! Assistant interrupted immediately.";
          hotFrames = 0;
        }
      } else {
        hotFrames = 0;
      }
      vadRaf = requestAnimationFrame(pollVad);
    };
    pollVad();
  } catch (err) {
    $("#agent-status").textContent = `VAD mic error: ${err instanceof Error ? err.message : String(err)}`;
  }
});
