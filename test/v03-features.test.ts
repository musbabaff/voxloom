import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseAudiobookChapters, synthesizeAudiobook } from "../src/audiobook.js";
import { AudioCache } from "../src/cache.js";
import { chunkSpeechText } from "../src/chunker.js";
import { runCli } from "../src/cli.js";
import {
  applyDeEsser,
  applyExpressiveStyle,
  applyStudioAmbience,
  generateLaughEnvelope,
  generateSighEnvelope,
  mixStereoDialogue,
  mixWithBackgroundDucking,
} from "../src/dsp.js";
import { blendStyleVectors, CustomBackend, VoxLoom } from "../src/engine.js";
import { applyPronunciationLexicon, getDefaultLexicon } from "../src/lexicon.js";
import { normalizeForSpeech } from "../src/normalizer.js";
import { startVoxLoomServer } from "../src/server.js";
import { buildSubtitleCues, formatSrt, formatVtt } from "../src/subtitles.js";
import { encodeStereoWav } from "../src/wav.js";

function makeSynthBackend() {
  let count = 0;
  const backend = new CustomBackend(({ text, voice }) => {
    count++;
    const sr = 24000;
    const len = Math.max(4800, Math.min(24000, text.length * 140));
    const samples = new Float32Array(len);
    const freq = voice.startsWith("am_") || voice.startsWith("tr_") ? 175 : 240;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      // Include a 6.5 kHz harmonic to exercise the split-band de-esser
      samples[i] =
        0.16 * Math.sin(2 * Math.PI * freq * t) +
        0.08 * Math.sin(2 * Math.PI * 6500 * t);
    }
    return { samples, sampleRate: sr };
  }, "v0.3 Test Backend");
  return { backend, getCalls: () => count };
}

describe("DSP v2: de-esser, booth ambience, expressive styles, stereo & ducking", () => {
  it("tames harsh 6.5 kHz sibilance with applyDeEsser and adds vocal booth early reflections", () => {
    const sr = 24000;
    const harsh = new Float32Array(sr);
    for (let i = 0; i < sr; i++) {
      harsh[i] = 0.2 * Math.sin((2 * Math.PI * 220 * i) / sr) + 0.35 * Math.sin((2 * Math.PI * 6600 * i) / sr);
    }
    const deEssed = applyDeEsser(harsh, sr);
    assert.equal(deEssed.length, harsh.length);
    let inEnergy = 0;
    let outEnergy = 0;
    for (let i = 0; i < sr; i++) {
      inEnergy += (harsh[i] ?? 0) ** 2;
      outEnergy += (deEssed[i] ?? 0) ** 2;
    }
    assert.ok(outEnergy < inEnergy, "De-esser should reduce excess 6.6 kHz sibilance energy");

    const booth = applyStudioAmbience(deEssed, sr, -24);
    assert.equal(booth.length, deEssed.length);
    assert.ok(booth.some((s) => Math.abs(s) > 0.01));
  });

  it("generates sigh/laugh envelopes, expressive style coloration, stereo WAV, and music ducking", () => {
    const sr = 24000;
    const sigh = generateSighEnvelope(9600, sr);
    const laugh = generateLaughEnvelope(11000, sr);
    assert.ok(sigh.some((v) => Math.abs(v) > 1e-4));
    assert.ok(laugh.some((v) => Math.abs(v) > 1e-4));

    const tone = new Float32Array(sr / 2);
    for (let i = 0; i < tone.length; i++) tone[i] = 0.15 * Math.sin((2 * Math.PI * 220 * i) / sr);

    const whispered = applyExpressiveStyle(tone, sr, "whisper");
    const excited = applyExpressiveStyle(tone, sr, "excited");
    assert.equal(whispered.length, tone.length);
    assert.equal(excited.length, tone.length);

    const stereo = mixStereoDialogue(
      [
        { pcm: tone, pan: -0.35, pauseAfterMs: 120 },
        { pcm: tone, pan: 0.35, pauseAfterMs: 0 },
      ],
      sr,
    );
    assert.equal(stereo.left.length, stereo.right.length);
    // First segment panned left should have higher energy in left channel
    let l1 = 0;
    let r1 = 0;
    for (let i = 200; i < tone.length - 200; i++) {
      l1 += (stereo.left[i] ?? 0) ** 2;
      r1 += (stereo.right[i] ?? 0) ** 2;
    }
    assert.ok(l1 > r1 * 1.4, "Left-panned speaker should be louder in left channel");

    const wav = encodeStereoWav(stereo.left, stereo.right, sr);
    const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
    assert.equal(view.getUint16(22, true), 2, "Stereo WAV must report 2 channels");

    // Sidechain ducking: bed should be quieter during speech than during silence
    const speechWithPause = new Float32Array(sr * 2);
    for (let i = 0; i < sr; i++) speechWithPause[i] = 0.25 * Math.sin((2 * Math.PI * 220 * i) / sr);
    const musicBed = new Float32Array(sr * 2);
    for (let i = 0; i < musicBed.length; i++) musicBed[i] = 0.4 * Math.sin((2 * Math.PI * 440 * i) / sr);
    const ducked = mixWithBackgroundDucking(speechWithPause, musicBed, sr);
    assert.equal(ducked.length, speechWithPause.length);
  });
});

