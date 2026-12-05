import { spawn } from "node:child_process";
import type { AudioBufferData, AudioFormat } from "./types.js";

/**
 * Encodes mono Float32 PCM samples (-1.0..+1.0) into a standard RIFF/WAVE
 * byte array (16-bit signed PCM by default, or 32-bit IEEE float).
 */
export function encodeWav(
  samples: Float32Array,
  sampleRate: number,
  bitsPerSample: 16 | 32 = 16,
): Uint8Array {
  const numChannels = 1;
  const bytesPerSample = bitsPerSample / 8;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true); // PCM fmt chunk length
  view.setUint16(20, bitsPerSample === 32 ? 3 : 1, true); // 1=PCM, 3=IEEE Float
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(view, 36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  if (bitsPerSample === 32) {
    for (let i = 0; i < samples.length; i++) {
      view.setFloat32(offset, samples[i] ?? 0, true);
      offset += 4;
    }
  } else {
    for (let i = 0; i < samples.length; i++) {
      const clamped = Math.max(-1, Math.min(1, samples[i] ?? 0));
      const int16 = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
      view.setInt16(offset, int16, true);
      offset += 2;
    }
  }

  return new Uint8Array(buffer);
}

/**
 * Encodes stereo Float32 PCM channels (-1.0..+1.0) into an interleaved 2-channel
 * RIFF/WAVE file (16-bit signed PCM by default, or 32-bit IEEE float).
 */
export function encodeStereoWav(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  bitsPerSample: 16 | 32 = 16,
): Uint8Array {
  const frames = Math.max(left.length, right.length);
  const numChannels = 2;
  const bytesPerSample = bitsPerSample / 8;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = frames * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, bitsPerSample === 32 ? 3 : 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(view, 36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  if (bitsPerSample === 32) {
    for (let i = 0; i < frames; i++) {
      view.setFloat32(offset, left[i] ?? 0, true);
      view.setFloat32(offset + 4, right[i] ?? 0, true);
      offset += 8;
    }
  } else {
    for (let i = 0; i < frames; i++) {
      const l = Math.max(-1, Math.min(1, left[i] ?? 0));
      const r = Math.max(-1, Math.min(1, right[i] ?? 0));
      view.setInt16(offset, l < 0 ? Math.round(l * 0x8000) : Math.round(l * 0x7fff), true);
      view.setInt16(offset + 2, r < 0 ? Math.round(r * 0x8000) : Math.round(r * 0x7fff), true);
      offset += 4;
    }
  }

  return new Uint8Array(buffer);
}

/**
 * Decodes a RIFF/WAVE file (16-bit PCM or 32-bit IEEE float, mono or multi-channel
 * downmixed to mono) into normalized Float32Array samples.
 */
export function decodeWav(bytes: Uint8Array): AudioBufferData {
  if (bytes.byteLength < 44) {
    throw new Error("Invalid WAV data: buffer smaller than 44-byte header.");
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (readAscii(view, 0, 4) !== "RIFF" || readAscii(view, 8, 4) !== "WAVE") {
    throw new Error("Invalid WAV data: missing RIFF/WAVE magic bytes.");
  }

  let audioFormat = 1;
  let numChannels = 1;
  let sampleRate = 24000;
  let bitsPerSample = 16;
  let dataOffset = -1;
  let dataSize = 0;

  let offset = 12;
  while (offset + 8 <= bytes.byteLength) {
    const chunkId = readAscii(view, offset, 4);
    const chunkSize = view.getUint32(offset + 4, true);
    const bodyStart = offset + 8;

    if (chunkId === "fmt " && chunkSize >= 16 && bodyStart + 16 <= bytes.byteLength) {
      audioFormat = view.getUint16(bodyStart, true);
      numChannels = view.getUint16(bodyStart + 2, true);
      sampleRate = view.getUint32(bodyStart + 4, true);
      bitsPerSample = view.getUint16(bodyStart + 14, true);
    } else if (chunkId === "data") {
      dataOffset = bodyStart;
      dataSize = Math.min(chunkSize, bytes.byteLength - bodyStart);
      break;
    }

    offset = bodyStart + chunkSize + (chunkSize % 2);
  }

  if (dataOffset < 0) {
    throw new Error("Invalid WAV data: missing data chunk.");
  }
  if (numChannels < 1) {
    throw new Error("Invalid WAV data: channel count must be >= 1.");
  }

  const bytesPerSample = bitsPerSample / 8;
  const frameSize = bytesPerSample * numChannels;
  const frameCount = Math.floor(dataSize / frameSize);
  const samples = new Float32Array(frameCount);

  for (let i = 0; i < frameCount; i++) {
    let sum = 0;
    for (let ch = 0; ch < numChannels; ch++) {
      const pos = dataOffset + i * frameSize + ch * bytesPerSample;
      if (audioFormat === 3 && bitsPerSample === 32) {
        sum += view.getFloat32(pos, true);
      } else if (audioFormat === 1 && bitsPerSample === 16) {
        sum += view.getInt16(pos, true) / 0x8000;
      } else if (audioFormat === 1 && bitsPerSample === 24) {
        const b0 = bytes[pos] ?? 0;
        const b1 = bytes[pos + 1] ?? 0;
        const b2 = bytes[pos + 2] ?? 0;
        let val = b0 | (b1 << 8) | (b2 << 16);
        if (val & 0x800000) val |= ~0xffffff;
        sum += val / 0x800000;
      } else {
        throw new Error(`Unsupported WAV encoding: format=${audioFormat}, bits=${bitsPerSample}.`);
      }
    }
    samples[i] = sum / numChannels;
  }

  return { samples, sampleRate };
}

/** Converts normalized Float32 PCM to raw signed 16-bit little-endian PCM bytes. */
export function encodePcm16(samples: Float32Array): Uint8Array {
  const out = new Uint8Array(samples.length * 2);
  const view = new DataView(out.buffer);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i] ?? 0));
    const int16 = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
    view.setInt16(i * 2, int16, true);
  }
  return out;
}

