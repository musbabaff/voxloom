import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, it } from "node:test";
import { applyEnvironmentPreset, isolateVoice } from "../src/dsp.js";
import { CsmBackend, F5TtsBackend, OrpheusBackend, VoxLoom } from "../src/engine.js";
import { directProsody, suggestChunkMicroTempo } from "../src/prosody.js";
import { encodeRecipeQuery, getVoiceRecipe, parseRecipeQuery, VOICE_RECIPES } from "../src/recipes.js";
import { startVoxLoomServer } from "../src/server.js";
import { listSfxNames, synthesizeSfx } from "../src/sfx.js";
import { decodeWav, encodeWav } from "../src/wav.js";

function makeSineWav(sr = 24000, sec = 0.25): Uint8Array {
  const n = Math.round(sr * sec);
  const s = new Float32Array(n);
  for (let i = 0; i < n; i++) s[i] = 0.28 * Math.sin((2 * Math.PI * 240 * i) / sr);
  return encodeWav(s, sr);
}

describe("v0.8.0: DSP v3 Voice Isolator, Environments, Auto-Prosody, SFX, Recipes & SOTA Backends", () => {
  it("cleans noisy speech with Voice Isolator and shapes acoustic environment presets", () => {
    const sr = 24000;
    const n = sr * 1; // 1.0s: 0-0.3s noise, 0.3-0.7s speech+noise, 0.7-1.0s noise
    const noisy = new Float32Array(n);
    let seed = 42;
    const rng = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return (seed / 0xffffffff) * 2 - 1;
    };
    for (let i = 0; i < n; i++) {
      const rumble = 0.06 * Math.sin((2 * Math.PI * 45 * i) / sr);
      const hiss = 0.015 * rng();
      const speech = i >= sr * 0.3 && i <= sr * 0.7 ? 0.35 * Math.sin((2 * Math.PI * 300 * i) / sr) : 0;
      noisy[i] = rumble + hiss + speech;
    }

    const iso = isolateVoice(noisy, sr, { noiseReductionDb: -28 });
    assert.equal(iso.samples.length, n);
    assert.ok(iso.metrics.outputLufs > -22 && iso.metrics.outputLufs < -11);

    // Measure quiet-gap RMS vs speech-body RMS after isolation
    let quietSq = 0;
    let bodySq = 0;
    for (let i = 0; i < Math.round(sr * 0.2); i++) quietSq += (iso.samples[i] ?? 0) ** 2;
    for (let i = Math.round(sr * 0.35); i < Math.round(sr * 0.65); i++) bodySq += (iso.samples[i] ?? 0) ** 2;
    assert.ok(Math.sqrt(quietSq) < Math.sqrt(bodySq) * 0.25, "Noise floor gap should be strongly attenuated");

    // Verify all acoustic environments stay finite and bounded
    for (const env of ["booth", "radio", "telephone", "hall", "asmr"] as const) {
      const out = applyEnvironmentPreset(iso.samples, sr, env);
      assert.equal(out.length, n);
      let maxAbs = 0;
      for (let i = 0; i < out.length; i++) {
        assert.ok(Number.isFinite(out[i]), `Non-finite sample in env=${env}`);
        maxAbs = Math.max(maxAbs, Math.abs(out[i]!));
      }
      assert.ok(maxAbs > 0.01 && maxAbs < 2.5);
    }
  });

  it("directs human prosody cues, micro-tempo, procedural SFX, and shareable voice recipes", () => {
    const tr = directProsody("Bu sistem harika... (sessizce söylüyorum), ama hızı inanılmaz: deneyin!", "tr");
    assert.ok(tr.cuesInserted >= 3);
    assert.match(tr.text, /\[pause 260ms\]/);
    assert.match(tr.text, /\[calm\] sessizce söylüyorum \[\/calm\]/);
    assert.match(tr.text, /\[breath\] ama/);

    assert.ok(suggestChunkMicroTempo("Gerçekten mi?", 1.0) < 1.0);
    assert.ok(suggestChunkMicroTempo("Harika haber!", 1.0) > 1.0);

    // Procedural SFX
    assert.equal(listSfxNames().length, 8);
    for (const name of listSfxNames()) {
      const sfx = synthesizeSfx(name, 24000);
      assert.ok(sfx.samples.length > 4000, `SFX ${name} too short`);
    }

    // 15 Curated Voice Recipes + URL query round-trip
    assert.equal(VOICE_RECIPES.length, 15);
    const gece = getVoiceRecipe("gece-radyosu-tr");
    assert.ok(gece);
    const qs = encodeRecipeQuery({
      recipe: gece.id,
      voice: gece.voice,
      profile: gece.profile,
      env: gece.environment,
      rate: gece.speed,
      autoProsody: true,
    });
    const parsed = parseRecipeQuery(`?${qs}`);
    assert.equal(parsed.recipe?.id, "gece-radyosu-tr");
    assert.equal(parsed.env, "radio");
    assert.equal(parsed.rate, 0.94);
    assert.equal(parsed.autoProsody, true);
  });

  it("connects Orpheus-TTS, Sesame CSM-1B, F5-TTS backends and serves /v1/audio/isolate, /v1/audio/sfx, /v1/recipes", async () => {
    const hits: string[] = [];
    const wav = makeSineWav();
    const mock = createServer(async (req, res) => {
      hits.push(req.url ?? "/");
      res.statusCode = 200;
      res.setHeader("Content-Type", "audio/wav");
      res.end(Buffer.from(wav));
    });
    await new Promise<void>((r) => mock.listen(0, "127.0.0.1", r));
    const base = `http://127.0.0.1:${(mock.address() as AddressInfo).port}`;

    const engine = new VoxLoom({
      backends: [
        new OrpheusBackend({ baseUrl: base }),
        new CsmBackend({ baseUrl: base }),
        new F5TtsBackend({ baseUrl: base }),
      ],
    });
    const srv = await startVoxLoomServer({ engine, host: "127.0.0.1", port: 0 });
    try {
      const r1 = await engine.speak({ text: "Hello <laugh>!", voice: "orpheus_tara", autoProsody: true, environment: "radio" });
      assert.equal(r1.backend, "orpheus");
      const r2 = await engine.speak({ text: "Context turn one.", voice: "csm_conversational" });
      assert.equal(r2.backend, "csm");
      const r3 = await engine.speak({ text: "Cloned line.", voice: "f5_clone" });
      assert.equal(r3.backend, "f5");
      assert.deepEqual(hits, ["/v1/audio/speech", "/generate", "/tts"]);

      // HTTP /v1/recipes
      const recRes = await fetch(`${srv.url}/v1/recipes`);
      const recJson = (await recRes.json()) as { total: number };
      assert.equal(recJson.total, 15);

      // HTTP /v1/audio/sfx
      const sfxRes = await fetch(`${srv.url}/v1/audio/sfx`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "chime" }),
      });
      assert.equal(sfxRes.status, 200);
      const sfxWav = decodeWav(new Uint8Array(await sfxRes.arrayBuffer()));
      assert.ok(sfxWav.samples.length > 10000);

      // HTTP /v1/audio/isolate
      const isoRes = await fetch(`${srv.url}/v1/audio/isolate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audioBase64: Buffer.from(wav).toString("base64") }),
      });
      assert.equal(isoRes.status, 200);
      assert.ok(isoRes.headers.get("x-voxloom-noise-floor-db") !== null);
    } finally {
      await srv.close();
      await new Promise<void>((r) => mock.close(() => r()));
    }
  });
});
