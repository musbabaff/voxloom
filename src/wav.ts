import type { AudioBufferData } from "./types.js";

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