/** Decodes raw signed 16-bit little-endian PCM bytes into Float32 samples. */
export function decodePcm16(bytes: Uint8Array): Float32Array {
  const count = Math.floor(bytes.byteLength / 2);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    out[i] = view.getInt16(i * 2, true) / 0x8000;
  }
  return out;
}

// ─── ITU-T G.711 µ-law & A-law Telephony Codecs (Twilio / SIP / Asterisk) ───

const MULAW_BIAS = 0x84;
const MULAW_CLIP = 32635;

/** Encodes normalized Float32 PCM samples into ITU-T G.711 µ-law bytes (1 byte/sample). */
export function encodeMulaw(samples: Float32Array): Uint8Array {
  const out = new Uint8Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i] ?? 0));
    let pcm = Math.round(clamped * 32767);
    let sign = 0;
    if (pcm < 0) {
      sign = 0x80;
      pcm = -pcm;
    }
    if (pcm > MULAW_CLIP) pcm = MULAW_CLIP;
    pcm += MULAW_BIAS;
    let exponent = 7;
    for (let expMask = 0x4000; (pcm & expMask) === 0 && exponent > 0; expMask >>= 1) {
      exponent -= 1;
    }
    const mantissa = (pcm >> (exponent + 3)) & 0x0f;
    out[i] = ~(sign | (exponent << 4) | mantissa) & 0xff;
  }
  return out;
}

/** Decodes ITU-T G.711 µ-law bytes back into normalized Float32 samples. */
export function decodeMulaw(bytes: Uint8Array): Float32Array {
  const out = new Float32Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    const u = ~(bytes[i] ?? 0) & 0xff;
    const sign = u & 0x80;
    const exponent = (u >> 4) & 0x07;
    const mantissa = u & 0x0f;
    let mag = ((mantissa << 3) + MULAW_BIAS) << exponent;
    mag -= MULAW_BIAS;
    out[i] = (sign ? -mag : mag) / 32768;
  }
  return out;
}