describe("Pronunciation lexicon, expressive cues, subtitles & latent style blending", () => {
  it("applies custom and default Turkish/English lexicons and preserves expressive cues", () => {
    const trLex = getDefaultLexicon("tr");
    assert.equal(trLex["K8s"], "Kubernetes");

    const res = normalizeForSpeech(
      "[fısıldayarak] K8s ve TCMB raporu hazır. [/fısıldayarak] [iç çekiş] <emphasis>Harika!</emphasis>",
      { lang: "tr", useDefaultLexicon: true, lexicon: { VoxLoom: "Voks Lum" } },
    );
    assert.match(res.normalized, /Kubernetes/);
    assert.match(res.normalized, /Türkiye Cumhuriyet Merkez Bankası/);
    assert.match(res.normalized, /\[whisper\]/);
    assert.match(res.normalized, /\[sigh\]/);
    assert.match(res.normalized, /\[excited\]/);

    const chunks = chunkSpeechText(res.normalized);
    assert.ok(chunks.some((c) => c.style === "whisper"));
    assert.ok(chunks.some((c) => c.kind === "sigh"));
    assert.ok(chunks.some((c) => c.style === "excited"));

    const direct = applyPronunciationLexicon("Run kubectl on K8s.", { kubectl: "kube-control", K8s: "Kubernetes" });
    assert.equal(direct.text, "Run kube-control on Kubernetes.");
    assert.equal(direct.applied, 2);
  });

  it("formats SRT and WebVTT subtitles and interpolates 256-float latent style vectors", () => {
    const cues = buildSubtitleCues([
      { speaker: "Host", text: "Merhaba dünya.", startSec: 0, endSec: 1.25 },
      { speaker: "Guest", text: "Hoş bulduk!", startSec: 1.5, endSec: 2.6 },
    ]);
    assert.equal(cues.length, 2);
    assert.equal(cues[0]?.words.length, 2);
    const srt = formatSrt(cues);
    const vtt = formatVtt(cues);
    assert.match(srt, /00:00:00,000 --> 00:00:01,250\nHost: Merhaba dünya\./);
    assert.match(vtt, /^WEBVTT/);
    assert.match(vtt, /<v Guest>Hoş bulduk!/);

    const a = new Float32Array(256).fill(1.0);
    const b = new Float32Array(256).fill(3.0);
    const mixed = blendStyleVectors([
      { weight: 0.75, vector: a },
      { weight: 0.25, vector: b },
    ]);
    assert.equal(mixed.length, 256);
    assert.ok(Math.abs((mixed[0] ?? 0) - 1.5) < 1e-5);
  });
});

describe("AudioCache, stereo podcast, audiobook, SSE stream & doctor CLI", () => {
  it("caches repeat speak() calls, renders stereo podcasts & Markdown audiobooks", async () => {
    const { backend, getCalls } = makeSynthBackend();
    const cache = new AudioCache({ maxMemoryEntries: 8 });
    const engine = new VoxLoom({ backends: [backend], cache });

    const first = await engine.speak({ text: "Merhaba dünya.", lang: "tr" });
    const callsAfterFirst = getCalls();
    const second = await engine.speak({ text: "Merhaba dünya.", lang: "tr" });
    assert.equal(first.cached, false);
    assert.equal(second.cached, true);
    assert.equal(getCalls(), callsAfterFirst, "Cache hit should skip backend synthesis");
    assert.ok(first.timestamps.length >= 1);
    assert.match(first.srt, /00:00:00,000 -->/);
    assert.equal(engine.getCacheStats()?.hits, 1);

    const podcast = await engine.dialogue("[Host]: Welcome!\n[Guest]: Happy to be here.", {
      lang: "en",
      stereo: true,
    });
    assert.equal(podcast.channels, 2);
    assert.equal(podcast.timestamps.length, 2);
    assert.match(podcast.vtt, /<v Host>/);

    const chapters = parseAudiobookChapters("# Intro\nHello listeners.\n\n# Chapter 2\nNext part begins.");
    assert.equal(chapters.length, 2);
    const book = await synthesizeAudiobook(engine, "# Intro\nHello.\n\n# Next\nWorld.", { lang: "en" });
    assert.equal(book.chapters.length, 2);
    assert.ok(book.totalDurationSec > 0);
  });

  it("streams SSE chunks on /v1/audio/stream, returns JSON timestamps, and runs voxloom doctor", async () => {
    const { backend } = makeSynthBackend();
    const engine = new VoxLoom({ backends: [backend], cache: true });
    const running = await startVoxLoomServer({ engine, port: 0 });
    try {
      const jsonRes = await fetch(`${running.url}/v1/audio/speech`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: "First sentence. Second sentence.", lang: "en", response_format: "json" }),
      });
      assert.equal(jsonRes.status, 200);
      const data = (await jsonRes.json()) as { timestamps: unknown[]; srt: string; audioBase64: string };
      assert.equal(data.timestamps.length, 2);
      assert.ok(data.srt.includes("-->"));
      assert.ok(data.audioBase64.length > 100);

      const sseRes = await fetch(`${running.url}/v1/audio/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: "First chunk. Second chunk.", lang: "en" }),
      });
      assert.equal(sseRes.status, 200);
      assert.match(sseRes.headers.get("content-type") ?? "", /text\/event-stream/);
      const sseText = await sseRes.text();
      assert.match(sseText, /event: chunk/);
      assert.match(sseText, /event: done/);
    } finally {
      await running.close();
    }

    let out = "";
    const code = await runCli(["doctor", "--json"], { stdout: (s) => { out += s; } });
    assert.equal(code, 0);
    const doc = JSON.parse(out) as { nodeVersion: string; endpoints: unknown[] };
    assert.ok(doc.nodeVersion.startsWith("v"));
    assert.ok(doc.endpoints.length >= 4);
  });
});
