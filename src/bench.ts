import { performance } from "node:perf_hooks";
import type { VoxLoom } from "./engine.js";
import type { AudioFormat, MasteringProfile } from "./types.js";

export interface BenchmarkCase {
  readonly label: string;
  readonly text: string;
  readonly lang: string;
  readonly voice?: string;
  readonly profile: MasteringProfile;
  readonly format: AudioFormat;
}

export interface BenchmarkRow {
  readonly label: string;
  readonly lang: string;
  readonly format: AudioFormat;
  readonly profile: MasteringProfile;
  readonly durationSec: number;
  readonly elapsedMs: number;
  readonly rtf: number;
  readonly outputLufs: number;
  readonly peakDb: number;
  readonly bytes: number;
  readonly cachedMs: number;
}

export interface BenchmarkReport {
  readonly generatedAt: string;
  readonly nodeVersion: string;
  readonly rows: readonly BenchmarkRow[];
}

export const DEFAULT_BENCHMARK_CASES: readonly BenchmarkCase[] = [
  {
    label: "Turkish Warm Studio (WAV)",
    text: "Dr. Ayşe 15.03.2026'da saat 14:30'da ₺1.250,50 tutarındaki raporu %85 hızlandırdı.",
    lang: "tr",
    profile: "warm",
    format: "wav",
  },
  {
    label: "English Flagship (WAV)",
    text: "Release v1.0.0 shipped at 19:05 with $1,250.50 saved and studio mastering.",
    lang: "en",
    profile: "warm",
    format: "wav",
  },
  {
    label: "Azerbaijani News (WAV)",
    text: "Salam! Saat 14:30-da 150 ₼ məbləğində yeni açıq mənbəli yeniləmə yayımlandı.",
    lang: "az",
    profile: "broadcast",
    format: "wav",
  },
  {
    label: "Twilio Telephony (G.711 mu-law 8kHz)",
    text: "Welcome to VoxLoom telephony. Your confirmation code is 4092.",
    lang: "en",
    profile: "broadcast",
    format: "mulaw",
  },
  {
    label: "Low-Latency Raw Stream (PCM16)",
    text: "Streaming low-latency audio chunk directly to real-time voice agents.",
    lang: "en",
    profile: "intimate",
    format: "pcm",
  },
];

/**
 * Benchmarks latency, real-time factor (RTF), ITU-R BS.1770 loudness accuracy,
 * true peak compliance, payload size, and cache hit speed across languages and formats.
 */
export async function runBenchmark(
  engine: VoxLoom,
  cases: readonly BenchmarkCase[] = DEFAULT_BENCHMARK_CASES,
): Promise<BenchmarkReport> {
  const rows: BenchmarkRow[] = [];

  for (const c of cases) {
    const t0 = performance.now();
    const res = await engine.speak({
      text: c.text,
      lang: c.lang,
      voice: c.voice,
      format: c.format,
      cache: false,
      master: { enabled: true, profile: c.profile },
    });
    const elapsedMs = Number((performance.now() - t0).toFixed(1));
    const dur = Math.max(0.01, res.metrics.durationSec);
    const rtf = Number((elapsedMs / 1000 / dur).toFixed(3));

    // Warm cache + measure cache-hit speed
    await engine.speak({
      text: c.text,
      lang: c.lang,
      voice: c.voice,
      format: c.format,
      cache: true,
      master: { enabled: true, profile: c.profile },
    });
    const tc0 = performance.now();
    await engine.speak({
      text: c.text,
      lang: c.lang,
      voice: c.voice,
      format: c.format,
      cache: true,
      master: { enabled: true, profile: c.profile },
    });
    const cachedMs = Number((performance.now() - tc0).toFixed(2));

    rows.push({
      label: c.label,
      lang: res.lang,
      format: c.format,
      profile: c.profile,
      durationSec: res.metrics.durationSec,
      elapsedMs,
      rtf,
      outputLufs: res.metrics.outputLufs,
      peakDb: res.metrics.peakDb,
      bytes: res.audio.byteLength,
      cachedMs,
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    nodeVersion: process.version,
    rows,
  };
}

/** Formats a benchmark report as a clean GitHub Flavored Markdown table. */
export function formatBenchmarkMarkdown(report: BenchmarkReport): string {
  const lines = [
    `# VoxLoom Acoustic & Latency Benchmark`,
    ``,
    `Generated: \`${report.generatedAt}\` · Runtime: \`Node ${report.nodeVersion}\``,
    ``,
    `| Scenario | Format | Duration | Latency | RTF | Output LUFS | Peak dBTP | Payload | Cache Hit |`,
    `|---|---|---:|---:|---:|---:|---:|---:|---:|`,
  ];
  for (const r of report.rows) {
    lines.push(
      `| ${r.label} | \`${r.format}\` | ${r.durationSec.toFixed(2)}s | ${r.elapsedMs.toFixed(1)} ms | ${r.rtf.toFixed(3)}x | ${r.outputLufs.toFixed(1)} | ${r.peakDb.toFixed(1)} dB | ${(r.bytes / 1024).toFixed(1)} KB | ${r.cachedMs.toFixed(2)} ms |`,
    );
  }
  return lines.join("\n");
}
