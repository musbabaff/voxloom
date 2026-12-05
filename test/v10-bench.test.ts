import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatBenchmarkMarkdown, runBenchmark } from "../src/bench.js";
import { VoxLoom } from "../src/engine.js";
import type { TtsBackend } from "../src/types.js";

function makeBenchBackend(): TtsBackend {
  return {
    id: "custom",
    label: "Bench Synth",
    supportsVoice: () => true,
    async synthesizeChunk({ text }) {
      const sr = 24000;
      const n = Math.max(4800, Math.min(24000, text.length * 240));
      const samples = new Float32Array(n);
      for (let i = 0; i < n; i++) samples[i] = 0.24 * Math.sin((2 * Math.PI * 210 * i) / sr);
      return { samples, sampleRate: sr };
    },
  };
}

describe("v1.0.0: VoxLoom Acoustic & Latency Benchmark suite", () => {
  it("runs multi-language / multi-format benchmarks and formats a Markdown report", async () => {
    const engine = new VoxLoom({ backends: [makeBenchBackend()], cache: true });
    const report = await runBenchmark(engine);
    assert.equal(report.rows.length, 5);
    for (const row of report.rows) {
      assert.ok(row.durationSec > 0.1);
      assert.ok(row.bytes > 100);
      assert.ok(row.outputLufs > -22 && row.outputLufs < -10);
      assert.ok(row.peakDb <= -0.5);
    }
    const md = formatBenchmarkMarkdown(report);
    assert.match(md, /# VoxLoom Acoustic & Latency Benchmark/);
    assert.match(md, /Twilio Telephony/);
    assert.match(md, /Turkish Warm Studio/);
  });
});
