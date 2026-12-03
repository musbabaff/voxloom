import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createInterface } from "node:readline";
import { chunkSpeechText } from "./chunker.js";
import { VoxLoom } from "./engine.js";
import { normalizeSpeechText } from "./normalizer.js";
import type { BackendId } from "./types.js";
import { listVoices } from "./voices.js";

export interface JsonRpcRequest {
  readonly jsonrpc?: string;
  readonly id?: string | number | null;
  readonly method: string;
  readonly params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  readonly jsonrpc: "2.0";
  readonly id: string | number | null;
  readonly result?: unknown;
  readonly error?: { readonly code: number; readonly message: string };
}

const MCP_TOOLS = [
  {
    name: "normalize_speech",
    description:
      "Convert raw text, Markdown, numbers, currencies (₺, $, €, £), times, dates, and abbreviations into natural spoken prose with millisecond prosody chunks. Supports Turkish, English, and 35+ languages offline.",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Raw text or Markdown to normalize for speech." },
        lang: { type: "string", description: "ISO 639-1 language code (e.g. 'tr', 'en') or 'auto'." },
      },
      required: ["text"],
    },
  },
  {
    name: "list_voices",
    description:
      "List open-weight studio neural voices available in VoxLoom (Kokoro-82M Apache-2.0 and Piper VITS ONNX), filterable by language, backend, or gender.",
    inputSchema: {
      type: "object",
      properties: {
        lang: { type: "string", description: "Optional language filter such as 'tr', 'en', 'es', 'ja', 'de'." },
        backend: { type: "string", enum: ["kokoro", "piper", "openai"] },
        gender: { type: "string", enum: ["female", "male", "neutral"] },
      },
    },
  },
  {
    name: "speak_text",
    description:
      "Synthesize human-like, -16 LUFS mastered speech WAV audio from text using VoxLoom's local/open-weight TTS pipeline.",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Text to speak." },
        voice: { type: "string", description: "Voice ID, OpenAI alias, or blend expression (e.g. 'af_heart:0.65+af_bella:0.35')." },
        lang: { type: "string", description: "Language code or 'auto'." },
        speed: { type: "number", description: "Speaking rate from 0.5 to 2.0 (default 1.0)." },
        outputPath: { type: "string", description: "Optional file path to write the mastered WAV file." },
      },
      required: ["text"],
    },
  },
  {
    name: "synthesize_dialogue",
    description:
      "Synthesize a multi-speaker dialogue script ('[Host]: ...\\n[Guest]: ...') into a cohesively mastered WAV conversation.",
    inputSchema: {
      type: "object",
      properties: {
        script: { type: "string", description: "Multi-speaker script using '[Speaker]: line' syntax." },
        lang: { type: "string", description: "Language code or 'auto'." },
        voices: {
          type: "object",
          additionalProperties: { type: "string" },
          description: "Optional map of speaker name to voice ID.",
        },
        outputPath: { type: "string", description: "Optional file path to write the mastered WAV file." },
      },
      required: ["script"],
    },
  },
] as const;

/**
 * Creates a pure JSON-RPC 2.0 request handler implementing the Model Context Protocol
 * (stdio transport) so coding and voice agents can call VoxLoom tools directly.
 */
