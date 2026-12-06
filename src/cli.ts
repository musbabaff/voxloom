#!/usr/bin/env node
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { synthesizeAudiobook } from "./audiobook.js";
import { formatBenchmarkMarkdown, runBenchmark } from "./bench.js";
import { chunkSpeechText } from "./chunker.js";
import { runDoctor } from "./doctor.js";
import { dubSubtitles } from "./dubbing.js";
import {
  AhenkBackend,
  ChatterboxBackend,
  CsmBackend,
  F5TtsBackend,
  KokoroBackend,
  OpenAICompatibleBackend,
  OrpheusBackend,
  PiperBackend,
  Qwen3TtsBackend,
  TrendyolTtsBackend,
  VoxLoom,
} from "./engine.js";
import { isolateVoice } from "./dsp.js";
import { generateHookConfig, installAgentHook, type AgentHookTarget } from "./hooks.js";
import { loadLexiconFile } from "./lexicon.js";
import { runMcpStdioServer } from "./mcp.js";
import { normalizeSpeechText } from "./normalizer.js";
import { podifySource } from "./podify.js";
import { getDefaultModelsDir, listPullableVoices, listPulledModels, pullVoiceModel } from "./pull.js";
import { VOICE_RECIPES } from "./recipes.js";
import { startVoxLoomServer } from "./server.js";
import { listSfxNames, synthesizeSfx, type SfxName } from "./sfx.js";
import type { AudioFormat, BackendId, EnvironmentPreset, MasteringProfile, TtsBackend } from "./types.js";
import { generateVisemes } from "./visemes.js";
import { listVoices } from "./voices.js";
import { decodeWav, encodeWav } from "./wav.js";

const VERSION = "1.1.0";

