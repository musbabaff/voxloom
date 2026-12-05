import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { chunkSpeechText } from "./chunker.js";
import { runDoctor } from "./doctor.js";
import { dubSubtitles } from "./dubbing.js";
import { VoxLoom } from "./engine.js";
import { normalizeSpeechText } from "./normalizer.js";
import { podifySource } from "./podify.js";
import { listPullableVoices, listPulledModels, pullVoiceModel } from "./pull.js";
import { VOICE_RECIPES } from "./recipes.js";
import { listSfxNames, synthesizeSfx, type SfxName } from "./sfx.js";
import type { AudioFormat, BackendId, EnvironmentPreset, MasteringProfile } from "./types.js";
import { generateVisemes } from "./visemes.js";
import { ELEVENLABS_VOICE_ALIASES, listVoices, OPENAI_VOICE_ALIASES, VOICE_CATALOG } from "./voices.js";
import { decodeWav, encodeAlaw, encodeMulaw, encodePcm16, encodeWav, getAudioContentType } from "./wav.js";
import { attachVoxLoomWebSocket } from "./ws.js";
import { isolateVoice, resamplePcm } from "./dsp.js";

export interface VoxLoomServerOptions {
  readonly engine?: VoxLoom;
  readonly host?: string;
  readonly port?: number;
  readonly maxBodyBytes?: number;
}

export interface RunningVoxLoomServer {
  readonly server: Server;
  readonly host: string;
  readonly port: number;
  readonly url: string;
  close(): Promise<void>;
}

const MAX_DEFAULT_BODY_BYTES = 1024 * 1024; // 1 MiB

function setCorsHeaders(res: ServerResponse): void {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader(
    "Access-Control-Expose-Headers",
    "X-VoxLoom-Voice, X-VoxLoom-Lang, X-VoxLoom-Backend, X-VoxLoom-Lufs, X-VoxLoom-Peak-Db, X-VoxLoom-Duration-Sec, X-VoxLoom-Elapsed-Ms, X-VoxLoom-Cache, X-VoxLoom-Channels",
  );
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Content-Length", Buffer.byteLength(body));
  res.end(body);
}

async function readJsonBody(req: IncomingMessage, maxBytes: number): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let total = 0;

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array);
    total += buf.byteLength;
    if (total > maxBytes) {
      const err = new Error(`Request body exceeded limit of ${maxBytes} bytes.`);
      (err as Error & { statusCode?: number }).statusCode = 413;
      throw err;
    }
    chunks.push(buf);
  }

  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const err = new Error("Invalid JSON request body.");
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    const err = new Error("Request body must be a JSON object.");
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }
  return parsed as Record<string, unknown>;
}

