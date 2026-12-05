import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { VoxLoom } from "../src/engine.js";
import { detectLanguage } from "../src/lang.js";
import {
  normalizeForSpeech,
  numberToAzerbaijani,
  numberToFrench,
  numberToGerman,
  numberToSpanish,
} from "../src/normalizer.js";
import { listPullableVoices, listPulledModels, pullVoiceModel, resolvePiperDownloadSpec } from "../src/pull.js";
import { startVoxLoomServer } from "../src/server.js";
import type { TtsBackend } from "../src/types.js";
import { decodeAlaw, decodeMulaw, encodeAlaw, encodeMulaw } from "../src/wav.js";
import { computeWebSocketAccept } from "../src/ws.js";

function makeFastBackend(): TtsBackend {
  return {
    id: "custom",
    label: "Test Synth",
    supportsVoice: () => true,
    async synthesizeChunk({ text }) {
      const sr = 24000;
      const dur = Math.max(0.18, Math.min(0.6, text.length * 0.015));
      const n = Math.round(sr * dur);
      const samples = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        samples[i] = 0.25 * Math.sin(2 * Math.PI * 220 * t) + 0.1 * Math.sin(2 * Math.PI * 440 * t);
      }
      return { samples, sampleRate: sr };
    },
  };
}

/** Builds a masked RFC 6455 client text frame for testing the zero-dep WebSocket server. */
function encodeClientWsTextFrame(text: string): Buffer {
  const payload = Buffer.from(text, "utf8");
  const mask = randomBytes(4);
  const masked = Buffer.alloc(payload.length);
  for (let i = 0; i < payload.length; i++) masked[i] = payload[i]! ^ mask[i & 3]!;
  if (payload.length < 126) {
    return Buffer.concat([Buffer.from([0x81, 0x80 | payload.length]), mask, masked]);
  }
  const hdr = Buffer.alloc(4);
  hdr[0] = 0x81;
  hdr[1] = 0x80 | 126;
  hdr.writeUInt16BE(payload.length, 2);
  return Buffer.concat([hdr, mask, masked]);
}

/** Extracts unmasked server text payloads from raw WebSocket bytes. */
function decodeServerWsFrames(buf: Buffer): string[] {
  const out: string[] = [];
  let off = 0;
  while (off + 2 <= buf.length) {
    const opcode = buf[off]! & 0x0f;
    let len = buf[off + 1]! & 0x7f;
    let hdr = 2;
    if (len === 126) {
      if (off + 4 > buf.length) break;
      len = buf.readUInt16BE(off + 2);
      hdr = 4;
    } else if (len === 127) {
      if (off + 10 > buf.length) break;
      len = Number(buf.readBigUInt64BE(off + 2));
      hdr = 10;
    }
    if (off + hdr + len > buf.length) break;
    if (opcode === 0x1) {
      out.push(buf.subarray(off + hdr, off + hdr + len).toString("utf8"));
    }
    off += hdr + len;
  }
  return out;
}