const HELP_TEXT = `voxloom v${VERSION} — Studio-realistic multilingual open-weight TTS engine

Usage:
  voxloom pull <voice|all-tr|list>      Download Piper ONNX voice models automatically (like ollama pull)
  voxloom speak <text> [options]        Synthesize -16 LUFS mastered audio (wav|pcm|mulaw|alaw|mp3|opus) + SRT
  voxloom podcast <file> [options]      Render multi-speaker stereo podcast with optional music ducking
  voxloom dialogue <file> [options]     Alias for podcast / multi-speaker [Speaker]: script synthesis
  voxloom audiobook <file.md> [options] Split Markdown chapters into mastered WAV + SRT audiobook files
  voxloom dub <file.srt> [options]      Synthesize pitch-safe WSOLA time-aligned dubbed WAV from SRT/VTT
  voxloom podify <url|file> [options]   Convert article/URL/Markdown into 2-speaker stereo podcast WAV + SRT
  voxloom normalize <text> [options]    Inspect spoken-text normalization (TR/EN/AZ/DE/ES/FR), lexicon & prosody
  voxloom voices [options]              List open-weight neural voices (Turkish, English, 35+ langs)
  voxloom doctor [--json]               Detect GPU, Python, Piper, and local Chatterbox/Qwen3/Ahenk servers
  voxloom hook install [options]        Install voice notification hook for Claude Code, Cursor, or shell
  voxloom serve [options]               Start OpenAI + ElevenLabs HTTP, Chunked Stream, SSE & WebSocket server
  voxloom mcp [options]                 Start the MCP JSON-RPC stdio server for AI agents

Options:
  -o, --out <file>          Output WAV path (default: out.wav)
      --out-dir <dir>       Output directory for audiobook chapters (default: ./audiobook)
      --srt <file>          Write sample-accurate SubRip (.srt) subtitles alongside audio
      --vtt <file>          Write WebVTT (.vtt) subtitles alongside audio
      --visemes <file>      Write Oculus/Unity/Godot lip-sync viseme timeline JSON
      --target <name>       Hook target for 'voxloom hook install': claude | cursor | shell
  -v, --voice <id>          Voice ID, OpenAI alias, or blend (e.g. af_heart:0.65+af_bella:0.35)
  -l, --lang <code>         ISO 639-1 code (tr, en, es, fr, de, ja, zh, hi...) or auto
  -s, --speed <num>         Speaking speed 0.5-2.0 (default: 1.0)
  -b, --backend <id>        Backend: qwen3 | chatterbox | ahenk | kokoro | piper | openai
      --trendyol-url <u>    Trendyol-TTS 48 kHz VoxCPM2 Turkish server or HF Space URL
      --qwen-url <url>      Local Qwen3-TTS server (native Turkish + 10 langs, 3s cloning)
      --chatterbox-url <u>  Local Chatterbox Multilingual server (Turkish + 23 langs, emotion)
      --ahenk-url <url>     Local Ahenk Turkish VoxCPM2 / Cep server
      --openai-url <url>    OpenAI-compatible speech endpoint (e.g. http://127.0.0.1:8880/v1)
      --openai-model <id>   Model name for OpenAI-compatible backend (default: tts-1)
      --piper-dir <dir>     Directory holding Piper .onnx models
      --instruct <prompt>   Vocal acting/style prompt (Qwen3-TTS)
      --emotion <name>      Emotion preset (Ahenk: warm|happy|calm|neutral)
      --exaggeration <0-1>  Expressiveness level (Chatterbox, default 0.55)
      --ref-audio <path>    3-10s reference clip for zero-shot voice cloning
      --profile <name>      Mastering profile: warm | broadcast | intimate | natural | raw
      --lexicon <file>      Custom JSON pronunciation lexicon ({ "K8s": "Kubernetes" })
      --default-lexicon     Apply built-in tech & finance pronunciation lexicon
      --cache-dir <dir>     Enable persistent SHA-256 audio disk cache
      --stereo              Render stereo podcast soundstage (Host left, Guest right)
      --bed <music.wav>     Background music bed WAV mixed with automatic -18 dB speech ducking
      --voices <k=v,...>    Speaker-to-voice map for dialogue (e.g. Host=af_heart,Guest=am_michael)
      --no-master           Disable -16 LUFS studio vocal mastering
      --no-normalize        Disable spoken-text normalization
      --port <num>          HTTP server port (default: 8880)
      --host <addr>         HTTP server bind host (default: 127.0.0.1)
      --json                Output machine-readable JSON
  -h, --help                Show this help
      --version             Show version
`;

interface ParsedArgs {
  readonly positional: string[];
  readonly flags: Record<string, string | boolean>;
}

const BOOL_FLAGS = new Set([
  "help",
  "version",
  "json",
  "no-master",
  "no-normalize",
  "stdin",
  "stereo",
  "default-lexicon",
  "force",
  "auto-prosody",
  "markdown",
]);

function parseArgv(argv: readonly string[]): ParsedArgs {
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] ?? "";
    if (!arg.startsWith("-")) {
      positional.push(arg);
      continue;
    }

    if (arg === "-h" || arg === "--help") {
      flags["help"] = true;
    } else if (arg === "--version") {
      flags["version"] = true;
    } else if (arg.startsWith("--") && BOOL_FLAGS.has(arg.slice(2))) {
      flags[arg.slice(2)] = true;
    } else {
      const map: Record<string, string> = {
        "-o": "out",
        "-v": "voice",
        "-l": "lang",
        "-s": "speed",
        "-b": "backend",
      };
      const eqIdx = arg.indexOf("=");
      if (eqIdx > 0) {
        const key = arg.slice(0, eqIdx).replace(/^--?/, "");
        flags[key] = arg.slice(eqIdx + 1);
      } else {
        const key = map[arg] ?? arg.replace(/^--?/, "");
        const next = argv[i + 1];
        if (next && !next.startsWith("-")) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    }
  }
  return { positional, flags };
}