export function createMcpHandler(engine: VoxLoom = new VoxLoom()) {
  return async function handleMcpRequest(req: JsonRpcRequest): Promise<JsonRpcResponse | null> {
    const id = req.id ?? null;

    // Notifications do not expect a response
    if (req.method.startsWith("notifications/")) {
      return null;
    }

    if (req.method === "initialize") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "voxloom", version: "0.5.0" },
        },
      };
    }

    if (req.method === "ping") {
      return { jsonrpc: "2.0", id, result: {} };
    }

    if (req.method === "tools/list") {
      return {
        jsonrpc: "2.0",
        id,
        result: { tools: MCP_TOOLS },
      };
    }

    if (req.method === "tools/call") {
      const name = typeof req.params?.["name"] === "string" ? req.params["name"] : "";
      const args =
        req.params?.["arguments"] && typeof req.params["arguments"] === "object"
          ? (req.params["arguments"] as Record<string, unknown>)
          : {};

      try {
        const payload = await executeTool(engine, name, args);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
          },
        };
      } catch (err) {
        return {
          jsonrpc: "2.0",
          id,
          result: {
            isError: true,
            content: [{ type: "text", text: err instanceof Error ? err.message : String(err) }],
          },
        };
      }
    }

    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${req.method}` },
    };
  };
}

async function executeTool(
  engine: VoxLoom,
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  if (name === "normalize_speech") {
    const text = typeof args["text"] === "string" ? args["text"] : "";
    if (!text.trim()) throw new Error("Argument 'text' must be a non-empty string.");
    const lang = typeof args["lang"] === "string" ? args["lang"] : "auto";
    const norm = normalizeSpeechText(text, { lang });
    const chunks = chunkSpeechText(norm.normalized);
    return { ...norm, chunks };
  }

  if (name === "list_voices") {
    const lang = typeof args["lang"] === "string" ? args["lang"] : undefined;
    const backend = typeof args["backend"] === "string" ? (args["backend"] as BackendId) : undefined;
    const gender = typeof args["gender"] === "string" ? (args["gender"] as "female" | "male" | "neutral") : undefined;
    const voices = listVoices({ lang, backend, gender });
    return { count: voices.length, voices };
  }

  if (name === "speak_text") {
    const text = typeof args["text"] === "string" ? args["text"] : "";
    if (!text.trim()) throw new Error("Argument 'text' must be a non-empty string.");
    const voice = typeof args["voice"] === "string" ? args["voice"] : undefined;
    const lang = typeof args["lang"] === "string" ? args["lang"] : "auto";
    const speed = typeof args["speed"] === "number" ? args["speed"] : undefined;
    const outputPath = typeof args["outputPath"] === "string" ? args["outputPath"] : undefined;

    const result = await engine.speak({ text, voice, lang, speed });
    let savedTo: string | undefined;
    if (outputPath) {
      const target = resolve(outputPath);
      await writeFile(target, result.audio);
      savedTo = target;
    }

    return {
      voice: result.voice,
      lang: result.lang,
      backend: result.backend,
      sampleRate: result.sampleRate,
      bytes: result.audio.byteLength,
      normalizedText: result.normalizedText,
      metrics: result.metrics,
      timestamps: result.timestamps,
      srt: result.srt,
      elapsedMs: result.elapsedMs,
      savedTo,
      audioBase64: savedTo ? undefined : Buffer.from(result.audio).toString("base64"),
    };
  }

  if (name === "synthesize_dialogue") {
    const script = typeof args["script"] === "string" ? args["script"] : "";
    if (!script.trim()) throw new Error("Argument 'script' must be a non-empty string.");
    const lang = typeof args["lang"] === "string" ? args["lang"] : "auto";
    const voices =
      args["voices"] && typeof args["voices"] === "object"
        ? (args["voices"] as Record<string, string>)
        : undefined;
    const outputPath = typeof args["outputPath"] === "string" ? args["outputPath"] : undefined;

    const result = await engine.dialogue(script, { lang, voices });
    let savedTo: string | undefined;
    if (outputPath) {
      const target = resolve(outputPath);
      await writeFile(target, result.audio);
      savedTo = target;
    }

    return {
      voices: result.voice,
      lang: result.lang,
      backend: result.backend,
      sampleRate: result.sampleRate,
      bytes: result.audio.byteLength,
      metrics: result.metrics,
      elapsedMs: result.elapsedMs,
      savedTo,
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

/** Runs the VoxLoom MCP server over newline-delimited stdin/stdout JSON-RPC. */
export function runMcpStdioServer(engine: VoxLoom = new VoxLoom()): void {
  const handle = createMcpHandler(engine);
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });

  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    void (async () => {
      try {
        const req = JSON.parse(trimmed) as JsonRpcRequest;
        const response = await handle(req);
        if (response) {
          process.stdout.write(`${JSON.stringify(response)}\n`);
        }
      } catch (err) {
        const errorResp: JsonRpcResponse = {
          jsonrpc: "2.0",
          id: null,
          error: {
            code: -32700,
            message: err instanceof Error ? err.message : "Invalid JSON-RPC payload",
          },
        };
        process.stdout.write(`${JSON.stringify(errorResp)}\n`);
      }
    })();
  });
}
