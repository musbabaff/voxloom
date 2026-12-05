import { createHash } from "node:crypto";
import type { IncomingMessage, Server } from "node:http";
import type { Duplex } from "node:stream";
import { createStreamingChunker } from "./chunker.js";
import type { VoxLoom } from "./engine.js";
import type { AudioFormat } from "./types.js";

const WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

/** Computes the RFC 6455 `Sec-WebSocket-Accept` handshake token. */
export function computeWebSocketAccept(secKey: string): string {
  return createHash("sha1").update(secKey.trim() + WS_GUID).digest("base64");
}

/** Encodes a single unmasked server-to-client WebSocket frame (text=0x1, close=0x8, pong=0xA). */
export function encodeWsFrame(payload: Buffer | string, opcode: 0x1 | 0x8 | 0xa = 0x1): Buffer {
  const data = typeof payload === "string" ? Buffer.from(payload, "utf8") : payload;
  const len = data.length;
  let header: Buffer;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, data]);
}

interface ParsedWsFrame {
  readonly opcode: number;
  readonly payload: Buffer;
  readonly consumed: number;
}

/** Parses one complete WebSocket frame from `buf`, or returns null if incomplete. */
function tryParseWsFrame(buf: Buffer): ParsedWsFrame | null {
  if (buf.length < 2) return null;
  const b0 = buf[0]!;
  const b1 = buf[1]!;
  const opcode = b0 & 0x0f;
  const masked = (b1 & 0x80) !== 0;
  let len = b1 & 0x7f;
  let offset = 2;

  if (len === 126) {
    if (buf.length < 4) return null;
    len = buf.readUInt16BE(2);
    offset = 4;
  } else if (len === 127) {
    if (buf.length < 10) return null;
    len = Number(buf.readBigUInt64BE(2));
    offset = 10;
  }

  const maskLen = masked ? 4 : 0;
  if (buf.length < offset + maskLen + len) return null;

  let payload: Buffer;
  if (masked) {
    const mask = buf.subarray(offset, offset + 4);
    const raw = buf.subarray(offset + 4, offset + 4 + len);
    payload = Buffer.allocUnsafe(len);
    for (let i = 0; i < len; i++) {
      payload[i] = raw[i]! ^ mask[i & 3]!;
    }
  } else {
    payload = Buffer.from(buf.subarray(offset, offset + len));
  }

  return { opcode, payload, consumed: offset + maskLen + len };
}

function parseWsOutputFormat(raw: string | null): { format: AudioFormat; sampleRate?: number } {
  const fmt = (raw ?? "").toLowerCase();
  if (fmt.startsWith("ulaw") || fmt === "mulaw") return { format: "mulaw", sampleRate: 8000 };
  if (fmt.startsWith("alaw")) return { format: "alaw", sampleRate: 8000 };
  if (fmt.startsWith("pcm_")) {
    const rate = Number(fmt.slice(4));
    return { format: "pcm", sampleRate: Number.isFinite(rate) && rate >= 8000 ? rate : undefined };
  }
  if (fmt === "pcm") return { format: "pcm" };
  return { format: "wav" };
}

/**
 * Attaches a zero-dependency RFC 6455 WebSocket upgrade handler implementing
 * ElevenLabs bidirectional streaming (`WS /v1/text-to-speech/:voice_id/stream-input`)
 * and VoxLoom generic streaming (`WS /v1/audio/ws`).
 */
