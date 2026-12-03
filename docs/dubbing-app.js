import {
  VOICES,
  applyEdgeFades,
  buildSrt,
  detectLang,
  encodeStereoWav,
  encodeWav,
  genPinkNoise,
  getAudioCtx,
  masterPcm,
  normalizeText,
  parseSrtClient,
  synthesizeVoicePcm,
  timeStretchWsola,
} from "./audio-core.js";

const $ = (s) => document.querySelector(s);

// ---- Tabs ----
const dTabs = [...document.querySelectorAll("[data-dtab]")];
const dPanels = [...document.querySelectorAll(".daw-panel")];
dTabs.forEach((t) =>
  t.addEventListener("click", () => {
    dTabs.forEach((x) => x.setAttribute("aria-selected", String(x === t)));
    dPanels.forEach((p) => { p.hidden = p.id !== `dpanel-${t.dataset.dtab}`; });
  }),
);

// ---- Tab 1: SRT Video Dubbing with WSOLA ----
let dubWavUrl = null;
$("#dub-srt-file")?.addEventListener("change", async (e) => {
  const f = e.target.files?.[0];
  if (f) $("#dub-srt-input").value = await f.text();
});
$("#dub-video-file")?.addEventListener("change", (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  const v = $("#dub-video-el");
  v.src = URL.createObjectURL(f);
  v.hidden = false;
});
$("#btn-run-dub")?.addEventListener("click", async (e) => {
  const btn = e.currentTarget, st = $("#dub-status");
  const cues = parseSrtClient($("#dub-srt-input").value);
  if (!cues.length) { st.textContent = "No valid SRT cues found."; return; }
  const voiceObj = VOICES.find((v) => v.id === $("#dub-voice").value) || VOICES[0];
  const maxSpeed = Number($("#dub-max-speed").value) || 1.45;

  try {
    btn.disabled = true;
    const placed = [];
    let sr = 24000, stretched = 0;

    for (let i = 0; i < cues.length; i++) {
      const c = cues[i], next = cues[i + 1];
      const norm = normalizeText(c.text, voiceObj.lang).normalized;
      st.textContent = `Synthesizing cue ${i + 1}/${cues.length} (${c.startSec.toFixed(1)}s -> ${c.endSec.toFixed(1)}s)...`;
      const res = await synthesizeVoicePcm(norm, voiceObj, 1.0, (m) => { st.textContent = m; });
      if (i === 0) sr = res.sampleRate;
      let pcm = res.pcm;
      const slot = Math.max(0.2, c.endSec - c.startSec);
      const limit = next ? Math.max(slot, next.startSec - c.startSec - 0.04) : slot * 1.15;
      const dur = pcm.length / sr;
      if (dur > limit) {
        const factor = Math.min(maxSpeed, dur / limit);
        if (factor > 1.03) { pcm = timeStretchWsola(pcm, sr, factor); stretched++; }
      }
      placed.push({ startSample: Math.round(c.startSec * sr), pcm: applyEdgeFades(pcm, sr, 10) });
    }

    let total = Math.round(cues[cues.length - 1].endSec * sr);
    placed.forEach((p) => { total = Math.max(total, p.startSample + p.pcm.length); });
    const timeline = new Float32Array(total);
    placed.forEach((p) => {
      for (let j = 0; j < p.pcm.length; j++) if (p.startSample + j < total) timeline[p.startSample + j] += p.pcm[j];
    });

    const mastered = masterPcm(timeline, sr, "warm");
    const ctx = getAudioCtx(); if (ctx.state === "suspended") await ctx.resume();
    const buf = ctx.createBuffer(1, mastered.samples.length, sr);
    buf.getChannelData(0).set(mastered.samples);
    const src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination);

    const vid = $("#dub-video-el");
    if (vid && !vid.hidden) { vid.currentTime = 0; void vid.play(); }
    src.start();

    if (dubWavUrl) URL.revokeObjectURL(dubWavUrl);
    dubWavUrl = URL.createObjectURL(encodeWav(mastered.samples, sr));
    $("#btn-dl-dub").disabled = false;
    st.textContent = `Dubbed ${cues.length} cues (${(mastered.samples.length / sr).toFixed(1)}s, ${stretched} WSOLA-fitted, -16.0 LUFS).`;
  } catch (err) {
    st.textContent = `Dubbing error: ${err instanceof Error ? err.message : String(err)}`;
  } finally {
    btn.disabled = false;
  }
});
$("#btn-dl-dub")?.addEventListener("click", () => {
  if (!dubWavUrl) return;
  const a = document.createElement("a"); a.href = dubWavUrl; a.download = "voxloom-dubbed.wav"; a.click();
});

