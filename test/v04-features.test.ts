import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { runCli } from "../src/cli.js";
import { CustomBackend, VoxLoom } from "../src/engine.js";
import { generateHookConfig, installAgentHook } from "../src/hooks.js";
import { startVoxLoomServer } from "../src/server.js";
import { generateVisemes } from "../src/visemes.js";
import { resolveVoice } from "../src/voices.js";

function makeBackend() {
  return new CustomBackend(({ text }) => {
    const sr = 24000;
    const len = Math.max(4800, Math.min(20000, text.length * 140));
    const samples = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      samples[i] = 0.22 * Math.sin((2 * Math.PI * 210 * i) / sr);
    }
    return { samples, sampleRate: sr };
  }, "v0.4 Test Backend");
}

describe("v0.4.0: ElevenLabs Drop-In API, Oculus Visemes, and Agent Hooks", () => {
  it("maps official ElevenLabs voice IDs and names to open-weight VoxLoom voices", () => {
    assert.equal(resolveVoice("21m00Tcm4TlvDq8ikWAM", "en").voiceId, "af_heart");
    assert.equal(resolveVoice("pNInz6obpgDQGcFmaJgB", "en").voiceId, "am_adam");
    assert.equal(resolveVoice("rachel", "en").voiceId, "af_heart");
    assert.equal(resolveVoice("antoni", "en").voiceId, "am_michael");
  });

  it("serves ElevenLabs /v1/text-to-speech/:voice_id, /stream, and /with-timestamps", async () => {
    const engine = new VoxLoom({ backends: [makeBackend()], cache: true });
    const running = await startVoxLoomServer({ engine, port: 0 });
    try {
      const r1 = await fetch(`${running.url}/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: "Hello from drop-in ElevenLabs local replacement.",
          voice_settings: { speed: 1.05, style: 0.5 },
        }),
      });
      assert.equal(r1.status, 200);
      assert.equal(r1.headers.get("x-voxloom-compat"), "elevenlabs");
      assert.equal(r1.headers.get("x-voxloom-voice"), "af_heart");
      const wavBytes = new Uint8Array(await r1.arrayBuffer());
      assert.ok(wavBytes.byteLength > 1000);

      const r2 = await fetch(`${running.url}/v1/text-to-speech/rachel/with-timestamps`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "Merhaba dünya!" }),
      });
      assert.equal(r2.status, 200);
      const data = (await r2.json()) as {
        audio_base64: string;
        alignment: { characters: string[] };
        visemes: { fps: number; frames: unknown[]; cues: unknown[] };
      };
      assert.ok(data.audio_base64.length > 100);
      assert.ok(data.alignment.characters.length > 5);
      assert.equal(data.visemes.fps, 40);
      assert.ok(data.visemes.frames.length > 5);

      const r3 = await fetch(`${running.url}/v1/text-to-speech/rachel/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "First stream. Second stream." }),
      });
      assert.equal(r3.status, 200);
      assert.ok((await r3.arrayBuffer()).byteLength > 1000);
    } finally {
      await running.close();
    }
  });

  it("generates lip-sync viseme timelines and installs Claude/Cursor voice hooks", async () => {
    const sr = 24000;
    const pcm = new Float32Array(sr);
    for (let i = 0; i < sr; i++) pcm[i] = 0.25 * Math.sin((2 * Math.PI * 190 * i) / sr);
    const timeline = generateVisemes("Merhaba, bugün testler geçti!", pcm, sr);
    assert.equal(timeline.fps, 40);
    assert.ok(timeline.cues.length >= 4);
    assert.ok(timeline.frames.some((f) => f.openness > 0.2));

    const claudeCfg = generateHookConfig("claude");
    assert.match(claudeCfg.snippet, /notify\.mjs/);
    const cursorCfg = generateHookConfig("cursor");
    assert.match(cursorCfg.snippet, /notify\.mjs/);

    const tmpDir = join(tmpdir(), `voxloom-hook-test-${Date.now()}`);
    try {
      const installed = await installAgentHook(tmpDir, "claude");
      assert.match(installed.scriptPath, /notify\.mjs$/);
      let cliOut = "";
      const code = await runCli(["hook", "print", "--target", "shell"], { stdout: (s) => { cliOut += s; } });
      assert.equal(code, 0);
      assert.match(cliOut, /notify\.mjs/);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