export function attachVoxLoomWebSocket(server: Server, engine: VoxLoom): void {
  server.on("upgrade", (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "127.0.0.1"}`);
    const path = url.pathname;
    const elMatch = /^\/v1\/text-to-speech\/([^/]+)\/stream-input\/?$/.exec(path);
    const isGeneric = path === "/v1/audio/ws";

    if (!elMatch && !isGeneric) {
      socket.write("HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n");
      socket.destroy();
      return;
    }

    const secKey = req.headers["sec-websocket-key"];
    if (typeof secKey !== "string" || !secKey) {
      socket.write("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
      socket.destroy();
      return;
    }

    const accept = computeWebSocketAccept(secKey);
    socket.write(
      "HTTP/1.1 101 Switching Protocols\r\n" +
        "Upgrade: websocket\r\n" +
        "Connection: Upgrade\r\n" +
        `Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
    );

    const voiceId = elMatch ? decodeURIComponent(elMatch[1]!) : url.searchParams.get("voice") ?? undefined;
    const lang = url.searchParams.get("language_code") ?? url.searchParams.get("lang") ?? "auto";
    const { format, sampleRate } = parseWsOutputFormat(url.searchParams.get("output_format") ?? url.searchParams.get("format"));

    const chunker = createStreamingChunker({ maxChars: 180 });
    let speed: number | undefined;
    let exaggeration: number | undefined;
    let queue = Promise.resolve();
    let rxBuffer: Buffer = head.length > 0 ? Buffer.from(head) : Buffer.alloc(0);

    const sendJsonFrame = (obj: unknown) => {
      if (socket.destroyed) return;
      socket.write(encodeWsFrame(JSON.stringify(obj), 0x1));
    };

    const enqueueSpeak = (sentence: string, isLast = false) => {
      const trimmed = sentence.trim();
      if (!trimmed) {
        if (isLast) sendJsonFrame({ audio: null, isFinal: true });
        return;
      }
      queue = queue.then(async () => {
        if (socket.destroyed) return;
        try {
          const res = await engine.speak({
            text: trimmed,
            voice: voiceId,
            lang,
            speed,
            exaggeration,
            format,
            sampleRate,
          });
          const chars = [...res.normalizedText];
          const step = Math.max(0.02, res.metrics.durationSec) / Math.max(1, chars.length);
          sendJsonFrame({
            audio: Buffer.from(res.audio).toString("base64"),
            isFinal: false,
            text: res.normalizedText,
            voice: res.voice,
            sampleRate: res.sampleRate,
            format: res.format,
            normalizedAlignment: {
              chars,
              charStartTimesMs: chars.map((_, idx) => Math.round(idx * step * 1000)),
              charDurationsMs: chars.map(() => Math.round(step * 1000)),
            },
          });
          if (isLast) {
            sendJsonFrame({ audio: null, isFinal: true });
          }
        } catch (err) {
          sendJsonFrame({
            error: err instanceof Error ? err.message : String(err),
            isFinal: isLast,
          });
        }
      });
    };

    const handleTextMessage = (raw: string) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        // Treat plain text frames gracefully as direct streaming text
        msg = { text: raw, flush: true };
      }

      const settings =
        msg["voice_settings"] && typeof msg["voice_settings"] === "object"
          ? (msg["voice_settings"] as Record<string, unknown>)
          : undefined;
      if (typeof settings?.["speed"] === "number") speed = settings["speed"];
      if (typeof settings?.["style"] === "number") exaggeration = settings["style"];

      const text = typeof msg["text"] === "string" ? msg["text"] : "";
      const wantFlush = msg["flush"] === true || msg["try_trigger_generation"] === true;

      // Empty string "" is ElevenLabs' end-of-stream signal
      if (text === "") {
        const rest = chunker.flush().filter((c) => c.kind === "speech" && c.text.trim());
        if (rest.length === 0) {
          queue = queue.then(() => sendJsonFrame({ audio: null, isFinal: true }));
        } else {
          rest.forEach((part, idx) => enqueueSpeak(part.text, idx === rest.length - 1));
        }
        return;
      }

      const ready = chunker.push(text);
      for (const sentence of ready) {
        if (sentence.kind === "speech" && sentence.text.trim()) enqueueSpeak(sentence.text, false);
      }
      if (wantFlush) {
        for (const rem of chunker.flush()) {
          if (rem.kind === "speech" && rem.text.trim()) enqueueSpeak(rem.text, false);
        }
      }
    };

    const processBuffer = () => {
      while (true) {
        const frame = tryParseWsFrame(rxBuffer);
        if (!frame) break;
        rxBuffer = rxBuffer.subarray(frame.consumed);

        if (frame.opcode === 0x8) {
          // Close frame
          if (!socket.destroyed) {
            socket.write(encodeWsFrame(Buffer.alloc(0), 0x8));
            socket.end();
          }
          return;
        }
        if (frame.opcode === 0x9) {
          // Ping -> Pong
          if (!socket.destroyed) socket.write(encodeWsFrame(frame.payload, 0xa));
          continue;
        }
        if (frame.opcode === 0x1 || frame.opcode === 0x0) {
          handleTextMessage(frame.payload.toString("utf8"));
        }
      }
    };

    socket.on("data", (chunk: Buffer) => {
      rxBuffer = Buffer.concat([rxBuffer, chunk]);
      processBuffer();
    });
    socket.on("end", () => {
      if (!socket.destroyed) socket.end();
    });
    socket.on("error", () => {
      // Ignore abrupt client disconnect
    });

    if (rxBuffer.length > 0) processBuffer();
  });
}
