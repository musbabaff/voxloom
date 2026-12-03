#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chunkSpeechText } from "./chunker.js";
import {
  AhenkBackend,
  ChatterboxBackend,
  KokoroBackend,
  OpenAICompatibleBackend,
  PiperBackend,
  Qwen3TtsBackend,
  VoxLoom,
} from "./engine.js";
import { runMcpStdioServer } from "./mcp.js";
import { normalizeSpeechText } from "./normalizer.js";
import { startVoxLoomServer } from "./server.js";
import type { BackendId, MasteringProfile, TtsBackend } from "./types.js";
import { listVoices } from "./voices.js";

const VERSION = "0.2.0";

const HELP_TEXT = `voxloom v${VERSION} — Studio-realistic multilingual open-weight TTS engine

Usage:
  voxloom speak <text> [options]      Synthesize natural, -16 LUFS mastered WAV speech
  voxloom dialogue <file> [options]   Synthesize a multi-speaker [Speaker]: script
  voxloom normalize <text> [options]  Inspect spoken-text normalization & prosody chunks
  voxloom voices [options]            List 60+ open-weight neural voices (Turkish, English, 20+ langs)
  voxloom serve [options]             Start an OpenAI-compatible /v1/audio/speech HTTP server
  voxloom mcp [options]               Start the MCP JSON-RPC stdio server for AI agents

Options:
  -o, --out <file>          Output WAV path (default: out.wav)
  -v, --voice <id>          Voice ID, OpenAI alias, or blend (e.g. af_heart:0.65+af_bella:0.35)
  -l, --lang <code>         ISO 639-1 code (tr, en, es, fr, de, ja, zh, hi...) or auto
  -s, --speed <num>         Speaking speed 0.5–2.0 (default: 1.0)
  -b, --backend <id>          Backend: qwen3 | chatterbox | ahenk | kokoro | piper | openai
      --qwen-url <url>        Local Qwen3-TTS server (native Turkish + 10 langs, 3s cloning)
      --chatterbox-url <url>  Local Chatterbox Multilingual server (Turkish + 23 langs, emotion)
      --ahenk-url <url>       Local Ahenk Turkish VoxCPM2 / Cep server
      --openai-url <url>      OpenAI-compatible speech endpoint (e.g. http://127.0.0.1:8880/v1)
      --openai-model <id>     Model name for OpenAI-compatible backend (default: tts-1)
      --piper-dir <dir>       Directory holding Piper .onnx models
      --instruct <prompt>     Vocal acting/style prompt (Qwen3-TTS)
      --emotion <name>        Emotion preset (Ahenk: warm|happy|calm|neutral)
      --exaggeration <0-1>    Expressiveness level (Chatterbox, default 0.55)
      --ref-audio <path>      3-10s reference clip for zero-shot voice cloning
      --profile <name>        Mastering EQ profile: warm | broadcast | natural | raw
      --voices <k=v,...>      Speaker-to-voice map for dialogue (e.g. Host=af_heart,Guest=am_michael)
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
    } else if (arg === "--json" || arg === "--no-master" || arg === "--no-normalize" || arg === "--stdin") {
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
  return new VoxLoom({ backends });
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
    if (command === "voices") {
      const lang = typeof flags["lang"] === "string" ? flags["lang"] : undefined;
      const backend = typeof flags["backend"] === "string" ? (flags["backend"] as BackendId) : undefined;
      const voices = listVoices({ lang, backend });
      if (flags["json"]) {
        out(`${JSON.stringify(voices, null, 2)}\n`);
        return 0;
      }
      out(`ID               LANG   BACKEND  RATE    WEBGPU  DESCRIPTION\n`);
      out(`${"-".repeat(86)}\n`);
      for (const v of voices) {
        const line = [
          v.id.padEnd(16),
          v.locale.padEnd(6),
          v.backend.padEnd(8),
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
        err("Usage: voxloom normalize <text> [--lang tr|en|auto] [--json]\n");
        return 1;
      }
      const lang = typeof flags["lang"] === "string" ? flags["lang"] : "auto";
      const result = normalizeSpeechText(text, { lang });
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
        out(`  [${ch.index}] (${ch.kind}, +${ch.pauseAfterMs}ms) ${ch.text || "[silence]"}\n`);
      }
      return 0;
    }

    if (command === "speak") {
      const text = positional.slice(1).join(" ").trim();
      if (!text) {
        err("Usage: voxloom speak <text> [--out out.wav] [--voice af_heart]\n");
        return 1;
      }
      const engine = buildEngineFromFlags(flags);
      const outPath = resolve(typeof flags["out"] === "string" ? flags["out"] : "out.wav");
      const profile = typeof flags["profile"] === "string" ? (flags["profile"] as MasteringProfile) : undefined;
      const res = await engine.speak({
        text,
        voice: typeof flags["voice"] === "string" ? flags["voice"] : undefined,
        lang: typeof flags["lang"] === "string" ? flags["lang"] : "auto",
        speed: typeof flags["speed"] === "string" ? Number(flags["speed"]) : undefined,
        backend: typeof flags["backend"] === "string" ? (flags["backend"] as BackendId) : undefined,
        instruct: typeof flags["instruct"] === "string" ? flags["instruct"] : undefined,
        emotion: typeof flags["emotion"] === "string" ? flags["emotion"] : undefined,
        exaggeration: typeof flags["exaggeration"] === "string" ? Number(flags["exaggeration"]) : undefined,
        referenceAudio: typeof flags["ref-audio"] === "string" ? flags["ref-audio"] : undefined,
        master: flags["no-master"] ? false : profile ? { enabled: true, profile } : true,
        normalize: !flags["no-normalize"],
      });
      await writeFile(outPath, res.audio);
      out(
        `Wrote ${outPath} (${res.metrics.durationSec}s, ${res.sampleRate} Hz, ${res.metrics.outputLufs} LUFS, peak ${res.metrics.peakDb} dB, voice=${res.voice}, backend=${res.backend}, ${res.elapsedMs}ms)\n`,
      );
      return 0;
    }

    if (command === "dialogue") {
      const fileArg = positional[1];
      if (!fileArg) {
        err("Usage: voxloom dialogue <script.txt> [--out podcast.wav] [--voices Host=af_heart,Guest=am_michael]\n");
        return 1;
      }
      const script = await readFile(resolve(fileArg), "utf8");
      const engine = buildEngineFromFlags(flags);
      const outPath = resolve(typeof flags["out"] === "string" ? flags["out"] : "dialogue.wav");
      const res = await engine.dialogue(script, {
        lang: typeof flags["lang"] === "string" ? flags["lang"] : "auto",
        voices: parseVoiceMapFlag(flags["voices"]),
        speed: typeof flags["speed"] === "string" ? Number(flags["speed"]) : undefined,
        backend: typeof flags["backend"] === "string" ? (flags["backend"] as BackendId) : undefined,
        master: !flags["no-master"],
        normalize: !flags["no-normalize"],
      });
      await writeFile(outPath, res.audio);
      out(
        `Wrote ${outPath} (${res.metrics.durationSec}s, ${res.metrics.outputLufs} LUFS, voices=${res.voice}, ${res.elapsedMs}ms)\n`,
      );
      return 0;
    }

    if (command === "serve") {
      const engine = buildEngineFromFlags(flags);
      const host = typeof flags["host"] === "string" ? flags["host"] : "127.0.0.1";
      const port = typeof flags["port"] === "string" ? Number(flags["port"]) : 8880;
      const running = await startVoxLoomServer({ engine, host, port });
      out(`VoxLoom OpenAI-compatible speech server listening at ${running.url}\n`);
      out(`  Studio UI:  ${running.url}/\n`);
      out(`  Speech API: POST ${running.url}/v1/audio/speech\n`);
      out(`  Voices API: GET  ${running.url}/v1/voices\n`);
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