const LOCAL_STUDIO_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>VoxLoom Local Speech Server</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; background: #ECEEF0; color: #111316; max-width: 720px; margin: 40px auto; padding: 0 20px; line-height: 1.5; }
  h1 { font-size: 1.6rem; margin-bottom: 0.25rem; }
  p { color: #4B525C; margin-top: 0; }
  textarea, select, input, button { font: inherit; }
  textarea { width: 100%; min-height: 110px; padding: 12px; border: 1px solid #C8CDD4; background: #fff; box-sizing: border-box; }
  .row { display: flex; gap: 10px; margin: 12px 0; flex-wrap: wrap; }
  select, input { padding: 8px 10px; border: 1px solid #C8CDD4; background: #fff; }
  button { background: #111316; color: #ECEEF0; border: 0; padding: 9px 18px; cursor: pointer; }
  button:hover { background: #C93B14; }
  pre { background: #14171C; color: #ECEEF0; padding: 14px; overflow-x: auto; font-size: 0.85rem; }
  audio { width: 100%; margin-top: 14px; }
</style>
</head>
<body>
  <h1>VoxLoom Local Speech Server</h1>
  <p>OpenAI-compatible <code>POST /v1/audio/speech</code> · <code>GET /v1/voices</code> · <code>POST /v1/normalize</code></p>
  <textarea id="txt">Merhaba! Saat 14:30 itibarıyla voxloom %100 yerel ve ₺0 maliyetle konuşuyor.</textarea>
  <div class="row">
    <select id="voice"><option value="auto">Auto (by language)</option></select>
    <input id="speed" type="number" min="0.5" max="2.0" step="0.05" value="1.0" style="width:84px" />
    <button id="norm">Normalize Only</button>
    <button id="speak">Synthesize WAV</button>
  </div>
  <audio id="player" controls></audio>
  <pre id="out">Ready.</pre>
  <script>
    fetch('/v1/voices').then(r => r.json()).then(d => {
      const sel = document.getElementById('voice');
      for (const v of d.voices) {
        const opt = document.createElement('option');
        opt.value = v.id;
        opt.textContent = v.id + ' — ' + v.languageName + ' (' + v.backend + ')';
        sel.appendChild(opt);
      }
    });
    document.getElementById('norm').onclick = async () => {
      const res = await fetch('/v1/normalize', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ input: document.getElementById('txt').value }) });
      document.getElementById('out').textContent = JSON.stringify(await res.json(), null, 2);
    };
    document.getElementById('speak').onclick = async () => {
      const out = document.getElementById('out');
      out.textContent = 'Synthesizing...';
      const res = await fetch('/v1/audio/speech', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ input: document.getElementById('txt').value, voice: document.getElementById('voice').value, speed: Number(document.getElementById('speed').value) || 1.0 })
      });
      if (!res.ok) { out.textContent = await res.text(); return; }
      const blob = await res.blob();
      document.getElementById('player').src = URL.createObjectURL(blob);
      document.getElementById('player').play();
      out.textContent = 'Voice: ' + res.headers.get('X-VoxLoom-Voice') + ' | Lang: ' + res.headers.get('X-VoxLoom-Lang') + ' | Output: ' + res.headers.get('X-VoxLoom-Lufs') + ' LUFS | Peak: ' + res.headers.get('X-VoxLoom-Peak-Db') + ' dB';
    };
  </script>