// ---- Tab 2: NotebookLM-style Article -> Stereo Podcast ----
let podWavUrl = null, podSrt = "";
$("#btn-scriptify")?.addEventListener("click", () => {
  const raw = $("#pod-article").value.trim();
  if (!raw) return;
  const lang = detectLang(raw);
  const paras = raw.replace(/^#+\s*/gm, "").split(/\n{2,}/).map((p) => p.replace(/\s+/g, " ").trim()).filter((p) => p.length > 15);
  const lines = [];
  if (lang === "tr") {
    lines.push(`[Host]: Merhaba, sesli özete hoş geldiniz! [breath] Bugün çok önemli bir başlığı konuşuyoruz.`);
    paras.slice(0, 5).forEach((p, i) => {
      lines.push(i % 2 === 0 ? `[Guest]: Kesinlikle! ${p.slice(0, 210)}` : `[Host]: Harika bir nokta. [pause 220ms] ${p.slice(0, 210)}`);
    });
    lines.push(`[Host]: Dinlediğiniz için teşekkürler, sonraki bölümde görüşmek üzere!`);
  } else {
    lines.push(`[Host]: Welcome to the deep dive! [breath] Today we are unpacking a fascinating topic.`);
    paras.slice(0, 5).forEach((p, i) => {
      lines.push(i % 2 === 0 ? `[Guest]: Right, here is the key insight: ${p.slice(0, 210)}` : `[Host]: That connects straight to this point. [pause 220ms] ${p.slice(0, 210)}`);
    });
    lines.push(`[Host]: Thanks for listening, see you next time!`);
  }
  $("#pod-script").value = lines.join("\n");
  $("#pod-status").textContent = `Generated ${lines.length} conversational turns (${lang.toUpperCase()}). Click Render Stereo Podcast to synthesize.`;
});

$("#btn-render-pod")?.addEventListener("click", async (e) => {
  const btn = e.currentTarget, st = $("#pod-status");
  const lines = $("#pod-script").value.trim().split("\n").map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return;
  const hostId = $("#pod-host").value, guestId = $("#pod-guest").value;
  const turns = lines.map((line, i) => {
    const m = line.match(/^\[([^\]]+)\]\s*:\s*(.+)$/);
    const speaker = m ? m[1].trim() : (i % 2 === 0 ? "Host" : "Guest");
    const isHost = speaker.toLowerCase() === "host" || i % 2 === 0;
    return { speaker, text: m ? m[2].trim() : line, voiceId: isHost ? hostId : guestId, pan: isHost ? -0.24 : 0.24 };
  });

  try {
    btn.disabled = true;
    const rendered = [];
    let sr = 24000;
    for (let i = 0; i < turns.length; i++) {
      const t = turns[i];
      const vObj = VOICES.find((v) => v.id === t.voiceId) || VOICES[0];
      const norm = normalizeText(t.text, vObj.lang).normalized;
      st.textContent = `Rendering turn ${i + 1}/${turns.length} (${t.speaker} -> ${vObj.id})...`;
      const res = await synthesizeVoicePcm(norm, vObj, 1.0, (m) => { st.textContent = m; });
      if (i === 0) sr = res.sampleRate;
      rendered.push({ ...t, text: norm, pcm: applyEdgeFades(res.pcm, sr, 10), pauseMs: 360 });
    }

    let total = 0;
    rendered.forEach((r) => { total += r.pcm.length + Math.round((r.pauseMs / 1000) * sr); });
    const left = new Float32Array(total), right = new Float32Array(total), cues = [];
    let off = 0;
    rendered.forEach((r, idx) => {
      const sSec = off / sr;
      const ang = ((r.pan + 1) * Math.PI) / 4, gL = Math.cos(ang), gR = Math.sin(ang);
      for (let j = 0; j < r.pcm.length; j++) { left[off + j] = r.pcm[j] * gL; right[off + j] = r.pcm[j] * gR; }
      off += r.pcm.length;
      cues.push({ index: idx + 1, speaker: r.speaker, text: r.text, startSec: sSec, endSec: off / sr });
      const gap = Math.round((r.pauseMs / 1000) * sr);
      left.set(applyEdgeFades(genPinkNoise(gap, sr, -62, 0x3100 + idx), sr, 16), off);
      right.set(applyEdgeFades(genPinkNoise(gap, sr, -62, 0x7200 + idx), sr, 16), off);
      off += gap;
    });

    const mL = masterPcm(left, sr, "warm").samples;
    const mR = masterPcm(right, sr, "warm").samples;
    const ctx = getAudioCtx(); if (ctx.state === "suspended") await ctx.resume();
    const sBuf = ctx.createBuffer(2, mL.length, sr);
    sBuf.getChannelData(0).set(mL); sBuf.getChannelData(1).set(mR);
    const src = ctx.createBufferSource(); src.buffer = sBuf; src.connect(ctx.destination); src.start();

    if (podWavUrl) URL.revokeObjectURL(podWavUrl);
    podWavUrl = URL.createObjectURL(encodeStereoWav(mL, mR, sr));
    podSrt = buildSrt(cues);
    $("#btn-dl-pod-wav").disabled = false;
    $("#btn-dl-pod-srt").disabled = false;
    st.textContent = `Stereo podcast ready (${(mL.length / sr).toFixed(1)}s, 2ch WAV, ${cues.length} SRT speaker cues).`;
  } catch (err) {
    st.textContent = `Podcast render error: ${err instanceof Error ? err.message : String(err)}`;
  } finally {
    btn.disabled = false;
  }
});
$("#btn-dl-pod-wav")?.addEventListener("click", () => {
  if (!podWavUrl) return;
  const a = document.createElement("a"); a.href = podWavUrl; a.download = "voxloom-podify-stereo.wav"; a.click();
});
$("#btn-dl-pod-srt")?.addEventListener("click", () => {
  if (!podSrt) return;
  const u = URL.createObjectURL(new Blob([podSrt], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a"); a.href = u; a.download = "voxloom-podify.srt"; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
});

// ---- Tab 3: Blind A/B Voice Arena ----
const ARENA_PROMPTS = [
  { lang: "tr", voice: "tr_fahrettin", text: "Saat 14:30 itibarıyla yeni sistem %98 hızla devreye alındı. Şimdi doğal konuşma tonunu karşılaştırıyoruz." },
  { lang: "en", voice: "af_heart", text: "Release v0.6.0 shipped at 19:05 with warm studio mastering and dynamic sibilance control." },
  { lang: "tr", voice: "tr_dfki", text: "Dr. Ayşe 15.03.2026 tarihli ₺1.250 raporunu iki dakikada tamamladı." },
];
let arenaRound = 0, arenaWins = 0, arenaTotal = 0, voxSlot = Math.random() < 0.5 ? "x" : "y", voted = false;

function currentArena() { return ARENA_PROMPTS[arenaRound % ARENA_PROMPTS.length]; }
function setupArenaRound() {
  voted = false;
  voxSlot = Math.random() < 0.5 ? "x" : "y";
  $("#arena-prompt").textContent = currentArena().text;
  $("#arena-round").textContent = `ROUND ${arenaRound + 1}`;
  $("#arena-status").textContent = "Play Mystery X and Mystery Y, then cast your blind vote.";
}
async function playArenaSlot(slot) {
  const item = currentArena(), st = $("#arena-status");
  if (slot !== voxSlot) {
    if (!("speechSynthesis" in window)) { st.textContent = "Browser TTS unavailable here."; return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(item.text);
    u.lang = item.lang === "tr" ? "tr-TR" : "en-US";
    st.textContent = `Playing Mystery ${slot.toUpperCase()}...`;
    window.speechSynthesis.speak(u);
    return;
  }
  const vObj = VOICES.find((v) => v.id === item.voice) || VOICES[0];
  st.textContent = `Preparing Mystery ${slot.toUpperCase()}...`;
  const norm = normalizeText(item.text, item.lang).normalized;
  const res = await synthesizeVoicePcm(norm, vObj, 1.0, (m) => { st.textContent = `Mystery ${slot.toUpperCase()}: ${m}`; });
  const mastered = masterPcm(res.pcm, res.sampleRate, "warm");
  const ctx = getAudioCtx(); if (ctx.state === "suspended") await ctx.resume();
  const b = ctx.createBuffer(1, mastered.samples.length, res.sampleRate);
  b.getChannelData(0).set(mastered.samples);
  const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start();
  st.textContent = `Playing Mystery ${slot.toUpperCase()}...`;
}
function castArenaVote(pick) {
  if (voted) return;
  voted = true;
  arenaTotal++;
  const pickedVox = pick === voxSlot;
  if (pickedVox) arenaWins++;
  $("#arena-score").textContent = `VOXLOOM WINS: ${arenaWins} / ${arenaTotal}`;
  $("#arena-status").textContent = `Revealed: Mystery ${voxSlot.toUpperCase()} was VoxLoom Neural + DSP v2 (${currentArena().voice}), Mystery ${voxSlot === "x" ? "Y" : "X"} was raw Browser TTS. You picked ${pickedVox ? "VoxLoom!" : "Browser TTS."}`;
}
$("#arena-play-x")?.addEventListener("click", () => void playArenaSlot("x"));
$("#arena-play-y")?.addEventListener("click", () => void playArenaSlot("y"));
$("#arena-vote-x")?.addEventListener("click", () => castArenaVote("x"));
$("#arena-vote-y")?.addEventListener("click", () => castArenaVote("y"));
$("#arena-next")?.addEventListener("click", () => { arenaRound++; setupArenaRound(); });
setupArenaRound();
