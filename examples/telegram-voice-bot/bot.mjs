/**
 * VoxLoom Zero-Dependency Telegram Voice Note Bot (Node 20+)
 *
 * Replies to `/speak <text>` with a real Telegram voice note (`sendVoice` Ogg Opus
 * if ffmpeg is installed, or `sendAudio` WAV with zero dependencies).
 *
 * Usage:
 *   1. npx voxloom serve --port 8880
 *   2. TELEGRAM_BOT_TOKEN=... node bot.mjs
 */
const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const VOXLOOM_URL = (process.env.VOXLOOM_URL || "http://127.0.0.1:8880").replace(/\/+$/, "");
const FORMAT = process.env.VOXLOOM_TG_FORMAT || "wav"; // set "opus" when ffmpeg is installed for native voice bubbles

if (!TOKEN) {
  console.error("Set TELEGRAM_BOT_TOKEN environment variable before starting.");
  process.exit(1);
}

const TG = `https://api.telegram.org/bot${TOKEN}`;
let offset = 0;

async function handleMessage(msg) {
  const text = (msg.text || "").trim();
  if (!text.startsWith("/speak ")) return;
  const prompt = text.slice(7).trim();
  if (!prompt) return;

  const speechRes = await fetch(`${VOXLOOM_URL}/v1/audio/speech`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      input: prompt,
      lang: "auto",
      profile: "warm",
      auto_prosody: true,
      response_format: FORMAT,
    }),
  });
  if (!speechRes.ok) {
    throw new Error(`VoxLoom HTTP ${speechRes.status}`);
  }
  const bytes = new Uint8Array(await speechRes.arrayBuffer());
  const form = new FormData();
  form.set("chat_id", String(msg.chat.id));
  const field = FORMAT === "opus" ? "voice" : "audio";
  const fileName = FORMAT === "opus" ? "voxloom.ogg" : "voxloom.wav";
  const mime = FORMAT === "opus" ? "audio/ogg" : "audio/wav";
  form.set(field, new Blob([bytes], { type: mime }), fileName);

  const endpoint = FORMAT === "opus" ? "sendVoice" : "sendAudio";
  await fetch(`${TG}/${endpoint}`, { method: "POST", body: form });
}

async function poll() {
  console.log(`VoxLoom Telegram Bot polling (${FORMAT}) -> ${VOXLOOM_URL}`);
  while (true) {
    try {
      const res = await fetch(`${TG}/getUpdates?timeout=25&offset=${offset}`);
      const data = await res.json();
      for (const upd of data.result || []) {
        offset = upd.update_id + 1;
        if (upd.message) await handleMessage(upd.message);
      }
    } catch (err) {
      console.error("Poll error:", err instanceof Error ? err.message : String(err));
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

void poll();