function buildEngineFromFlags(flags: Record<string, string | boolean>): VoxLoom {
  const backends: TtsBackend[] = [];
  const trendyolUrl =
    typeof flags["trendyol-url"] === "string" ? flags["trendyol-url"] : process.env["VOXLOOM_TRENDYOL_URL"];
  if (trendyolUrl) {
    backends.push(new TrendyolTtsBackend({ baseUrl: trendyolUrl, apiKey: process.env["VOXLOOM_API_KEY"] }));
  }
  const qwenUrl = typeof flags["qwen-url"] === "string" ? flags["qwen-url"] : process.env["VOXLOOM_QWEN_URL"];
  if (qwenUrl) {
    backends.push(new Qwen3TtsBackend({ baseUrl: qwenUrl, apiKey: process.env["VOXLOOM_API_KEY"] }));
  }
  const chatterboxUrl =
    typeof flags["chatterbox-url"] === "string" ? flags["chatterbox-url"] : process.env["VOXLOOM_CHATTERBOX_URL"];
  if (chatterboxUrl) {
    backends.push(new ChatterboxBackend({ baseUrl: chatterboxUrl, apiKey: process.env["VOXLOOM_API_KEY"] }));
  }
  const ahenkUrl = typeof flags["ahenk-url"] === "string" ? flags["ahenk-url"] : process.env["VOXLOOM_AHENK_URL"];
  if (ahenkUrl) {
    backends.push(new AhenkBackend({ baseUrl: ahenkUrl }));
  }
  const orpheusUrl = typeof flags["orpheus-url"] === "string" ? flags["orpheus-url"] : process.env["VOXLOOM_ORPHEUS_URL"];
  if (orpheusUrl) {
    backends.push(new OrpheusBackend({ baseUrl: orpheusUrl }));
  }
  const csmUrl = typeof flags["csm-url"] === "string" ? flags["csm-url"] : process.env["VOXLOOM_CSM_URL"];
  if (csmUrl) {
    backends.push(new CsmBackend({ baseUrl: csmUrl }));
  }
  const f5Url = typeof flags["f5-url"] === "string" ? flags["f5-url"] : process.env["VOXLOOM_F5_URL"];
  if (f5Url) {
    backends.push(new F5TtsBackend({ baseUrl: f5Url }));
  }
  const openaiUrl = typeof flags["openai-url"] === "string" ? flags["openai-url"] : process.env["VOXLOOM_OPENAI_URL"];
  if (openaiUrl) {
    backends.push(
      new OpenAICompatibleBackend({
        baseUrl: openaiUrl,
        apiKey: process.env["VOXLOOM_API_KEY"] ?? process.env["OPENAI_API_KEY"],
        model: typeof flags["openai-model"] === "string" ? flags["openai-model"] : "tts-1",
      }),
    );
  }
  backends.push(new KokoroBackend());
  backends.push(
    new PiperBackend({
      modelsDir: typeof flags["piper-dir"] === "string" ? flags["piper-dir"] : undefined,
    }),
  );

  const lexicon = typeof flags["lexicon"] === "string" ? loadLexiconFile(resolve(flags["lexicon"])) : undefined;
  const useDefaultLexicon = flags["default-lexicon"] === true;
  const cacheDir = typeof flags["cache-dir"] === "string" ? resolve(flags["cache-dir"]) : undefined;

  return new VoxLoom({
    backends,
    cache: Boolean(cacheDir) || true,
    cacheDir,
    normalize: {
      ...(lexicon ? { lexicon } : {}),
      ...(useDefaultLexicon ? { useDefaultLexicon: true } : {}),
    },
  });
}

function parseVoiceMapFlag(raw: string | boolean | undefined): Record<string, string> | undefined {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  const map: Record<string, string> = {};
  for (const pair of raw.split(",")) {
    const [k, v] = pair.split("=");
    if (k && v) map[k.trim()] = v.trim();
  }
  return map;
}

