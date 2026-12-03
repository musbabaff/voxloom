import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { timeStretchWsola } from "../src/dsp.js";
import { dubSubtitles, parseSubtitles } from "../src/dubbing.js";
import { CustomBackend, VoxLoom } from "../src/engine.js";
import { extractReadableText, podifySource, scriptifyArticleToPodcast } from "../src/podify.js";
import { startVoxLoomServer } from "../src/server.js";

function makeBackend() {
  return new CustomBackend(({ text }) => {
    const sr = 24000;
    const len = Math.max(9600, Math.min(36000, text.length * 360));
    const samples = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      samples[i] = 0.2 * Math.sin((2 * Math.PI * 220 * i) / sr);
    }
    return { samples, sampleRate: sr };
  }, "v0.5 Test Backend");
}

describe("v0.5.0: WSOLA time-stretch, SRT dubbing, and NotebookLM-style podify", () => {
  it("time-stretches speech with WSOLA without blowing up amplitude", () => {
    const sr = 24000;
    const pcm = new Float32Array(sr); // 1.0s
    for (let i = 0; i < sr; i++) pcm[i] = 0.25 * Math.sin((2 * Math.PI * 220 * i) / sr);
    const faster = timeStretchWsola(pcm, sr, 1.4);
    assert.ok(faster.length < pcm.length * 0.78 && faster.length > pcm.length * 0.65);
    const maxAbs = faster.reduce((m, s) => Math.max(m, Math.abs(s)), 0);
    assert.ok(maxAbs > 0.1 && maxAbs < 0.6);
  });

  it("parses SRT/VTT and dubs subtitles with automatic WSOLA slot fitting", async () => {
    const srt = `1
00:00:00,000 --> 00:00:00,650
Merhaba, bu cümle slota sığmak için WSOLA ile sıkıştırılacak.

2
00:00:00,720 --> 00:00:02,400
İkinci altyazı tam zamanında başlar.`;

    const parsed = parseSubtitles(srt);
    assert.equal(parsed.length, 2);
    assert.equal(parsed[1]?.startSec, 0.72);

    const engine = new VoxLoom({ backends: [makeBackend()] });
    const dubbed = await dubSubtitles(engine, srt, { lang: "tr", maxSpeedup: 1.5 });
    assert.equal(dubbed.stats.totalCues, 2);
    assert.ok(dubbed.stats.stretchedCues >= 1, "Long first cue should trigger WSOLA time-stretch");
    assert.ok(dubbed.metrics.durationSec >= 2.0);
    assert.ok(dubbed.audio.byteLength > 20000);
  });

  it("extracts readable text, scriptifies articles into 2-speaker podcast, and serves /v1/dub & /v1/podify", async () => {
    const html = `<html><head><title>Open Voice 2026</title></head><body><nav>Menu</nav><article><p>Açık kaynak ses sentezi 2026 yılında tarayıcı içi sinir ağları ve yerel GPU modelleriyle bambaşka bir seviyeye ulaştı.</p><p>Artık geliştiriciler bulut API faturaları olmadan stüdyo kalitesinde Türkçe podcast ve video dublaj üretebiliyor.</p></article></body></html>`;
    const extracted = extractReadableText(html);
    assert.equal(extracted.title, "Open Voice 2026");
    assert.equal(extracted.paragraphs.length, 2);

    const scripted = await scriptifyArticleToPodcast(html, { lang: "tr" });
    assert.equal(scripted.lang, "tr");
    assert.ok(scripted.turnCount >= 4);
    assert.match(scripted.script, /\[Host\]:/);
    assert.match(scripted.script, /\[Guest\]:/);

    const engine = new VoxLoom({ backends: [makeBackend()] });
    const pod = await podifySource(engine, html, { lang: "tr", stereo: true });
    assert.equal(pod.channels, 2);
    assert.ok(pod.srt.includes("Host:"));

    const running = await startVoxLoomServer({ engine, port: 0 });
    try {
      const dubRes = await fetch(`${running.url}/v1/dub`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          srt: "1\n00:00:00,000 --> 00:00:01,000\nHello dubbed video!",
          response_format: "json",
        }),
      });
      assert.equal(dubRes.status, 200);
      const dubJson = (await dubRes.json()) as { stats: { totalCues: number }; audioBase64: string };
      assert.equal(dubJson.stats.totalCues, 1);
      assert.ok(dubJson.audioBase64.length > 100);

      const podRes = await fetch(`${running.url}/v1/podify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: html, lang: "tr", response_format: "json" }),
      });
      assert.equal(podRes.status, 200);
      const podJson = (await podRes.json()) as { turnCount: number; channels: number; srt: string };
      assert.ok(podJson.turnCount >= 4);
      assert.equal(podJson.channels, 2);
      assert.ok(podJson.srt.includes("-->"));
    } finally {
      await running.close();
    }
  });
});
