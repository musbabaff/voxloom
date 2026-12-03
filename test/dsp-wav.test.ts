import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyEdgeFades,
  applyVocalCompressor,
  generateBreathEnvelope,
  generateRoomTone,
  masterAudio,
  measureLufs,
  measurePeakDb,
  removeDcOffset,
  resamplePcm,
  stitchSegments,
} from "../src/dsp.js";
import { decodePcm16, decodeWav, encodePcm16, encodeWav } from "../src/wav.js";

function synthVoiceLikeSignal(durationSec: number, sampleRate: number, amp = 0.12): Float32Array {
  const n = Math.round(durationSec * sampleRate);
  const buf = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    // Fundamental + speech-like formants + slight DC offset
    buf[i] =
      0.03 +
      amp *
        (0.55 * Math.sin(2 * Math.PI * 190 * t) +
          0.3 * Math.sin(2 * Math.PI * 640 * t) +
          0.15 * Math.sin(2 * Math.PI * 1850 * t));
  }
  return buf;
}

describe("DSP vocal mastering", () => {
  it("removes DC offset cleanly", () => {
    const sr = 24000;
    const raw = synthVoiceLikeSignal(1.0, sr, 0.1);
    const cleaned = removeDcOffset(raw, sr);
    let tailMean = 0;
    const start = Math.floor(sr * 0.4);
    for (let i = start; i < cleaned.length; i++) tailMean += cleaned[i] ?? 0;
    tailMean /= cleaned.length - start;
    assert.ok(Math.abs(tailMean) < 0.002, `Expected DC offset < 0.002, got ${tailMean}`);
  });

  it("masters speech to -16 LUFS target and enforces -1.0 dBTP peak ceiling", () => {
    const sr = 24000;
    const raw = synthVoiceLikeSignal(1.5, sr, 0.05);
    const res = masterAudio(raw, sr, { targetLufs: -16.0, peakCeilingDb: -1.0 });

    assert.ok(res.metrics.outputLufs > -17.0 && res.metrics.outputLufs < -15.0,
      `Expected ~ -16 LUFS, got ${res.metrics.outputLufs}`);
    assert.ok(res.metrics.peakDb <= -0.99, `Expected peak <= -1.0 dB, got ${res.metrics.peakDb}`);
    assert.ok(res.metrics.gainAppliedDb > 0);
  });

  it("applies smooth Hann edge fades to prevent boundary clicks", () => {
    const sr = 24000;
    const ones = new Float32Array(2400).fill(0.5);
    const faded = applyEdgeFades(ones, sr, 10);
    assert.equal(faded[0], 0);
    assert.equal(faded[faded.length - 1], 0);
    assert.ok(Math.abs((faded[1200] ?? 0) - 0.5) < 1e-6);
  });

  it("generates low-level pink room tone around target dBFS", () => {
    const tone = generateRoomTone(24000, 24000, -60);
    let sumSq = 0;
    for (const s of tone) sumSq += s * s;
    const rmsDb = 20 * Math.log10(Math.sqrt(sumSq / tone.length));
    assert.ok(Math.abs(rmsDb - -60) < 1.0, `Expected ~ -60 dBFS, got ${rmsDb}`);
  });

  it("resamples audio preserving duration accurately", () => {
    const from = synthVoiceLikeSignal(0.5, 22050, 0.2);
    const to = resamplePcm(from, 22050, 24000);
    assert.ok(Math.abs(to.length - 12000) <= 2);
  });

  it("stitches multiple segments with pause gaps", () => {
    const sr = 24000;
    const segA = synthVoiceLikeSignal(0.2, sr, 0.2);
    const segB = synthVoiceLikeSignal(0.2, sr, 0.2);
    const stitched = stitchSegments(
      [
        { pcm: segA, pauseAfterMs: 250, kind: "speech" },
        { pcm: segB, pauseAfterMs: 100, kind: "speech" },
      ],
      sr,
    );
    const expectedSamples = Math.round((0.2 + 0.25 + 0.2 + 0.1) * sr);
    assert.equal(stitched.length, expectedSamples);
    assert.ok(Number.isFinite(measureLufs(stitched, sr)));
    assert.ok(measurePeakDb(stitched) < 0);
  });

  it("applies vocal compression, breath envelopes, and warm/raw mastering profiles cleanly", () => {
    const sr = 24000;
    const raw = synthVoiceLikeSignal(0.8, sr, 0.25);
    const compressed = applyVocalCompressor(raw, sr);
    assert.equal(compressed.length, raw.length);
    assert.ok(Number.isFinite(measurePeakDb(compressed)));

    const breath = generateBreathEnvelope(4800, sr, -46);
    assert.equal(breath.length, 4800);
    assert.ok(Math.abs(breath[0] ?? 0) < 1e-6);
    assert.ok(Math.abs(breath[breath.length - 1] ?? 0) < 1e-6);
    assert.ok(measurePeakDb(breath) < -25);

    const warm = masterAudio(raw, sr, { profile: "warm" });
    assert.ok(warm.metrics.outputLufs > -17.0 && warm.metrics.outputLufs < -15.0);
    assert.ok(warm.metrics.peakDb <= -0.99);

    const bypass = masterAudio(raw, sr, { profile: "raw" });
    assert.equal(bypass.metrics.gainAppliedDb, 0);
  });
});

describe("WAV and PCM16 codec", () => {
  it("round-trips 16-bit PCM WAV accurately", () => {
    const sr = 24000;
    const src = synthVoiceLikeSignal(0.25, sr, 0.3);
    const wav = encodeWav(src, sr, 16);
    assert.equal(Buffer.from(wav.slice(0, 4)).toString("ascii"), "RIFF");
    assert.equal(Buffer.from(wav.slice(8, 12)).toString("ascii"), "WAVE");

    const decoded = decodeWav(wav);
    assert.equal(decoded.sampleRate, sr);
    assert.equal(decoded.samples.length, src.length);

    let maxErr = 0;
    for (let i = 0; i < src.length; i++) {
      maxErr = Math.max(maxErr, Math.abs((src[i] ?? 0) - (decoded.samples[i] ?? 0)));
    }
    assert.ok(maxErr < 0.0002, `PCM16 quantization error too large: ${maxErr}`);
  });

  it("round-trips 32-bit float WAV and raw PCM16", () => {
    const src = new Float32Array([0, 0.25, -0.5, 0.75, -0.125]);
    const wav32 = encodeWav(src, 16000, 32);
    const dec32 = decodeWav(wav32);
    assert.equal(dec32.sampleRate, 16000);
    for (let i = 0; i < src.length; i++) {
      assert.ok(Math.abs((src[i] ?? 0) - (dec32.samples[i] ?? 0)) < 1e-6);
    }

    const raw16 = encodePcm16(src);
    const dec16 = decodePcm16(raw16);
    assert.equal(dec16.length, src.length);
  });
});