</body>
</html>`;

/**
 * Creates a Node HTTP server exposing an OpenAI-compatible `/v1/audio/speech`
 * endpoint plus `/v1/voices`, `/v1/normalize`, `/health`, and a local studio UI.
 */
export function createVoxLoomServer(options: VoxLoomServerOptions = {}): Server {
  const engine = options.engine ?? new VoxLoom();
  const maxBodyBytes = options.maxBodyBytes ?? MAX_DEFAULT_BODY_BYTES;

  const server = createServer((req, res) => {
    void handleRequest(req, res, engine, maxBodyBytes);
  });
  attachVoxLoomWebSocket(server, engine);
  return server;
}

async function handleRequest(
  req: IncomingMessage,
  res: ServerResponse,
  engine: VoxLoom,
  maxBodyBytes: number,
): Promise<void> {
  setCorsHeaders(res);

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  const path = url.pathname;

  try {
    if (req.method === "GET" && path === "/") {
      res.statusCode = 200;
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(LOCAL_STUDIO_HTML);
      return;
    }

    if (req.method === "GET" && path === "/health") {
      sendJson(res, 200, {
        status: "ok",
        service: "voxloom",
        version: "1.0.0",
        voices: VOICE_CATALOG.length,
        recipes: VOICE_RECIPES.length,
        websocket: "/v1/text-to-speech/:voice_id/stream-input",
        cache: engine.getCacheStats() ?? null,
      });
      return;
    }

    if (req.method === "GET" && path === "/v1/recipes") {
      sendJson(res, 200, { recipes: VOICE_RECIPES, total: VOICE_RECIPES.length });
      return;
    }

    if (req.method === "POST" && path === "/v1/audio/sfx") {
      const body = await readJsonBody(req, maxBodyBytes);
      const rawName = typeof body["name"] === "string" ? body["name"].toLowerCase() : "whoosh";
      const valid = listSfxNames().includes(rawName as SfxName) ? (rawName as SfxName) : "whoosh";
      const dur = typeof body["durationSec"] === "number" ? Math.max(0.1, Math.min(10, body["durationSec"])) : undefined;
      const sr = typeof body["sampleRate"] === "number" ? body["sampleRate"] : 24000;
      const sfx = synthesizeSfx(valid, sr, dur);
      const wav = encodeWav(sfx.samples, sfx.sampleRate);
      res.statusCode = 200;
      res.setHeader("Content-Type", "audio/wav");
      res.setHeader("Content-Length", wav.byteLength);
      res.end(Buffer.from(wav));
      return;
    }

    if (req.method === "POST" && path === "/v1/audio/isolate") {
      const body = await readJsonBody(req, maxBodyBytes * 8);
      const b64 = typeof body["audioBase64"] === "string" ? body["audioBase64"] : "";
      if (!b64) {
        sendJson(res, 400, { error: { message: "Field 'audioBase64' (base64 WAV) is required." } });
        return;
      }
      const decoded = decodeWav(new Uint8Array(Buffer.from(b64, "base64")));
      const iso = isolateVoice(decoded.samples, decoded.sampleRate, {
        noiseReductionDb: typeof body["noiseReductionDb"] === "number" ? body["noiseReductionDb"] : -28,
        profile: typeof body["profile"] === "string" ? (body["profile"] as MasteringProfile) : "warm",
      });
      const wav = encodeWav(iso.samples, iso.sampleRate);
      res.statusCode = 200;
      res.setHeader("Content-Type", "audio/wav");
      res.setHeader("Content-Length", wav.byteLength);
      res.setHeader("X-VoxLoom-Noise-Floor-Db", String(iso.noiseFloorDb));
      res.setHeader("X-VoxLoom-Lufs", String(iso.metrics.outputLufs));
      res.end(Buffer.from(wav));
      return;
    }

    if (req.method === "GET" && path === "/v1/models") {
      const installed = await listPulledModels();
      sendJson(res, 200, {
        installed,
        pullableCount: listPullableVoices().length,
      });
      return;
    }

    if (req.method === "POST" && path === "/v1/models/pull") {
      const body = await readJsonBody(req, maxBodyBytes);
      const voice = typeof body["voice"] === "string" ? body["voice"] : "";
      if (!voice.trim()) {
        sendJson(res, 400, { error: { message: "Field 'voice' (e.g. 'tr_fahrettin') is required." } });
        return;
      }
      const resPull = await pullVoiceModel(voice, { force: body["force"] === true });
      sendJson(res, 200, resPull);
      return;
    }

    if (req.method === "GET" && path === "/v1/doctor") {
      sendJson(res, 200, await runDoctor());
      return;
    }

    if (req.method === "GET" && path === "/v1/cache/stats") {
      sendJson(res, 200, engine.getCacheStats() ?? { enabled: false, hits: 0, misses: 0, entries: 0 });
      return;
    }

    if (req.method === "GET" && path === "/v1/voices") {
      const lang = url.searchParams.get("lang") ?? undefined;
      const backend = (url.searchParams.get("backend") ?? undefined) as BackendId | undefined;
      const gender = (url.searchParams.get("gender") ?? undefined) as "female" | "male" | "neutral" | undefined;
      const webgpuParam = url.searchParams.get("webgpu");
      const browserWebGpu =
        webgpuParam === "true" ? true : webgpuParam === "false" ? false : undefined;

      const voices = listVoices({ lang, backend, gender, browserWebGpu }).map((v) => ({
        ...v,
        voice_id: v.id,
        labels: { language: v.lang, gender: v.gender, backend: v.backend },
      }));
      sendJson(res, 200, {
        count: voices.length,
        voices,
        openaiAliases: OPENAI_VOICE_ALIASES,
        elevenlabsAliases: ELEVENLABS_VOICE_ALIASES,
      });
      return;
    }

    if (req.method === "POST" && path === "/v1/normalize") {
      const body = await readJsonBody(req, maxBodyBytes);
      const input = typeof body["input"] === "string" ? body["input"] : typeof body["text"] === "string" ? body["text"] : "";
      if (!input.trim()) {
        sendJson(res, 400, { error: { message: "Field 'input' (non-empty string) is required." } });
        return;
      }
      const lang = typeof body["lang"] === "string" ? body["lang"] : "auto";
      const lexicon =
        body["lexicon"] && typeof body["lexicon"] === "object" && !Array.isArray(body["lexicon"])
          ? (body["lexicon"] as Record<string, string>)
          : undefined;
      const useDefaultLexicon = body["use_default_lexicon"] === true;
      const norm = normalizeSpeechText(input, { lang, lexicon, useDefaultLexicon });
      const chunks = chunkSpeechText(norm.normalized);
      sendJson(res, 200, { ...norm, chunks });
      return;
    }

    if (req.method === "POST" && path === "/v1/dub") {
      const body = await readJsonBody(req, maxBodyBytes);
      const srt = typeof body["srt"] === "string" ? body["srt"] : "";
      if (!srt.trim()) {
        sendJson(res, 400, { error: { message: "Field 'srt' (non-empty SRT/VTT string) is required." } });
        return;
      }
      const voice = typeof body["voice"] === "string" ? body["voice"] : undefined;
      const lang = typeof body["lang"] === "string" ? body["lang"] : "auto";
      const maxSpeedup = typeof body["maxSpeedup"] === "number" ? body["maxSpeedup"] : undefined;
      const dubbed = await dubSubtitles(engine, srt, { voice, lang, maxSpeedup });
      if (body["response_format"] === "json") {
        sendJson(res, 200, {
          sampleRate: dubbed.sampleRate,
          metrics: dubbed.metrics,
          stats: dubbed.stats,
          srt: dubbed.srt,
          audioBase64: Buffer.from(dubbed.audio).toString("base64"),
        });
        return;
      }
      res.statusCode = 200;
      res.setHeader("Content-Type", "audio/wav");
      res.setHeader("Content-Length", dubbed.audio.byteLength);
      res.setHeader("X-VoxLoom-Lufs", String(dubbed.metrics.outputLufs));
      res.end(Buffer.from(dubbed.audio));
      return;
    }

    if (req.method === "POST" && path === "/v1/podify") {
      const body = await readJsonBody(req, maxBodyBytes);
      const source = typeof body["url"] === "string" ? body["url"] : typeof body["text"] === "string" ? body["text"] : "";
      if (!source.trim()) {
        sendJson(res, 400, { error: { message: "Field 'text' or 'url' is required." } });
        return;
      }
      const lang = typeof body["lang"] === "string" ? body["lang"] : "auto";
      const stereo = body["stereo"] !== false;
      const llmUrl = typeof body["llm_url"] === "string" ? body["llm_url"] : undefined;
      const pod = await podifySource(engine, source, { lang, stereo, llmUrl });
      if (body["response_format"] === "json") {
        sendJson(res, 200, {
          script: pod.script,
          turnCount: pod.turnCount,
          channels: pod.channels ?? 2,
          metrics: pod.metrics,
          srt: pod.srt,
          vtt: pod.vtt,
          audioBase64: Buffer.from(pod.audio).toString("base64"),
        });
        return;
      }
      res.statusCode = 200;
      res.setHeader("Content-Type", "audio/wav");
      res.setHeader("Content-Length", pod.audio.byteLength);
      res.setHeader("X-VoxLoom-Channels", String(pod.channels ?? 2));
      res.end(Buffer.from(pod.audio));
      return;
    }

    if (req.method === "POST" && path === "/v1/audio/stream") {
      const body = await readJsonBody(req, maxBodyBytes);
      const input = typeof body["input"] === "string" ? body["input"] : typeof body["text"] === "string" ? body["text"] : "";
      if (!input.trim()) {
        sendJson(res, 400, { error: { message: "Field 'input' (non-empty string) is required." } });
        return;
      }

      const voice = typeof body["voice"] === "string" ? body["voice"] : undefined;
      const lang = typeof body["lang"] === "string" ? body["lang"] : "auto";
      const speed = typeof body["speed"] === "number" ? body["speed"] : undefined;
      const profile = typeof body["profile"] === "string" ? (body["profile"] as MasteringProfile) : undefined;
      const master = body["master"] === false ? false : profile ? { enabled: true, profile } : true;
      const lexicon =
        body["lexicon"] && typeof body["lexicon"] === "object" && !Array.isArray(body["lexicon"])
          ? (body["lexicon"] as Record<string, string>)
          : undefined;
      const instruct = typeof body["instruct"] === "string" ? body["instruct"] : undefined;
      const emotion = typeof body["emotion"] === "string" ? body["emotion"] : undefined;
      const exaggeration = typeof body["exaggeration"] === "number" ? body["exaggeration"] : undefined;
      const referenceAudio = typeof body["reference_audio"] === "string" ? body["reference_audio"] : undefined;

      res.statusCode = 200;
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      for await (const chunk of engine.stream({
        text: input,
        voice,
        lang,
        speed,
        master,
        lexicon,
        instruct,
        emotion,
        exaggeration,
        referenceAudio,
      })) {
        const eventPayload = JSON.stringify({
          index: chunk.index,
          total: chunk.total,
          text: chunk.text,
          sampleRate: chunk.sampleRate,
          startSec: chunk.startSec,
          endSec: chunk.endSec,
          audioBase64: Buffer.from(chunk.wav).toString("base64"),
        });
        res.write(`event: chunk\ndata: ${eventPayload}\n\n`);
      }
      res.write(`event: done\ndata: {"done":true}\n\n`);
      res.end();
      return;
    }

    // ---- ElevenLabs Drop-In Compatible Endpoints (/v1/text-to-speech/:voice_id[/stream|/with-timestamps]) ----
    const elevenMatch =
      req.method === "POST"
        ? path.match(/^\/v1\/text-to-speech\/([^/]+?)(?:\/(stream|with-timestamps))?$/)
        : null;
    if (elevenMatch) {
      const voiceParam = decodeURIComponent(elevenMatch[1] ?? "auto");
      const subRoute = elevenMatch[2];
      const body = await readJsonBody(req, maxBodyBytes);
      const text = typeof body["text"] === "string" ? body["text"] : "";
      if (!text.trim()) {
        sendJson(res, 400, { detail: { status: "invalid_request", message: "Field 'text' is required." } });
        return;
      }
      const settings =
        body["voice_settings"] && typeof body["voice_settings"] === "object"
          ? (body["voice_settings"] as Record<string, unknown>)
          : {};
      const speed = typeof settings["speed"] === "number" ? settings["speed"] : undefined;
      const exaggeration = typeof settings["style"] === "number" ? settings["style"] : undefined;
      const lang = typeof body["language_code"] === "string" ? body["language_code"] : "auto";
      const outFmt = (url.searchParams.get("output_format") ?? "").toLowerCase();
      const format: AudioFormat = outFmt.startsWith("ulaw") || outFmt === "mulaw"
        ? "mulaw"
        : outFmt.startsWith("alaw")
          ? "alaw"
          : outFmt.startsWith("pcm")
            ? "pcm"
            : outFmt.startsWith("mp3")
              ? "mp3"
              : outFmt.startsWith("opus")
                ? "opus"
                : "wav";
      const sampleRate = outFmt.startsWith("ulaw_8000") || outFmt.startsWith("alaw_8000")
        ? 8000
        : outFmt.startsWith("pcm_")
          ? Number(outFmt.slice(4)) || undefined
          : undefined;

      if (subRoute === "stream") {
        res.statusCode = 200;
        res.setHeader("Content-Type", getAudioContentType(format));
        res.setHeader("Transfer-Encoding", "chunked");
        res.setHeader("X-VoxLoom-Compat", "elevenlabs");
        res.setHeader("X-VoxLoom-Stream", "chunked");
        for await (const chunk of engine.stream({ text, voice: voiceParam, lang, speed, exaggeration, sampleRate })) {
          const outBytes =
            format === "pcm"
              ? encodePcm16(chunk.pcm)
              : format === "mulaw"
                ? encodeMulaw(chunk.sampleRate === 8000 ? chunk.pcm : resamplePcm(chunk.pcm, chunk.sampleRate, 8000))
                : format === "alaw"
                  ? encodeAlaw(chunk.sampleRate === 8000 ? chunk.pcm : resamplePcm(chunk.pcm, chunk.sampleRate, 8000))
                  : chunk.wav;
          res.write(Buffer.from(outBytes));
        }
        res.end();
        return;
      }

      const result = await engine.speak({ text, voice: voiceParam, lang, speed, exaggeration, format, sampleRate });

      if (subRoute === "with-timestamps") {
        const visemes = generateVisemes(result.normalizedText, result.pcm, result.sampleRate, result.timestamps);
        const chars = [...result.normalizedText];
        const totalDur = Math.max(0.05, result.metrics.durationSec);
        const step = totalDur / Math.max(1, chars.length);
        sendJson(res, 200, {
          audio_base64: Buffer.from(result.audio).toString("base64"),
          alignment: {
            characters: chars,
            character_start_times_seconds: chars.map((_, idx) => Number((idx * step).toFixed(3))),
            character_end_times_seconds: chars.map((_, idx) => Number(((idx + 1) * step).toFixed(3))),
          },
          voice: result.voice,
          lang: result.lang,
          sampleRate: result.sampleRate,
          metrics: result.metrics,
          timestamps: result.timestamps,
          visemes,
          srt: result.srt,
          vtt: result.vtt,
        });
        return;
      }

      res.statusCode = 200;
      res.setHeader("Content-Type", getAudioContentType(format));
      res.setHeader("Content-Length", result.audio.byteLength);
      res.setHeader("X-VoxLoom-Compat", "elevenlabs");
      res.setHeader("X-VoxLoom-Voice", result.voice);
      res.setHeader("X-VoxLoom-Lang", result.lang);
      res.setHeader("X-VoxLoom-Lufs", String(result.metrics.outputLufs));
      res.setHeader("X-VoxLoom-Cache", result.cached ? "HIT" : "MISS");
      res.end(Buffer.from(result.audio));
      return;
    }

    if (req.method === "POST" && path === "/v1/audio/speech") {
      const body = await readJsonBody(req, maxBodyBytes);
      const input = typeof body["input"] === "string" ? body["input"] : typeof body["text"] === "string" ? body["text"] : "";
      if (!input.trim()) {
        sendJson(res, 400, { error: { message: "Field 'input' (non-empty string) is required." } });
        return;
      }

      const voice = typeof body["voice"] === "string" ? body["voice"] : undefined;
      const lang = typeof body["lang"] === "string" ? body["lang"] : "auto";
      const speed = typeof body["speed"] === "number" ? body["speed"] : undefined;
      const rawFmt = typeof body["response_format"] === "string" ? body["response_format"].toLowerCase() : "wav";
      const wantJson = rawFmt === "json" || url.searchParams.get("timestamps") === "true";
      const wantStream = body["stream"] === true || url.searchParams.get("stream") === "true";
      const format: AudioFormat =
        rawFmt === "pcm"
          ? "pcm"
          : rawFmt === "mulaw" || rawFmt === "ulaw"
            ? "mulaw"
            : rawFmt === "alaw"
              ? "alaw"
              : rawFmt === "mp3"
                ? "mp3"
                : rawFmt === "opus" || rawFmt === "ogg"
                  ? "opus"
                  : "wav";
      const sampleRate = typeof body["sample_rate"] === "number" ? body["sample_rate"] : undefined;
      const masterBool = typeof body["master"] === "boolean" ? body["master"] : true;
      const profile = typeof body["profile"] === "string" ? (body["profile"] as MasteringProfile) : undefined;
      const master = masterBool ? (profile ? { enabled: true, profile } : true) : false;
      const normalize = typeof body["normalize"] === "boolean" ? body["normalize"] : true;
      const dialogue = body["dialogue"] === true;
      const stereo = body["stereo"] === true;
      const lexicon =
        body["lexicon"] && typeof body["lexicon"] === "object" && !Array.isArray(body["lexicon"])
          ? (body["lexicon"] as Record<string, string>)
          : undefined;
      const instruct = typeof body["instruct"] === "string" ? body["instruct"] : undefined;
      const emotion = typeof body["emotion"] === "string" ? body["emotion"] : undefined;
      const exaggeration = typeof body["exaggeration"] === "number" ? body["exaggeration"] : undefined;
      const cfgWeight = typeof body["cfg_weight"] === "number" ? body["cfg_weight"] : undefined;
      const referenceAudio = typeof body["reference_audio"] === "string" ? body["reference_audio"] : undefined;
      const autoProsody = body["auto_prosody"] === true;
      const environment = typeof body["environment"] === "string" ? (body["environment"] as EnvironmentPreset) : undefined;

      if (wantStream && !dialogue && !wantJson) {
        res.statusCode = 200;
        res.setHeader("Content-Type", getAudioContentType(format));
        res.setHeader("Transfer-Encoding", "chunked");
        res.setHeader("X-VoxLoom-Stream", "chunked");
        for await (const chunk of engine.stream({
          text: input,
          voice,
          lang,
          speed,
          master,
          normalize,
          sampleRate,
          lexicon,
          instruct,
          emotion,
          exaggeration,
          cfgWeight,
          referenceAudio,
        })) {
          const outBytes =
            format === "pcm"
              ? encodePcm16(chunk.pcm)
              : format === "mulaw"
                ? encodeMulaw(chunk.sampleRate === 8000 ? chunk.pcm : resamplePcm(chunk.pcm, chunk.sampleRate, 8000))
                : format === "alaw"
                  ? encodeAlaw(chunk.sampleRate === 8000 ? chunk.pcm : resamplePcm(chunk.pcm, chunk.sampleRate, 8000))
                  : chunk.wav;
          res.write(Buffer.from(outBytes));
        }
        res.end();
        return;
      }

      const result = dialogue
        ? await engine.dialogue(input, { lang, speed, format, master, normalize, stereo, lexicon, instruct, emotion, exaggeration, cfgWeight, referenceAudio, autoProsody, environment })
        : await engine.speak({ text: input, voice, lang, speed, format, sampleRate, master, normalize, lexicon, instruct, emotion, exaggeration, cfgWeight, referenceAudio, autoProsody, environment });

      if (wantJson) {
        const wantVisemes = body["visemes"] === true || url.searchParams.get("visemes") === "true";
        sendJson(res, 200, {
          voice: result.voice,
          lang: result.lang,
          backend: result.backend,
          sampleRate: result.sampleRate,
          channels: result.channels ?? 1,
          cached: Boolean(result.cached),
          normalizedText: result.normalizedText,
          metrics: result.metrics,
          elapsedMs: result.elapsedMs,
          timestamps: result.timestamps,
          ...(wantVisemes ? { visemes: generateVisemes(result.normalizedText, result.pcm, result.sampleRate, result.timestamps) } : {}),
          srt: result.srt,
          vtt: result.vtt,
          audioBase64: Buffer.from(result.audio).toString("base64"),
        });
        return;
      }

      res.statusCode = 200;
      res.setHeader("Content-Type", getAudioContentType(format));
      res.setHeader("Content-Length", result.audio.byteLength);
      res.setHeader("X-VoxLoom-Voice", result.voice);
      res.setHeader("X-VoxLoom-Lang", result.lang);
      res.setHeader("X-VoxLoom-Backend", result.backend);
      res.setHeader("X-VoxLoom-Lufs", String(result.metrics.outputLufs));
      res.setHeader("X-VoxLoom-Peak-Db", String(result.metrics.peakDb));
      res.setHeader("X-VoxLoom-Duration-Sec", String(result.metrics.durationSec));
      res.setHeader("X-VoxLoom-Elapsed-Ms", String(result.elapsedMs));
      res.setHeader("X-VoxLoom-Cache", result.cached ? "HIT" : "MISS");
      res.setHeader("X-VoxLoom-Channels", String(result.channels ?? 1));
      res.end(Buffer.from(result.audio));
      return;
    }

    sendJson(res, 404, { error: { message: `Not found: ${req.method ?? "GET"} ${path}` } });
  } catch (err) {
    const status =
      typeof err === "object" && err !== null && "statusCode" in err && typeof err.statusCode === "number"
        ? err.statusCode
        : 500;
    const message = err instanceof Error ? err.message : String(err);
    sendJson(res, status, { error: { message } });
  }
}

export async function startVoxLoomServer(
  options: VoxLoomServerOptions = {},
): Promise<RunningVoxLoomServer> {
  const host = options.host ?? "127.0.0.1";
  const port = options.port ?? 8880;
  const server = createVoxLoomServer(options);

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      server.removeListener("error", reject);
      resolve();
    });
  });

  const addr = server.address() as AddressInfo;
  const boundPort = addr.port;
  return {
    server,
    host,
    port: boundPort,
    url: `http://${host}:${boundPort}`,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.closeAllConnections?.();
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}