export async function runCli(
  argv: readonly string[],
  io: { stdout?: (s: string) => void; stderr?: (s: string) => void } = {},
): Promise<number> {
  const out = io.stdout ?? ((s: string) => process.stdout.write(s));
  const err = io.stderr ?? ((s: string) => process.stderr.write(s));

  const { positional, flags } = parseArgv(argv);
  if (flags["version"]) {
    out(`${VERSION}\n`);
    return 0;
  }

  const command = positional[0];
  if (!command || flags["help"]) {
    out(HELP_TEXT);
    return 0;
  }

  try {
    if (command === "hook") {
      const sub = positional[1] ?? "install";
      const target = (typeof flags["target"] === "string" ? flags["target"] : "claude") as AgentHookTarget;
      if (sub === "install") {
        const dir = typeof flags["out-dir"] === "string" ? resolve(flags["out-dir"]) : process.cwd();
        const installed = await installAgentHook(dir, target, {
          voice: typeof flags["voice"] === "string" ? flags["voice"] : undefined,
          lang: typeof flags["lang"] === "string" ? flags["lang"] : undefined,
        });
        out(`Installed VoxLoom ${target} voice hook:\n`);
        out(`  Notifier: ${installed.scriptPath}\n`);
        out(`  Config:   ${installed.configPath}\n`);
        out(`  Next:     ${installed.config.instructions}\n`);
        return 0;
      }
      const cfg = generateHookConfig(target);
      out(`${cfg.snippet}\n`);
      return 0;
    }

    if (command === "doctor") {
      const report = await runDoctor();
      if (flags["json"]) {
        out(`${JSON.stringify(report, null, 2)}\n`);
        return 0;
      }
      out(`VoxLoom Doctor (v${VERSION})\n`);
      out(`  Node.js:  ${report.nodeVersion} (${report.platform}/${report.arch})\n`);
      out(`  GPU:      ${report.gpu.detected ? report.gpu.name : "None (CPU mode)"}\n`);
      out(`  Python:   ${report.python.version}\n`);
      out(`  Piper:    ${report.piperCli.detail}\n`);
      out(`Local Endpoints:\n`);
      for (const ep of report.endpoints) {
        out(`  [${ep.reachable ? "ONLINE " : "offline"}] ${ep.name.padEnd(32)} ${ep.url} (${ep.detail})\n`);
      }
      if (report.recommendations.length > 0) {
        out(`Next Steps:\n`);
        for (const rec of report.recommendations) {
          out(`  * ${rec}\n`);
        }
      }
      return 0;
    }

    if (command === "voices") {
      const lang = typeof flags["lang"] === "string" ? flags["lang"] : undefined;
      const backend = typeof flags["backend"] === "string" ? (flags["backend"] as BackendId) : undefined;
      const voices = listVoices({ lang, backend });
      if (flags["json"]) {
        out(`${JSON.stringify(voices, null, 2)}\n`);
        return 0;
      }
      out(`ID               LANG   BACKEND     RATE    WEBGPU  DESCRIPTION\n`);
      out(`${"-".repeat(90)}\n`);
      for (const v of voices) {
        const line = [
          v.id.padEnd(16),
          v.locale.padEnd(6),
          v.backend.padEnd(11),
          `${v.sampleRate}Hz`.padEnd(7),
          (v.browserWebGpu ? "yes" : "local").padEnd(7),
          v.description,
        ].join(" ");
        out(`${line}\n`);
      }
      out(`\nTotal: ${voices.length} open-weight neural voices\n`);
      return 0;
    }

    if (command === "normalize") {
      const text = positional.slice(1).join(" ").trim();
      if (!text) {
        err("Usage: voxloom normalize <text> [--lang tr|en|auto] [--lexicon file.json] [--default-lexicon] [--json]\n");
        return 1;
      }
      const lang = typeof flags["lang"] === "string" ? flags["lang"] : "auto";
      const lexicon = typeof flags["lexicon"] === "string" ? loadLexiconFile(resolve(flags["lexicon"])) : undefined;
      const useDefaultLexicon = flags["default-lexicon"] === true;
      const result = normalizeSpeechText(text, { lang, lexicon, useDefaultLexicon });
      const chunks = chunkSpeechText(result.normalized);
      if (flags["json"]) {
        out(`${JSON.stringify({ ...result, chunks }, null, 2)}\n`);
        return 0;
      }
      out(`Language:        ${result.lang}\n`);
      out(`Normalized:      ${result.normalized}\n`);
      out(`Transformations: ${result.transformations.join(", ") || "none"}\n`);
      out(`Chunks (${chunks.length}):\n`);
      for (const ch of chunks) {
        const styleTag = ch.style ? `, style=${ch.style}` : "";
        out(`  [${ch.index}] (${ch.kind}${styleTag}, +${ch.pauseAfterMs}ms) ${ch.text || "[silence]"}\n`);
      }
      return 0;
    }

    if (command === "pull") {
      const target = positional[1];
      const modelsDir = typeof flags["dir"] === "string" ? resolve(flags["dir"]) : getDefaultModelsDir();
      if (!target || target === "list") {
        const installed = await listPulledModels(modelsDir);
        const pullable = listPullableVoices();
        if (flags["json"]) {
          out(`${JSON.stringify({ modelsDir, installed, pullable }, null, 2)}\n`);
          return 0;
        }
        out(`Models dir: ${modelsDir}\nInstalled (${installed.length}): ${installed.join(", ") || "none"}\n\nPullable Piper voices:\n`);
        for (const p of pullable) {
          out(`  ${p.voiceId.padEnd(18)} ${p.modelId}\n`);
        }
        return 0;
      }
      const targets = target === "all-tr" ? ["tr_fahrettin", "tr_dfki", "tr_fettah"] : [target];
      for (const v of targets) {
        const pulled = await pullVoiceModel(v, {
          modelsDir,
          force: flags["force"] === true,
          onProgress: (m) => out(`${m}\n`),
        });
        out(`Ready: ${pulled.voiceId} -> ${pulled.onnxPath}\n`);
      }
      return 0;
    }

    if (command === "isolate") {
      const inArg = positional[1];
      if (!inArg) {
        err("Usage: voxloom isolate <noisy.wav> [--out clean.wav] [--profile warm|intimate|broadcast]\n");
        return 1;
      }
      const raw = decodeWav(new Uint8Array(await readFile(resolve(inArg))));
      const profile = typeof flags["profile"] === "string" ? (flags["profile"] as MasteringProfile) : "warm";
      const iso = isolateVoice(raw.samples, raw.sampleRate, { profile });
      const outPath = resolve(typeof flags["out"] === "string" ? flags["out"] : "isolated.wav");
      await writeFile(outPath, encodeWav(iso.samples, iso.sampleRate));
      out(`Isolated speech -> ${outPath} (noise floor ${iso.noiseFloorDb} dBFS, output ${iso.metrics.outputLufs} LUFS, peak ${iso.metrics.peakDb} dB)\n`);
      return 0;
    }

    if (command === "sfx") {
      const rawName = (positional[1] ?? "whoosh").toLowerCase();
      if (rawName === "list") {
        out(`Available procedural SFX: ${listSfxNames().join(", ")}\n`);
        return 0;
      }
      if (!listSfxNames().includes(rawName as SfxName)) {
        err(`Unknown SFX '${rawName}'. Available: ${listSfxNames().join(", ")}\n`);
        return 1;
      }
      const sfx = synthesizeSfx(rawName as SfxName, 24000);
      const outPath = resolve(typeof flags["out"] === "string" ? flags["out"] : `${rawName}.wav`);
      await writeFile(outPath, encodeWav(sfx.samples, sfx.sampleRate));
      out(`Synthesized SFX '${sfx.name}' (${sfx.durationSec}s) -> ${outPath}\n`);
      return 0;
    }

    if (command === "bench") {
      const engine = buildEngineFromFlags(flags);
      const report = await runBenchmark(engine);
      if (flags["json"]) {
        out(`${JSON.stringify(report, null, 2)}\n`);
        return 0;
      }
      out(`${formatBenchmarkMarkdown(report)}\n`);
      return 0;
    }

    if (command === "recipes") {
      if (flags["json"]) {
        out(`${JSON.stringify(VOICE_RECIPES, null, 2)}\n`);
        return 0;
      }
      out(`Curated Studio Voice Recipes (${VOICE_RECIPES.length}):\n`);
      for (const r of VOICE_RECIPES) {
        out(`  ${r.id.padEnd(22)} ${r.voice.padEnd(14)} ${r.profile.padEnd(10)} env=${r.environment.padEnd(10)} ${r.title}\n`);
      }
      return 0;
    }

    if (command === "speak") {
      const text = positional.slice(1).join(" ").trim();
      if (!text) {
        err("Usage: voxloom speak <text> [--out out.wav] [--format wav|pcm|mulaw|alaw|mp3|opus] [--srt out.srt] [--voice af_heart]\n");
        return 1;
      }
      const engine = buildEngineFromFlags(flags);
      const outPath = resolve(typeof flags["out"] === "string" ? flags["out"] : "out.wav");
      const profile = typeof flags["profile"] === "string" ? (flags["profile"] as MasteringProfile) : undefined;
      const format = typeof flags["format"] === "string" ? (flags["format"].toLowerCase() as AudioFormat) : "wav";
      const res = await engine.speak({
        text,
        voice: typeof flags["voice"] === "string" ? flags["voice"] : undefined,
        lang: typeof flags["lang"] === "string" ? flags["lang"] : "auto",
        speed: typeof flags["speed"] === "string" ? Number(flags["speed"]) : undefined,
        backend: typeof flags["backend"] === "string" ? (flags["backend"] as BackendId) : undefined,
        format,
        instruct: typeof flags["instruct"] === "string" ? flags["instruct"] : undefined,
        emotion: typeof flags["emotion"] === "string" ? flags["emotion"] : undefined,
        exaggeration: typeof flags["exaggeration"] === "string" ? Number(flags["exaggeration"]) : undefined,
        referenceAudio: typeof flags["ref-audio"] === "string" ? flags["ref-audio"] : undefined,
        autoProsody: flags["auto-prosody"] === true,
        environment: typeof flags["env"] === "string" ? (flags["env"] as EnvironmentPreset) : undefined,
        master: flags["no-master"] ? false : profile ? { enabled: true, profile } : true,
        normalize: !flags["no-normalize"],
      });
      await writeFile(outPath, res.audio);
      if (typeof flags["srt"] === "string") {
        await writeFile(resolve(flags["srt"]), res.srt, "utf8");
      }
      if (typeof flags["vtt"] === "string") {
        await writeFile(resolve(flags["vtt"]), res.vtt, "utf8");
      }
      if (typeof flags["visemes"] === "string") {
        const vis = generateVisemes(res.normalizedText, res.pcm, res.sampleRate, res.timestamps);
        await writeFile(resolve(flags["visemes"]), JSON.stringify(vis, null, 2), "utf8");
      }
      out(
        `Wrote ${outPath} (${res.metrics.durationSec}s, ${res.sampleRate} Hz, ${res.metrics.outputLufs} LUFS, peak ${res.metrics.peakDb} dB, voice=${res.voice}, backend=${res.backend}, ${res.elapsedMs}ms)\n`,
      );
      return 0;
    }

    if (command === "dialogue" || command === "podcast") {
      const fileArg = positional[1];
      if (!fileArg) {
        err("Usage: voxloom podcast <script.txt> [--out podcast.wav] [--stereo] [--srt ep.srt] [--bed music.wav]\n");
        return 1;
      }
      const script = await readFile(resolve(fileArg), "utf8");
      const engine = buildEngineFromFlags(flags);
      const outPath = resolve(typeof flags["out"] === "string" ? flags["out"] : `${command}.wav`);
      const profile = typeof flags["profile"] === "string" ? (flags["profile"] as MasteringProfile) : undefined;
      let backgroundBedPcm: Float32Array | undefined;
      let backgroundBedSampleRate: number | undefined;
      if (typeof flags["bed"] === "string") {
        const bedBytes = new Uint8Array(await readFile(resolve(flags["bed"])));
        const decodedBed = decodeWav(bedBytes);
        backgroundBedPcm = decodedBed.samples;
        backgroundBedSampleRate = decodedBed.sampleRate;
      }
      const res = await engine.dialogue(script, {
        lang: typeof flags["lang"] === "string" ? flags["lang"] : "auto",
        voices: parseVoiceMapFlag(flags["voices"]),
        speed: typeof flags["speed"] === "string" ? Number(flags["speed"]) : undefined,
        backend: typeof flags["backend"] === "string" ? (flags["backend"] as BackendId) : undefined,
        stereo: flags["stereo"] === true || command === "podcast",
        backgroundBedPcm,
        backgroundBedSampleRate,
        master: flags["no-master"] ? false : profile ? { enabled: true, profile } : true,
        normalize: !flags["no-normalize"],
      });
      await writeFile(outPath, res.audio);
      if (typeof flags["srt"] === "string") {
        await writeFile(resolve(flags["srt"]), res.srt, "utf8");
      }
      if (typeof flags["vtt"] === "string") {
        await writeFile(resolve(flags["vtt"]), res.vtt, "utf8");
      }
      if (typeof flags["visemes"] === "string") {
        const vis = generateVisemes(res.normalizedText, res.pcm, res.sampleRate, res.timestamps);
        await writeFile(resolve(flags["visemes"]), JSON.stringify(vis, null, 2), "utf8");
      }
      out(
        `Wrote ${outPath} (${res.channels ?? 1}ch, ${res.metrics.durationSec}s, ${res.metrics.outputLufs} LUFS, voices=${res.voice}, ${res.elapsedMs}ms)\n`,
      );
      return 0;
    }

    if (command === "dub") {
      const fileArg = positional[1];
      if (!fileArg) {
        err("Usage: voxloom dub <subtitles.srt> [--out dubbed.wav] [--voice tr_fahrettin] [--max-speed 1.45]\n");
        return 1;
      }
      const srtText = await readFile(resolve(fileArg), "utf8");
      const engine = buildEngineFromFlags(flags);
      const outPath = resolve(typeof flags["out"] === "string" ? flags["out"] : "dubbed.wav");
      const res = await dubSubtitles(engine, srtText, {
        voice: typeof flags["voice"] === "string" ? flags["voice"] : undefined,
        lang: typeof flags["lang"] === "string" ? flags["lang"] : "auto",
        maxSpeedup: typeof flags["max-speed"] === "string" ? Number(flags["max-speed"]) : undefined,
      });
      await writeFile(outPath, res.audio);
      if (typeof flags["srt"] === "string") await writeFile(resolve(flags["srt"]), res.srt, "utf8");
      out(
        `Dubbed ${res.stats.totalCues} cues -> ${outPath} (${res.metrics.durationSec}s, ${res.stats.stretchedCues} WSOLA-fitted, max ${res.stats.maxStretchFactor}x, ${res.metrics.outputLufs} LUFS)\n`,
      );
      return 0;
    }

    if (command === "podify") {
      const targetArg = positional[1];
      if (!targetArg) {
        err("Usage: voxloom podify <url|article.md> [--out podcast.wav] [--srt ep.srt] [--llm-url http://127.0.0.1:11434/v1]\n");
        return 1;
      }
      const source = /^https?:\/\//i.test(targetArg) ? targetArg : await readFile(resolve(targetArg), "utf8");
      const engine = buildEngineFromFlags(flags);
      const outPath = resolve(typeof flags["out"] === "string" ? flags["out"] : "podify.wav");
      const res = await podifySource(engine, source, {
        lang: typeof flags["lang"] === "string" ? flags["lang"] : "auto",
        voices: parseVoiceMapFlag(flags["voices"]),
        llmUrl: typeof flags["llm-url"] === "string" ? flags["llm-url"] : undefined,
        llmModel: typeof flags["llm-model"] === "string" ? flags["llm-model"] : undefined,
        stereo: true,
      });
      await writeFile(outPath, res.audio);
      if (typeof flags["srt"] === "string") await writeFile(resolve(flags["srt"]), res.srt, "utf8");
      out(`Podified ${res.turnCount} turns -> ${outPath} (stereo, ${res.metrics.durationSec}s, ${res.metrics.outputLufs} LUFS)\n`);
      return 0;
    }

    if (command === "audiobook") {
      const fileArg = positional[1];
      if (!fileArg) {
        err("Usage: voxloom audiobook <book.md> [--out-dir ./audiobook] [--voice tr_fahrettin]\n");
        return 1;
      }
      const markdown = await readFile(resolve(fileArg), "utf8");
      const engine = buildEngineFromFlags(flags);
      const outDir = resolve(typeof flags["out-dir"] === "string" ? flags["out-dir"] : "./audiobook");
      await mkdir(outDir, { recursive: true });
      const profile = typeof flags["profile"] === "string" ? (flags["profile"] as MasteringProfile) : undefined;
      const book = await synthesizeAudiobook(engine, markdown, {
        voice: typeof flags["voice"] === "string" ? flags["voice"] : undefined,
        lang: typeof flags["lang"] === "string" ? flags["lang"] : "auto",
        speed: typeof flags["speed"] === "string" ? Number(flags["speed"]) : undefined,
        backend: typeof flags["backend"] === "string" ? (flags["backend"] as BackendId) : undefined,
        master: flags["no-master"] ? false : profile ? { enabled: true, profile } : true,
      });
      for (const ch of book.chapters) {
        await writeFile(join(outDir, `${ch.slug}.wav`), ch.audio);
        await writeFile(join(outDir, `${ch.slug}.srt`), ch.srt, "utf8");
      }
      await writeFile(
        join(outDir, "manifest.json"),
        JSON.stringify(
          {
            voice: book.voice,
            lang: book.lang,
            totalDurationSec: book.totalDurationSec,
            chapters: book.chapters.map((c) => ({
              index: c.index,
              title: c.title,
              file: `${c.slug}.wav`,
              srt: `${c.slug}.srt`,
              durationSec: c.durationSec,
              outputLufs: c.outputLufs,
            })),
          },
          null,
          2,
        ),
        "utf8",
      );
      out(`Wrote ${book.chapters.length} chapter(s) to ${outDir} (total ${book.totalDurationSec}s, voice=${book.voice})\n`);
      return 0;
    }

    if (command === "serve") {
      const engine = buildEngineFromFlags(flags);
      const host = typeof flags["host"] === "string" ? flags["host"] : "127.0.0.1";
      const port = typeof flags["port"] === "string" ? Number(flags["port"]) : 8880;
      const running = await startVoxLoomServer({ engine, host, port });
      out(`VoxLoom v${VERSION} OpenAI-compatible speech server listening at ${running.url}\n`);
      out(`  Studio UI:   ${running.url}/\n`);
      out(`  Speech API:  POST ${running.url}/v1/audio/speech\n`);
      out(`  Stream SSE:  POST ${running.url}/v1/audio/stream\n`);
      out(`  Voices API:  GET  ${running.url}/v1/voices\n`);
      out(`  Doctor API:  GET  ${running.url}/v1/doctor\n`);
      await new Promise<void>((resolveStop) => {
        const shutdown = () => {
          void running.close().finally(resolveStop);
        };
        process.once("SIGINT", shutdown);
        process.once("SIGTERM", shutdown);
      });
      return 0;
    }

    if (command === "mcp") {
      const engine = buildEngineFromFlags(flags);
      runMcpStdioServer(engine);
      return 0;
    }

    err(`Unknown command '${command}'. Run 'voxloom --help' for usage.\n`);
    return 1;
  } catch (e) {
    err(`Error: ${e instanceof Error ? e.message : String(e)}\n`);
    return 1;
  }
}

const isEntrypoint =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isEntrypoint) {
  void runCli(process.argv.slice(2)).then((code) => {
    if (code !== 0) process.exitCode = code;
  });
}