/** Encodes normalized Float32 PCM samples into ITU-T G.711 A-law bytes (1 byte/sample). */
export function encodeAlaw(samples: Float32Array): Uint8Array {
  const out = new Uint8Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i] ?? 0));
    let pcm = Math.round(clamped * 32767);
    let sign = 0x00;
    if (pcm < 0) {
      sign = 0x80;
      pcm = -pcm - 1;
    }
    if (pcm > 32767) pcm = 32767;
    let alaw: number;
    if (pcm >= 256) {
      let exponent = 7;
      for (let mask = 0x4000; (pcm & mask) === 0 && exponent > 1; mask >>= 1) {
        exponent -= 1;
      }
      const mantissa = (pcm >> (exponent + 3)) & 0x0f;
      alaw = (exponent << 4) | mantissa;
    } else {
      alaw = pcm >> 4;
    }
    out[i] = (alaw | sign) ^ 0x55;
  }
  return out;
}

/** Decodes ITU-T G.711 A-law bytes back into normalized Float32 samples. */
export function decodeAlaw(bytes: Uint8Array): Float32Array {
  const out = new Float32Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    const a = (bytes[i] ?? 0) ^ 0x55;
    const sign = a & 0x80;
    const exponent = (a >> 4) & 0x07;
    const mantissa = a & 0x0f;
    const mag =
      exponent === 0
        ? (mantissa << 4) + 8
        : ((mantissa << 4) + 0x108) << (exponent - 1);
    out[i] = (sign ? -mag : mag) / 32768;
  }
  return out;
}

/**
 * Optional zero-dependency ffmpeg pipe transcoder for MP3 / Ogg Opus
 * (Telegram & WhatsApp voice notes). Fails cleanly with an actionable error if
 * `ffmpeg` is not available on PATH.
 */
export async function transcodeWavWithFfmpeg(
  wavBytes: Uint8Array,
  target: "mp3" | "opus",
  ffmpegBin = process.env["FFMPEG_BIN"] ?? "ffmpeg",
): Promise<Uint8Array> {
  const args =
    target === "mp3"
      ? ["-hide_banner", "-loglevel", "error", "-f", "wav", "-i", "pipe:0", "-c:a", "libmp3lame", "-b:a", "128k", "-f", "mp3", "pipe:1"]
      : ["-hide_banner", "-loglevel", "error", "-f", "wav", "-i", "pipe:0", "-c:a", "libopus", "-b:a", "48k", "-f", "ogg", "pipe:1"];

  return new Promise<Uint8Array>((resolve, reject) => {
    const child = spawn(ffmpegBin, args, { stdio: ["pipe", "pipe", "pipe"] });
    const chunks: Buffer[] = [];
    const stderr: Buffer[] = [];
    child.stdout.on("data", (c: Buffer) => chunks.push(c));
    child.stderr.on("data", (c: Buffer) => stderr.push(c));
    child.on("error", (err) => {
      reject(
        new Error(
          `Format '${target}' requires 'ffmpeg' on PATH (or set FFMPEG_BIN): ${err.message}. Use 'wav', 'pcm', 'mulaw', or 'alaw' for zero-dependency encoding.`,
        ),
      );
    });
    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`ffmpeg exited with code ${String(code)}: ${Buffer.concat(stderr).toString("utf8").trim()}`));
        return;
      }
      resolve(new Uint8Array(Buffer.concat(chunks)));
    });
    child.stdin.write(Buffer.from(wavBytes));
    child.stdin.end();
  });
}

/** Returns MIME content-type for any supported VoxLoom output audio format. */
export function getAudioContentType(format: AudioFormat): string {
  switch (format) {
    case "pcm":
      return "audio/pcm";
    case "mulaw":
      return "audio/basic";
    case "alaw":
      return "audio/alaw";
    case "mp3":
      return "audio/mpeg";
    case "opus":
      return "audio/ogg; codecs=opus";
    default:
      return "audio/wav";
  }
}

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

function readAscii(view: DataView, offset: number, length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += String.fromCharCode(view.getUint8(offset + i));
  }
  return out;
}