describe("v0.7.0: 6-lang normalizer, G.711 telephony codecs, voxloom pull, chunked HTTP & WebSocket streaming", () => {
  it("expands Azerbaijani, German, Spanish, and French numbers, currencies, percentages, and times", () => {
    assert.equal(numberToAzerbaijani(150), "yüz əlli");
    assert.equal(numberToGerman(21), "einundzwanzig");
    assert.equal(numberToSpanish(125), "ciento veinticinco");
    assert.equal(numberToFrench(99), "quatre-vingt-dix-neuf");

    assert.equal(detectLanguage("Salam! Bu gün qiymət 150 ₼ və 85% endirim var.").lang, "az");

    const az = normalizeForSpeech("Saat 14:30-da 150 ₼ ödəniş və 85% sürət.", { lang: "az" });
    assert.match(az.normalized, /on dörd otuzda/);
    assert.match(az.normalized, /yüz əlli manat/);
    assert.match(az.normalized, /səksən beş faiz/);

    const de = normalizeForSpeech("Um 14:30 kostet es €42,50 mit 25% Rabatt.", { lang: "de" });
    assert.match(de.normalized, /vierzehn Uhr dreißig/);
    assert.match(de.normalized, /zweiundvierzig Euro fünfzig Cent/);
    assert.match(de.normalized, /fünfundzwanzig Prozent/);

    const es = normalizeForSpeech("A las 19:30 son €100 con 50% de descuento.", { lang: "es" });
    assert.match(es.normalized, /diecinueve y treinta/);
    assert.match(es.normalized, /cien euros/);
    assert.match(es.normalized, /cincuenta por ciento/);

    const fr = normalizeForSpeech("À 08:15 cela coûte €80 avec 75% de gain.", { lang: "fr" });
    assert.match(fr.normalized, /huit heures quinze/);
    assert.match(fr.normalized, /quatre-vingts euros/);
    assert.match(fr.normalized, /soixante-quinze pour cent/);
  });

  it("round-trips ITU-T G.711 mu-law and A-law telephony codecs accurately", () => {
    const n = 400;
    const src = new Float32Array(n);
    for (let i = 0; i < n; i++) src[i] = 0.6 * Math.sin((2 * Math.PI * 500 * i) / 8000);

    const mu = encodeMulaw(src);
    assert.equal(mu.byteLength, n);
    const decMu = decodeMulaw(mu);
    let maxErrMu = 0;
    for (let i = 0; i < n; i++) maxErrMu = Math.max(maxErrMu, Math.abs(src[i]! - decMu[i]!));
    assert.ok(maxErrMu < 0.04, `mu-law max error too high: ${maxErrMu}`);

    const al = encodeAlaw(src);
    assert.equal(al.byteLength, n);
    const decAl = decodeAlaw(al);
    let maxErrAl = 0;
    for (let i = 0; i < n; i++) maxErrAl = Math.max(maxErrAl, Math.abs(src[i]! - decAl[i]!));
    assert.ok(maxErrAl < 0.04, `A-law max error too high: ${maxErrAl}`);
  });

  it("resolves Piper URLs and pulls + caches voice models with SHA-256 verification", async () => {
    const spec = resolvePiperDownloadSpec("tr_fahrettin");
    assert.equal(spec.modelId, "tr_TR-fahrettin-medium");
    assert.match(spec.onnxUrl, /rhasspy\/piper-voices\/resolve\/main\/tr\/tr_TR\/fahrettin\/medium\/tr_TR-fahrettin-medium\.onnx/);
    assert.ok(listPullableVoices().length >= 5);

    const dir = mkdtempSync(join(tmpdir(), "voxloom-pull-"));
    try {
      let fetchCalls = 0;
      const mockFetch: typeof fetch = async (input) => {
        fetchCalls += 1;
        const url = String(input);
        const body = url.includes(".json") ? '{"audio":{"sample_rate":22050}}' : "FAKE_ONNX_MODEL_BYTES";
        return new Response(body, { status: 200 });
      };

      const first = await pullVoiceModel("tr_fahrettin", { modelsDir: dir, fetchImpl: mockFetch });
      assert.equal(first.skipped, false);
      assert.equal(first.sha256.length, 64);
      assert.equal(fetchCalls, 2);

      const second = await pullVoiceModel("tr_fahrettin", { modelsDir: dir, fetchImpl: mockFetch });
      assert.equal(second.skipped, true);
      assert.equal(second.sha256, first.sha256);
      assert.equal(fetchCalls, 2);

      const installed = await listPulledModels(dir);
      assert.deepEqual(installed, ["tr_TR-fahrettin-medium"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("serves chunked HTTP streaming, 8kHz mu-law telephony, and ElevenLabs WebSocket stream-input", async () => {
    const engine = new VoxLoom({ backends: [makeFastBackend()] });
    const srv = await startVoxLoomServer({ engine, host: "127.0.0.1", port: 0 });
    try {
      // 1. 8 kHz mu-law telephony response on /v1/audio/speech
      const muRes = await fetch(`${srv.url}/v1/audio/speech`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: "Hello Twilio telephony.", response_format: "mulaw" }),
      });
      assert.equal(muRes.status, 200);
      assert.equal(muRes.headers.get("content-type"), "audio/basic");
      const muBytes = new Uint8Array(await muRes.arrayBuffer());
      assert.ok(muBytes.byteLength > 800);

      // 2. Chunked HTTP streaming (Issue #5)
      const streamRes = await fetch(`${srv.url}/v1/audio/speech`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: "First sentence streams immediately. Second sentence follows right after.",
          response_format: "pcm",
          stream: true,
        }),
      });
      assert.equal(streamRes.status, 200);
      assert.equal(streamRes.headers.get("x-voxloom-stream"), "chunked");
      const streamedBytes = new Uint8Array(await streamRes.arrayBuffer());
      assert.ok(streamedBytes.byteLength > 4000);

      // 3. RFC 6455 WebSocket bidirectional ElevenLabs /stream-input
      const key = randomBytes(16).toString("base64");
      const frames = await new Promise<string[]>((resolveWs, rejectWs) => {
        const req = httpRequest({
          hostname: "127.0.0.1",
          port: srv.port,
          path: "/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM/stream-input?output_format=ulaw_8000",
          headers: {
            Connection: "Upgrade",
            Upgrade: "websocket",
            "Sec-WebSocket-Key": key,
            "Sec-WebSocket-Version": "13",
          },
        });
        req.on("error", rejectWs);
        req.on("upgrade", (res, socket, head) => {
          try {
            assert.equal(res.headers["sec-websocket-accept"], computeWebSocketAccept(key));
          } catch (err) {
            socket.destroy();
            rejectWs(err);
            return;
          }
          const chunks: Buffer[] = head.length > 0 ? [head] : [];
          socket.on("data", (d: Buffer) => {
            chunks.push(d);
            const parsed = decodeServerWsFrames(Buffer.concat(chunks));
            if (parsed.some((p) => JSON.parse(p).isFinal === true)) {
              socket.destroy();
              resolveWs(parsed);
            }
          });
          socket.on("error", rejectWs);

          socket.write(encodeClientWsTextFrame(JSON.stringify({ text: "Hello streaming world! " })));
          socket.write(encodeClientWsTextFrame(JSON.stringify({ text: "Second line via WebSocket." })));
          socket.write(encodeClientWsTextFrame(JSON.stringify({ text: "" })));
        });
        req.end();
      });

      const msgs = frames.map((f) => JSON.parse(f) as { audio: string | null; isFinal: boolean; format?: string });
      assert.ok(msgs.some((m) => typeof m.audio === "string" && m.audio.length > 50 && m.format === "mulaw"));
      assert.equal(msgs[msgs.length - 1]?.isFinal, true);
    } finally {
      await srv.close();
    }
  });
});
