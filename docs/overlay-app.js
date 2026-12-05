import {
  VOICES,
  buildVisemesClient,
  getAudioCtx,
  masterPcm,
  normalizeText,
  synthesizeSfxClient,
  synthesizeVoicePcm,
} from "./audio-core.js";

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(window.location.search);

if (params.get("bg") === "transparent" || params.get("obs") === "1") {
  document.body.classList.add("obs-transparent");
}

const voiceSel = $("#obs-voice");
if (voiceSel && params.get("voice")) {
  voiceSel.value = params.get("voice");
}

function updateObsUrl() {
  const url = new URL(window.location.href);
  url.searchParams.set("bg", "transparent");
  url.searchParams.set("voice", voiceSel?.value || "tr_fahrettin");
  const out = $("#obs-url-preview");
  if (out) out.textContent = url.toString();
}
updateObsUrl();
voiceSel?.addEventListener("change", updateObsUrl);

$("#btn-obs-copy")?.addEventListener("click", async (e) => {
  const url = $("#obs-url-preview")?.textContent || "";
  try { await navigator.clipboard.writeText(url); } catch {}
  const btn = e.currentTarget;
  const prev = btn.textContent;
  btn.textContent = "Copied OBS URL";
  setTimeout(() => { btn.textContent = prev; }, 1400);
});

const queue = [];
let speaking = false;

async function processQueue() {
  if (speaking || queue.length === 0) return;
  speaking = true;
  const item = queue.shift();
  const dock = $("#alert-dock");
  const mouth = $("#obs-mouth");
  const st = $("#obs-status");

  try {
    $("#obs-dock-meta").textContent = `${item.sender} · ${item.voiceId}`;
    $("#obs-dock-text").textContent = item.text;
    dock.classList.remove("is-idle");

    const vObj = VOICES.find((v) => v.id === item.voiceId) || VOICES[0];
    const norm = normalizeText(item.text, vObj.lang).normalized;
    if (st) st.textContent = `Synthesizing alert for ${item.sender}...`;

    const chime = synthesizeSfxClient("notification", 24000);
    const res = await synthesizeVoicePcm(norm, vObj, 1.0, (m) => { if (st) st.textContent = m; });
    const mastered = masterPcm(res.pcm, res.sampleRate, "broadcast");
    const vis = buildVisemesClient(norm, mastered.samples, res.sampleRate);

    const ctx = getAudioCtx();
    if (ctx.state === "suspended") await ctx.resume();

    // Play brief notification chime before speech
    const cBuf = ctx.createBuffer(1, chime.length, 24000);
    cBuf.getChannelData(0).set(chime);
    const cSrc = ctx.createBufferSource();
    cSrc.buffer = cBuf;
    cSrc.connect(ctx.destination);
    cSrc.start();

    await new Promise((r) => setTimeout(r, 380));

    const sBuf = ctx.createBuffer(1, mastered.samples.length, res.sampleRate);
    sBuf.getChannelData(0).set(mastered.samples);
    const sSrc = ctx.createBufferSource();
    sSrc.buffer = sBuf;
    sSrc.connect(ctx.destination);

    const startSec = ctx.currentTime;
    let raf = 0;
    function animMouth() {
      const el = ctx.currentTime - startSec;
      const frame = vis.frames[Math.min(vis.frames.length - 1, Math.max(0, Math.floor(el * vis.fps)))];
      const open = frame ? frame.openness : 0.1;
      const h = 3 + open * 18;
      if (mouth) mouth.setAttribute("d", `M 28 62 Q 50 ${62 - h * 0.45} 72 62 Q 50 ${62 + h} 28 62 Z`);
      raf = requestAnimationFrame(animMouth);
    }
    animMouth();

    await new Promise((done) => {
      sSrc.onended = () => {
        cancelAnimationFrame(raf);
        if (mouth) mouth.setAttribute("d", "M 28 62 Q 50 58 72 62 Q 50 66 28 62 Z");
        done();
      };
      sSrc.start();
    });

    if (st) st.textContent = `Alert completed (${(mastered.samples.length / res.sampleRate).toFixed(1)}s, -16.0 LUFS).`;
  } catch (err) {
    if (st) st.textContent = `Overlay error: ${err instanceof Error ? err.message : String(err)}`;
  } finally {
    setTimeout(() => {
      if (queue.length === 0) dock.classList.add("is-idle");
    }, 900);
    speaking = false;
    void processQueue();
  }
}

$("#btn-obs-test")?.addEventListener("click", () => {
  queue.push({
    sender: $("#obs-sender").value.trim() || "Viewer",
    text: $("#obs-msg").value.trim() || "Merhaba!",
    voiceId: voiceSel?.value || "tr_fahrettin",
  });
  void processQueue();
});

// Listen for cross-tab or bot-triggered alerts via BroadcastChannel
try {
  const bc = new BroadcastChannel("voxloom-overlay-alerts");
  bc.onmessage = (ev) => {
    if (ev.data && typeof ev.data.text === "string") {
      queue.push({
        sender: ev.data.sender || "Live Chat",
        text: ev.data.text,
        voiceId: ev.data.voice || voiceSel?.value || "tr_fahrettin",
      });
      void processQueue();
    }
  };
} catch {}
