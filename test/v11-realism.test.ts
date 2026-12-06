import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, it } from "node:test";
import {
  chunkSpeechText,
  crossfadeJoin,
  DEFAULT_LEXICON_TR,
  enhanceBandwidthAir,
  encodeWav,
  getVoice,
  listVoices,
  normalizeSpeechText,
  phonemizeTurkishForKokoro,
  phonemizeTurkishForZerre,
  phonemizeTurkishWord,
  stitchSegments,
  TrendyolTtsBackend,
  VoxLoom,
} from "../src/index.js";

describe("v1.1.0: Neural Realism Core (Turkish G2P, Expanded Lexicon, Crossfade & Trendyol-TTS 48kHz)", () => {
  it("phonemizes Turkish words with soft-g lengthening, palatalization, and morphological stress", () => {
    const yagmur = phonemizeTurkishWord("yağmur");
    assert.ok(yagmur.phones.includes("aː"), `Expected soft-g lengthened aː in ${yagmur.phones.join(" ")}`);

    // Irregular Sezer stress on Ankara (initial syllable = index 0)
    const ankara = phonemizeTurkishWord("Ankara");
    assert.equal(ankara.stress[0], 1, "Ankara should carry stress on its initial vowel");

    // Pre-stressing negation suffix (-miyorum stresses stem syllable before -mi)
    const gelmiyorum = phonemizeTurkishWord("gelmiyorum");
    const stressedPos = gelmiyorum.stress.indexOf(1);
    assert.ok(stressedPos > 0 && stressedPos < gelmiyorum.phones.length - 4, "Negation -miyorum should shift stress onto stem");

    // Unaccented clitic 'mi' should carry zero stress
    const clitic = phonemizeTurkishWord("mi");
    assert.ok(clitic.stress.every((s) => s === 0), "Question clitic 'mi' must remain unstressed");

    // Zerre token IDs start with <bos> (1) and end with <eos> (2)
    const zerre = phonemizeTurkishForZerre("Merhaba Ankara! Bugün hava çok güzel.");
    assert.equal(zerre.symbols[0], "<bos>");
    assert.equal(zerre.symbols[zerre.symbols.length - 1], "<eos>");
    assert.equal(zerre.ids.length, zerre.stress.length);
    assert.ok(zerre.ids.length > 20);

    // Kikiri Kokoro-82M Turkish IPA maps ɫ->l, tʃ->ʧ, dʒ->ʤ and includes primary stress ˈ
    const kokoroIpa = phonemizeTurkishForKokoro("Çok güzel çay içelim.");
    assert.ok(kokoroIpa.includes("ʧ"), `Expected ʧ affricate in '${kokoroIpa}'`);
    assert.ok(kokoroIpa.includes("ˈ"), `Expected primary stress marker ˈ in '${kokoroIpa}'`);
    assert.ok(!kokoroIpa.includes("ɫ"), "Kokoro IPA must map dark l (ɫ) to l");
  });

  it("expands 100+ Turkish foreign/tech loanwords cleanly via DEFAULT_LEXICON_TR", () => {
    assert.ok(Object.keys(DEFAULT_LEXICON_TR).length >= 100);
    const res = normalizeSpeechText(
      "GitHub, Claude, OpenAI, YouTube ve Docker üzerinden Podcast yayınlıyoruz.",
      { lang: "tr", useDefaultLexicon: true },
    );
    assert.match(res.normalized, /Git Hab/);
    assert.match(res.normalized, /Klod/);
    assert.match(res.normalized, /Opın Ey Ay/);
    assert.match(res.normalized, /Yutub/);
    assert.match(res.normalized, /Dakır/);
    assert.match(res.normalized, /Podkest/);
  });

  it("merges short adjacent sentences when preserveParagraphContext is enabled", () => {
    const text = "Birinci cümle kısa. İkinci cümle de kısa.\n\nYeni paragraf burada başlar.";
    const splitDefault = chunkSpeechText(text, { maxChars: 200 });
    const mergedCtx = chunkSpeechText(text, { maxChars: 200, preserveParagraphContext: true });
    assert.equal(splitDefault.length, 3);
    assert.equal(mergedCtx.length, 2);
    assert.equal(mergedCtx[0]?.text, "Birinci cümle kısa. İkinci cümle de kısa.");
    assert.equal(mergedCtx[1]?.text, "Yeni paragraf burada başlar.");
  });

  it("performs equal-power crossfade joins and 22kHz harmonic air enhancement cleanly", () => {
    const sr = 24000;
    const a = new Float32Array(2400).fill(0.4);
    const b = new Float32Array(2400).fill(0.4);
    const joined = crossfadeJoin(a, b, sr, 10); // 240 sample overlap
    assert.equal(joined.length, 2400 + 2400 - 240);
    assert.ok(joined.every((x) => Number.isFinite(x) && Math.abs(x) <= 0.7));

    const stitched = stitchSegments(
      [
        { pcm: a, pauseAfterMs: 120, kind: "speech" },
        { pcm: b, pauseAfterMs: 0, kind: "speech" },
      ],
      sr,
      { crossfadeMs: 12 },
    );
    assert.ok(stitched.length > 5000);
    assert.ok(stitched.every((x) => Number.isFinite(x)));

    // Harmonic air exciter on a 4 kHz tone should stay finite and bounded
    const tone = new Float32Array(2205);
    for (let i = 0; i < tone.length; i++) tone[i] = 0.25 * Math.sin((2 * Math.PI * 4000 * i) / 22050);
    const airy = enhanceBandwidthAir(tone, 22050, 0.08);
    assert.equal(airy.length, tone.length);
    assert.ok(airy.every((x) => Number.isFinite(x) && Math.abs(x) < 1));
  });

  it("registers v1.1.0 realism voices and connects TrendyolTtsBackend over HTTP at 48 kHz", async () => {
    assert.ok(listVoices().length >= 80, `Expected >=80 voices, got ${listVoices().length}`);
    assert.equal(getVoice("trendyol_tr")?.sampleRate, 48000);
    assert.equal(getVoice("tr_nisan")?.modelId, "duxx/kikiri_turkish_nisanONNX");
    assert.equal(getVoice("tr_zerre_a")?.modelId, "erkint/zerre-tts");
    assert.equal(getVoice("pocket_alba")?.modelId, "kyutai/pocket-tts");

    // Mock 48 kHz Trendyol-TTS server
    let receivedPayload: Record<string, unknown> = {};
    const srv = createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on("data", (c: Buffer) => chunks.push(c));
      req.on("end", () => {
        receivedPayload = JSON.parse(Buffer.concat(chunks).toString("utf8")) as Record<string, unknown>;
        const samples = new Float32Array(4800);
        for (let i = 0; i < samples.length; i++) samples[i] = 0.2 * Math.sin((2 * Math.PI * 220 * i) / 48000);
        const wav = encodeWav(samples, 48000);
        res.writeHead(200, { "Content-Type": "audio/wav" });
        res.end(Buffer.from(wav));
      });
    });
    await new Promise<void>((resolve) => srv.listen(0, "127.0.0.1", () => resolve()));
    const { port } = srv.address() as AddressInfo;

    try {
      const engine = new VoxLoom({
        backends: [new TrendyolTtsBackend({ baseUrl: `http://127.0.0.1:${port}`, cfgValue: 2.0, inferenceTimesteps: 16 })],
      });
      const out = await engine.speak({
        text: "Merhaba Türkiye!",
        voice: "trendyol_tr",
        lang: "tr",
        master: { enabled: false },
      });
      assert.equal(out.backend, "trendyol");
      assert.equal(out.sampleRate, 48000);
      assert.equal(receivedPayload["cfg_value"], 2.0);
      assert.equal(receivedPayload["inference_timesteps"], 16);
      assert.equal(receivedPayload["voice"], "trendyol_tr");
    } finally {
      await new Promise<void>((resolve) => srv.close(() => resolve()));
    }
  });
});
