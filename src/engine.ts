import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { AudioCache, type AudioCacheStats } from "./cache.js";
import { chunkSpeechText } from "./chunker.js";
import { parseDialogueScript, type ParseDialogueOptions } from "./dialogue.js";
import {
  applyExpressiveStyle,
  masterAudio,
  mixStereoDialogue,
  mixWithBackgroundDucking,
  resamplePcm,
  stitchSegments,
  type StitchSegment,
} from "./dsp.js";
import { detectLanguage } from "./lang.js";
import { normalizeSpeechText } from "./normalizer.js";
import { directProsody, suggestChunkMicroTempo } from "./prosody.js";
import { getDefaultModelsDir } from "./pull.js";
import { buildSubtitleCues, formatSrt, formatVtt, type TimedSpeechSegment } from "./subtitles.js";
import type {
  AudioBufferData,
  BackendId,
  ExpressiveStyle,
  MasteringOptions,
  NormalizeOptions,
  StreamAudioChunk,
  SynthesisRequest,
  SynthesisResult,
  TtsBackend,
  VoiceBlendComponent,
} from "./types.js";
import { getVoice, resolveVoice } from "./voices.js";
import { decodePcm16, decodeWav, encodeAlaw, encodeMulaw, encodePcm16, encodeStereoWav, encodeWav, transcodeWavWithFfmpeg } from "./wav.js";

/**
 * Linearly interpolates multiple 256-float latent speaker style tensors
 * (used for true artifact-free Kokoro voice design without waveform phasing).
 */
export function blendStyleVectors(
  components: ReadonlyArray<{ readonly weight: number; readonly vector: Float32Array }>,
): Float32Array {
  if (components.length === 0) return new Float32Array(256);
  const dim = components[0]!.vector.length;
  const totalWeight = components.reduce((sum, c) => sum + Math.max(0, c.weight), 0) || 1;
  const blended = new Float32Array(dim);
  for (const c of components) {
    const w = Math.max(0, c.weight) / totalWeight;
    for (let i = 0; i < dim; i++) {
      blended[i] = (blended[i] ?? 0) + (c.vector[i] ?? 0) * w;
    }
  }
  return blended;
}

export interface KokoroBackendOptions {
  readonly modelId?: string;
  readonly dtype?: "fp32" | "fp16" | "q8" | "q4" | "q4f16";
}

interface KokoroRawAudio {
  readonly audio: Float32Array;
  readonly sampling_rate: number;
}

interface KokoroInstance {
  generate(text: string, options: { voice: string; speed?: number }): Promise<KokoroRawAudio>;
}

/**
 * Local open-weight Kokoro-82M ONNX backend via optional peer dependency `kokoro-js`.
 * Zero cloud fees; supports 54 Apache-2.0 voices across 8 languages.
 */
export class KokoroBackend implements TtsBackend {
  public readonly id: BackendId = "kokoro";
  public readonly label = "Kokoro-82M ONNX (Local)";
  private readonly modelId: string;
  private readonly dtype: NonNullable<KokoroBackendOptions["dtype"]>;
  private instancePromise: Promise<KokoroInstance> | null = null;

  public constructor(options: KokoroBackendOptions = {}) {
    this.modelId = options.modelId ?? "onnx-community/Kokoro-82M-v1.0-ONNX";
    this.dtype = options.dtype ?? "q8";
  }

  public supportsVoice(voiceId: string): boolean {
    const first = voiceId.split("+")[0]?.split(":")[0] ?? voiceId;
    const spec = getVoice(first);
    return spec ? spec.backend === "kokoro" : /^[abefhijpz][fm]_/.test(first);
  }

  private async load(): Promise<KokoroInstance> {
    if (!this.instancePromise) {
      this.instancePromise = (async () => {
        try {
          const modName = "kokoro-js";
          const mod = (await import(modName)) as {
            KokoroTTS?: {
              from_pretrained(modelId: string, opts: { dtype: string }): Promise<KokoroInstance>;
            };
          };
          if (!mod.KokoroTTS) {
            throw new Error("Package 'kokoro-js' did not export KokoroTTS.");
          }
          return await mod.KokoroTTS.from_pretrained(this.modelId, { dtype: this.dtype });
        } catch (err) {
          this.instancePromise = null;
          const reason = err instanceof Error ? err.message : String(err);
          throw new Error(
            `Kokoro backend requires the optional 'kokoro-js' package. Install it with: npm install kokoro-js (details: ${reason})`,
          );
        }
      })();
    }
    return this.instancePromise;
  }

  public async synthesizeChunk(params: {
    text: string;
    voice: string;
    lang: string;
    speed: number;
    blend?: readonly VoiceBlendComponent[];
  }): Promise<AudioBufferData> {
    const tts = await this.load();

    // Note: kokoro-js public generate() takes a single voice ID rather than a 256-float style tensor.
    // Summing two independently synthesized waveforms creates double-voice phasing/chorus, so pick the
    // primary (highest-weight) voice cleanly here; servers that support latent style blending receive the full formula.
    const primaryVoice =
      params.blend && params.blend.length > 0
        ? [...params.blend].sort((a, b) => b.weight - a.weight)[0]?.voiceId ?? params.voice
        : params.voice;

    const res = await tts.generate(params.text, { voice: primaryVoice, speed: params.speed });
    return { samples: new Float32Array(res.audio), sampleRate: res.sampling_rate };
  }
}

export interface PiperBackendOptions {
  /** Path to the `piper` CLI binary. Default: process.env.PIPER_BIN ?? 'piper'. */
  readonly binaryPath?: string;
  /** Directory containing `<modelId>.onnx` voice files. Default: process.env.VOXLOOM_PIPER_DIR ?? './models'. */
  readonly modelsDir?: string;
  /** Optional explicit map of voiceId -> absolute .onnx file path. */
  readonly modelPaths?: Readonly<Record<string, string>>;
}

/**
 * Local Piper VITS ONNX backend covering 35+ languages including native Turkish
 * (`tr_TR-fahrettin-medium`, `tr_TR-dfki-medium`, `tr_TR-fettah-medium`).
 * Invokes `piper` directly via `spawn` (no shell interpolation).
 */
export class PiperBackend implements TtsBackend {
  public readonly id: BackendId = "piper";
  public readonly label = "Piper VITS ONNX (35+ Languages)";
  private readonly binaryPath: string;
  private readonly modelsDir: string;
  private readonly modelPaths: Readonly<Record<string, string>>;

  public constructor(options: PiperBackendOptions = {}) {
    this.binaryPath = options.binaryPath ?? process.env["PIPER_BIN"] ?? "piper";
    this.modelsDir = options.modelsDir ?? process.env["VOXLOOM_PIPER_DIR"] ?? "./models";
    this.modelPaths = options.modelPaths ?? {};
  }

  public supportsVoice(voiceId: string): boolean {
    const spec = getVoice(voiceId);
    if (spec) return spec.backend === "piper";
    return Boolean(this.modelPaths[voiceId]) || voiceId.endsWith(".onnx");
  }

  private resolveModelPath(voiceId: string): { readonly path: string; readonly sampleRate: number } {
    const spec = getVoice(voiceId);
    const sampleRate = spec?.sampleRate ?? 22050;
    const explicit = this.modelPaths[voiceId];
    if (explicit) return { path: explicit, sampleRate };
    if (voiceId.endsWith(".onnx")) return { path: voiceId, sampleRate };

    const modelName = spec?.modelId ?? voiceId;
    const candidates = [
      join(this.modelsDir, `${modelName}.onnx`),
      join(getDefaultModelsDir(), `${modelName}.onnx`),
      join("./models", `${modelName}.onnx`),
    ];
    for (const candidate of candidates) {
      if (existsSync(candidate)) {
        return { path: candidate, sampleRate };
      }
    }
    throw new Error(
      `Piper voice model not found for '${voiceId}' (${modelName}.onnx). Run 'npx voxloom pull ${voiceId}' to download it automatically into '${getDefaultModelsDir()}'.`,
    );
  }

  public async synthesizeChunk(params: {
    text: string;
    voice: string;
    lang: string;
    speed: number;
  }): Promise<AudioBufferData> {
    const { path: modelPath, sampleRate } = this.resolveModelPath(params.voice);
    // Piper uses length_scale (inverse of speed)
    const lengthScale = (1 / Math.max(0.4, Math.min(2.5, params.speed))).toFixed(3);
    const args = ["--model", modelPath, "--length_scale", lengthScale, "--output-raw"];

    const rawBytes = await new Promise<Uint8Array>((resolve, reject) => {
      const child = spawn(this.binaryPath, args, { stdio: ["pipe", "pipe", "pipe"] });
      const stdoutChunks: Buffer[] = [];
      const stderrChunks: Buffer[] = [];

      child.stdout.on("data", (chunk: Buffer) => stdoutChunks.push(chunk));
      child.stderr.on("data", (chunk: Buffer) => stderrChunks.push(chunk));
      child.on("error", (err) => {
        reject(
          new Error(
            `Failed to start Piper binary '${this.binaryPath}': ${err.message}. Install Piper (https://github.com/rhasspy/piper) or set PIPER_BIN.`,
          ),
        );
      });
      child.on("close", (code) => {
        if (code !== 0) {
          const msg = Buffer.concat(stderrChunks).toString("utf8").trim();
          reject(new Error(`Piper exited with code ${String(code)}: ${msg || "unknown error"}`));
          return;
        }
        resolve(new Uint8Array(Buffer.concat(stdoutChunks)));
      });

      child.stdin.write(`${params.text}\n`);
      child.stdin.end();
    });

    return { samples: decodePcm16(rawBytes), sampleRate };
  }
}

export interface OpenAICompatibleBackendOptions {
  /** Base URL such as `http://127.0.0.1:8880/v1` (Kokoro-FastAPI, VoxCPM, Qwen3-TTS, Chatterbox, or OpenAI). */
  readonly baseUrl: string;
  readonly apiKey?: string;
  readonly model?: string;
}

/**
 * Connects VoxLoom to any OpenAI-compatible `/v1/audio/speech` server (local GPU
 * servers like VoxCPM, Qwen3-TTS, Chatterbox, Kokoro-FastAPI, or hosted endpoints).
 */
export class OpenAICompatibleBackend implements TtsBackend {
  public readonly id: BackendId = "openai";
  public readonly label: string;
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly model: string;

  public constructor(options: OpenAICompatibleBackendOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.apiKey = options.apiKey;
    this.model = options.model ?? "tts-1";
    this.label = `OpenAI-Compatible (${this.baseUrl})`;
  }

  public supportsVoice(): boolean {
    return true;
  }

  public async synthesizeChunk(params: {
    text: string;
    voice: string;
    lang: string;
    speed: number;
  }): Promise<AudioBufferData> {
    const endpoint = this.baseUrl.endsWith("/audio/speech")
      ? this.baseUrl
      : `${this.baseUrl}/audio/speech`;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (this.apiKey) {
      headers["Authorization"] = `Bearer ${this.apiKey}`;
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: this.model,
        input: params.text,
        voice: params.voice,
        speed: params.speed,
        response_format: "wav",
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`OpenAI-compatible backend error (${res.status}): ${body.slice(0, 240)}`);
    }

    const bytes = new Uint8Array(await res.arrayBuffer());
    return decodeWav(bytes);
  }
}

export interface ChatterboxBackendOptions {
  /** Base URL of a local Chatterbox Multilingual server (e.g. `http://127.0.0.1:8004`). */
  readonly baseUrl: string;
  readonly apiKey?: string;
  readonly defaultExaggeration?: number;
  readonly defaultCfgWeight?: number;
}

/**
 * Connects VoxLoom to Resemble AI's MIT-licensed Chatterbox Multilingual server
 * (23 languages including native Turkish, emotion exaggeration, and 5s zero-shot voice cloning).
 */
export class ChatterboxBackend implements TtsBackend {
  public readonly id: BackendId = "chatterbox";
  public readonly label: string;
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly defaultExaggeration: number;
  private readonly defaultCfgWeight: number;

  public constructor(options: ChatterboxBackendOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.apiKey = options.apiKey;
    this.defaultExaggeration = options.defaultExaggeration ?? 0.55;
    this.defaultCfgWeight = options.defaultCfgWeight ?? 0.45;
    this.label = `Chatterbox Multilingual (${this.baseUrl})`;
  }

  public supportsVoice(voiceId: string): boolean {
    return voiceId.startsWith("chatterbox_") || getVoice(voiceId)?.backend === "chatterbox";
  }

  public async synthesizeChunk(params: {
    text: string;
    voice: string;
    lang: string;
    speed: number;
    exaggeration?: number;
    cfgWeight?: number;
    referenceAudio?: string;
  }): Promise<AudioBufferData> {
    const endpoint = this.baseUrl.endsWith("/tts") ? this.baseUrl : `${this.baseUrl}/tts`;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (this.apiKey) headers["Authorization"] = `Bearer ${this.apiKey}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        text: params.text,
        language_id: params.lang.toLowerCase().split("-")[0] ?? "en",
        exaggeration: params.exaggeration ?? this.defaultExaggeration,
        cfg_weight: params.cfgWeight ?? this.defaultCfgWeight,
        speed_factor: params.speed,
        reference_audio_filename: params.referenceAudio,
        output_format: "wav",
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Chatterbox backend error (${res.status}): ${body.slice(0, 240)}`);
    }
    return decodeWav(new Uint8Array(await res.arrayBuffer()));
  }
}

export interface Qwen3TtsBackendOptions {
  /** Base URL of a local Qwen3-TTS server (e.g. `http://127.0.0.1:8005`). */
  readonly baseUrl: string;
  readonly apiKey?: string;
  readonly model?: string;
}

/**
 * Connects VoxLoom to an Apache-2.0 Alibaba Qwen3-TTS server supporting native
 * Turkish + 10 languages, natural-language vocal acting prompts (`instruct`),
 * and 3-second zero-shot voice cloning.
 */
export class Qwen3TtsBackend implements TtsBackend {
  public readonly id: BackendId = "qwen3";
  public readonly label: string;
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly model: string;

  public constructor(options: Qwen3TtsBackendOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.apiKey = options.apiKey;
    this.model = options.model ?? "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice";
    this.label = `Qwen3-TTS (${this.baseUrl})`;
  }

  public supportsVoice(voiceId: string): boolean {
    return voiceId.startsWith("qwen3_") || getVoice(voiceId)?.backend === "qwen3";
  }

  public async synthesizeChunk(params: {
    text: string;
    voice: string;
    lang: string;
    speed: number;
    instruct?: string;
    referenceAudio?: string;
  }): Promise<AudioBufferData> {
    const endpoint = this.baseUrl.endsWith("/audio/speech")
      ? this.baseUrl
      : `${this.baseUrl}/v1/audio/speech`;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (this.apiKey) headers["Authorization"] = `Bearer ${this.apiKey}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: this.model,
        input: params.text,
        voice: params.voice,
        language: params.lang,
        speed: params.speed,
        instruct: params.instruct,
        reference_audio: params.referenceAudio,
        response_format: "wav",
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Qwen3-TTS backend error (${res.status}): ${body.slice(0, 240)}`);
    }
    return decodeWav(new Uint8Array(await res.arrayBuffer()));
  }
}

export interface TrendyolTtsBackendOptions {
  /** Base URL of a Trendyol-TTS (VoxCPM2 48 kHz Turkish) server or HF Space (e.g. `http://127.0.0.1:8007`). */
  readonly baseUrl: string;
  readonly apiKey?: string;
  /** Guidance strength (recommended 2.0 by Trendyol/Trendyol-TTS). */
  readonly cfgValue?: number;
  /** Diffusion inference timesteps (recommended 16; higher = richer quality). */
  readonly inferenceTimesteps?: number;
}

/**
 * Connects VoxLoom to `Trendyol/Trendyol-TTS` (openbmb/VoxCPM2 Turkish LoRA, native 48 kHz)
 * running locally via `scripts/launch-human-tts.py --engine trendyol` or on Hugging Face Spaces.
 */
export class TrendyolTtsBackend implements TtsBackend {
  public readonly id: BackendId = "trendyol";
  public readonly label: string;
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly cfgValue: number;
  private readonly inferenceTimesteps: number;

  public constructor(options: TrendyolTtsBackendOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.apiKey = options.apiKey;
    this.cfgValue = options.cfgValue ?? 2.0;
    this.inferenceTimesteps = options.inferenceTimesteps ?? 16;
    this.label = `Trendyol-TTS 48kHz VoxCPM2 (${this.baseUrl})`;
  }

  public supportsVoice(voiceId: string): boolean {
    return voiceId.startsWith("trendyol") || getVoice(voiceId)?.backend === "trendyol";
  }

  public async synthesizeChunk(params: {
    text: string;
    voice: string;
    lang: string;
    speed: number;
    referenceAudio?: string;
  }): Promise<AudioBufferData> {
    const endpoint = this.baseUrl.endsWith("/audio/speech") || this.baseUrl.endsWith("/tts")
      ? this.baseUrl
      : `${this.baseUrl}/v1/audio/speech`;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (this.apiKey) headers["Authorization"] = `Bearer ${this.apiKey}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        input: params.text,
        text: params.text,
        voice: params.voice,
        lang: params.lang || "tr",
        cfg_value: this.cfgValue,
        inference_timesteps: this.inferenceTimesteps,
        reference_audio: params.referenceAudio,
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Trendyol-TTS backend error (${res.status}): ${body.slice(0, 240)}`);
    }
    return decodeWav(new Uint8Array(await res.arrayBuffer()));
  }
}

export interface AhenkBackendOptions {
  /** Base URL of a local Ahenk Turkish VoxCPM2 / Ahenk Cep server (e.g. `http://127.0.0.1:8006`). */
  readonly baseUrl: string;
  readonly defaultEmotion?: string;
}

/**
 * Connects VoxLoom to a local Ahenk Turkish TTS server (VoxCPM2 2B LoRA with 6
 * emotions or lightweight Ahenk Cep CPU model).
 */
export class AhenkBackend implements TtsBackend {
  public readonly id: BackendId = "ahenk";
  public readonly label: string;
  private readonly baseUrl: string;
  private readonly defaultEmotion: string;

  public constructor(options: AhenkBackendOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.defaultEmotion = options.defaultEmotion ?? "neutral";
    this.label = `Ahenk Turkish TTS (${this.baseUrl})`;
  }

  public supportsVoice(voiceId: string, lang: string): boolean {
    return voiceId.startsWith("ahenk_") || getVoice(voiceId)?.backend === "ahenk" || lang === "tr";
  }

  public async synthesizeChunk(params: {
    text: string;
    voice: string;
    lang: string;
    speed: number;
    emotion?: string;
  }): Promise<AudioBufferData> {
    const endpoint = this.baseUrl.endsWith("/speak") ? this.baseUrl : `${this.baseUrl}/speak`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: params.text,
        style: params.emotion ?? this.defaultEmotion,
        speed: params.speed,
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Ahenk Turkish backend error (${res.status}): ${body.slice(0, 240)}`);
    }
    return decodeWav(new Uint8Array(await res.arrayBuffer()));
  }
}

/**
 * Orpheus-TTS 3B backend (Apache-2.0) supporting natural human paralinguistic cues
 * (`<laugh>`, `<sigh>`, `<gasp>`, `<chuckle>`, `<yawn>`).
 */
export class OrpheusBackend implements TtsBackend {
  public readonly id: BackendId = "orpheus";
  public readonly label = "Orpheus-TTS 3B (Paralinguistic Human Speech)";
  private readonly baseUrl: string;
  private readonly apiKey?: string;

  public constructor(options: { readonly baseUrl: string; readonly apiKey?: string }) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.apiKey = options.apiKey;
  }

  public supportsVoice(voiceId: string): boolean {
    return voiceId.startsWith("orpheus_") || getVoice(voiceId)?.backend === "orpheus";
  }

  public async synthesizeChunk(params: {
    text: string;
    voice: string;
    lang: string;
    speed: number;
  }): Promise<AudioBufferData> {
    const voice = params.voice.replace(/^orpheus_/, "") || "tara";
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (this.apiKey) headers["Authorization"] = `Bearer ${this.apiKey}`;
    const res = await fetch(`${this.baseUrl}/v1/audio/speech`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: "orpheus",
        input: params.text,
        voice,
        speed: params.speed,
        response_format: "wav",
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Orpheus-TTS backend error (${res.status}): ${body.slice(0, 240)}`);
    }
    return decodeWav(new Uint8Array(await res.arrayBuffer()));
  }
}

/**
 * Sesame CSM-1B conversational speech backend (Apache-2.0) that forwards recent
 * dialogue turn history so prosody responds naturally to the previous speaker.
 */
export class CsmBackend implements TtsBackend {
  public readonly id: BackendId = "csm";
  public readonly label = "Sesame CSM-1B (Context-Aware Dialogue)";
  private readonly baseUrl: string;
  private readonly history: Array<{ readonly speaker: number; readonly text: string }> = [];

  public constructor(options: { readonly baseUrl: string }) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
  }

  public supportsVoice(voiceId: string): boolean {
    return voiceId.startsWith("csm_") || getVoice(voiceId)?.backend === "csm";
  }

  public async synthesizeChunk(params: {
    text: string;
    voice: string;
    lang: string;
    speed: number;
  }): Promise<AudioBufferData> {
    const speaker = params.voice.endsWith("_1") ? 1 : 0;
    const res = await fetch(`${this.baseUrl}/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: params.text,
        speaker,
        context: this.history.slice(-4),
        max_audio_length_ms: 15000,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Sesame CSM-1B backend error (${res.status}): ${body.slice(0, 240)}`);
    }
    this.history.push({ speaker, text: params.text });
    return decodeWav(new Uint8Array(await res.arrayBuffer()));
  }
}

/**
 * F5-TTS / Fish Speech S1 zero-shot cloning HTTP backend (MIT / Apache-2.0).
 */
export class F5TtsBackend implements TtsBackend {
  public readonly id: BackendId = "f5";
  public readonly label = "F5-TTS / Fish Speech S1 (Zero-Shot Cloning)";
  private readonly baseUrl: string;
  private readonly defaultRefAudio?: string;

  public constructor(options: { readonly baseUrl: string; readonly defaultRefAudio?: string }) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.defaultRefAudio = options.defaultRefAudio;
  }

  public supportsVoice(voiceId: string): boolean {
    return voiceId.startsWith("f5_") || voiceId.startsWith("fish_") || getVoice(voiceId)?.backend === "f5";
  }

  public async synthesizeChunk(params: {
    text: string;
    voice: string;
    lang: string;
    speed: number;
    referenceAudio?: string;
  }): Promise<AudioBufferData> {
    const res = await fetch(`${this.baseUrl}/tts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gen_text: params.text,
        voice: params.voice,
        language: params.lang,
        speed: params.speed,
        ref_audio: params.referenceAudio ?? this.defaultRefAudio ?? null,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`F5-TTS / Fish backend error (${res.status}): ${body.slice(0, 240)}`);
    }
    return decodeWav(new Uint8Array(await res.arrayBuffer()));
  }
}

export type CustomSynthFn = (params: {
  text: string;
  voice: string;
  lang: string;
  speed: number;
  blend?: readonly VoiceBlendComponent[];
}) => Promise<AudioBufferData> | AudioBufferData;

/** Wrap any custom synthesis callback as a first-class VoxLoom backend. */
export class CustomBackend implements TtsBackend {
  public readonly id: BackendId = "custom";
  public readonly label: string;
  private readonly fn: CustomSynthFn;

  public constructor(fn: CustomSynthFn, label = "Custom Neural Backend") {
    this.fn = fn;
    this.label = label;
  }

  public supportsVoice(): boolean {
    return true;
  }

  public async synthesizeChunk(params: {
    text: string;
    voice: string;
    lang: string;
    speed: number;
    blend?: readonly VoiceBlendComponent[];
  }): Promise<AudioBufferData> {
    return await this.fn(params);
  }
}

export interface VoxLoomOptions {
  readonly backends?: readonly TtsBackend[];
  readonly defaultVoice?: string;
  readonly defaultSpeed?: number;
  readonly mastering?: MasteringOptions;
  readonly normalize?: NormalizeOptions;
  /** Optional content-addressed SHA-256 cache (pass true for in-memory LRU, or an AudioCache instance). */
  readonly cache?: boolean | AudioCache;
  /** Optional disk directory for persistent SHA-256 audio caching across restarts. */
  readonly cacheDir?: string;
}

export interface DialogueSynthesisOptions
  extends ParseDialogueOptions,
    Omit<SynthesisRequest, "text" | "voice"> {
  /** Render stereo WAV with subtle equal-power speaker panning (e.g. Host left, Guest right). */
  readonly stereo?: boolean;
  /** Optional explicit speaker pan positions (-1.0 left .. +1.0 right). */
  readonly speakerPans?: Readonly<Record<string, number>>;
  /** Optional mono background music bed PCM mixed underneath speech with automatic sidechain ducking. */
  readonly backgroundBedPcm?: Float32Array;
  /** Background music bed sample rate (defaults to output sample rate). */
  readonly backgroundBedSampleRate?: number;
  /** Background music bed nominal level in dBFS before ducking (default -15 dB). */
  readonly bedLevelDb?: number;
}

/**
 * Main VoxLoom speech engine. Orchestrates automatic language detection,
 * spoken-text normalization, pronunciation lexicon, prosody-aware chunking,
 * content-addressed caching, multi-backend synthesis, sample-accurate subtitle
 * generation, room-tone stitching, and -16 LUFS studio vocal mastering.
 */
export class VoxLoom {
  private readonly backends: TtsBackend[];
  private readonly defaultVoice?: string;
  private readonly defaultSpeed: number;
  private readonly defaultMastering: MasteringOptions;
  private readonly defaultNormalize: NormalizeOptions;
  private readonly audioCache?: AudioCache;

  public constructor(options: VoxLoomOptions = {}) {
    this.backends = options.backends
      ? [...options.backends]
      : [new KokoroBackend(), new PiperBackend()];
    this.defaultVoice = options.defaultVoice;
    this.defaultSpeed = options.defaultSpeed ?? 1.0;
    this.defaultMastering = options.mastering ?? {};
    this.defaultNormalize = options.normalize ?? {};
    if (options.cache instanceof AudioCache) {
      this.audioCache = options.cache;
    } else if (options.cache === true || options.cacheDir) {
      this.audioCache = new AudioCache({ diskDir: options.cacheDir });
    }
  }

  /** Returns cache hit/miss statistics when content-addressed caching is enabled. */
  public getCacheStats(): AudioCacheStats | undefined {
    return this.audioCache?.stats();
  }

  /** Registers an additional backend (prepended so user backends take priority). */
  public registerBackend(backend: TtsBackend): void {
    this.backends.unshift(backend);
  }

  /** Normalizes raw text for human-like spoken delivery. */
  public normalize(text: string, options?: NormalizeOptions) {
    return normalizeSpeechText(text, { ...this.defaultNormalize, ...options });
  }

  private selectBackend(voiceId: string, lang: string, preferred?: BackendId): TtsBackend {
    if (preferred) {
      const match = this.backends.find((b) => b.id === preferred);
      if (!match) {
        throw new Error(`Requested TTS backend '${preferred}' is not registered.`);
      }
      return match;
    }

    // Prefer custom backend if explicitly registered by caller
    const custom = this.backends.find((b) => b.id === "custom");
    if (custom) return custom;

    const spec = getVoice(voiceId.split("+")[0]?.split(":")[0] ?? voiceId);
    if (spec) {
      const exact = this.backends.find((b) => b.id === spec.backend);
      if (exact) return exact;
    }

    const supported = this.backends.find((b) => b.supportsVoice(voiceId, lang));
    if (supported) return supported;

    const fallback = this.backends[0];
    if (!fallback) {
      throw new Error("No TTS backends registered in VoxLoom.");
    }
    return fallback;
  }

  private preparePipeline(request: SynthesisRequest) {
    const rawLang = request.lang && request.lang !== "auto" ? request.lang : detectLanguage(request.text).lang;
    const baseLexicon =
      this.defaultNormalize.lexicon || request.lexicon
        ? { ...(this.defaultNormalize.lexicon ?? {}), ...(request.lexicon ?? {}) }
        : undefined;
    const normOpt: NormalizeOptions | false =
      request.normalize === false
        ? false
        : typeof request.normalize === "object"
          ? {
              ...this.defaultNormalize,
              ...request.normalize,
              lang: rawLang,
              ...(baseLexicon ? { lexicon: { ...baseLexicon, ...(request.normalize.lexicon ?? {}) } } : {}),
            }
          : { ...this.defaultNormalize, lang: rawLang, ...(baseLexicon ? { lexicon: baseLexicon } : {}) };

    const sourceText = request.autoProsody ? directProsody(request.text, rawLang).text : request.text;
    const norm =
      normOpt === false
        ? { original: request.text, normalized: sourceText, lang: rawLang, transformations: [] as string[] }
        : normalizeSpeechText(sourceText, normOpt);

    const resolved = resolveVoice(request.voice ?? this.defaultVoice, norm.lang);
    const backend = this.selectBackend(resolved.voiceId, norm.lang, request.backend);
    const chunks = chunkSpeechText(norm.normalized, { maxChars: request.maxChunkChars });
    const speed = Math.max(0.5, Math.min(2.0, request.speed ?? this.defaultSpeed));

    const masterCfg: MasteringOptions =
      request.master === false
        ? { enabled: false }
        : typeof request.master === "object"
          ? {
              ...this.defaultMastering,
              ...request.master,
              ...(request.environment ? { environment: request.environment } : {}),
            }
          : {
              ...this.defaultMastering,
              enabled: true,
              ...(request.environment ? { environment: request.environment } : {}),
            };

    return { norm, resolved, backend, chunks, speed, masterCfg };
  }

  /** Synthesizes text end-to-end into mastered WAV or PCM16 audio with timestamps, SRT/VTT, and metrics. */
  public async speak(request: SynthesisRequest): Promise<SynthesisResult> {
    const t0 = performance.now();
    const { norm, resolved, backend, chunks, speed, masterCfg } = this.preparePipeline(request);

    if (chunks.length === 0) {
      throw new Error("Cannot synthesize empty text.");
    }

    const format = request.format ?? "wav";
    const useCache = Boolean(this.audioCache) && request.cache !== false;
    const cacheKey = useCache
      ? AudioCache.computeKey({
          text: norm.normalized,
          voice: resolved.voiceId,
          lang: norm.lang,
          backend: backend.id,
          speed,
          format,
          sampleRate: request.sampleRate ?? 0,
          master: masterCfg,
          instruct: request.instruct ?? "",
          emotion: request.emotion ?? "",
          exaggeration: request.exaggeration ?? "",
          cfgWeight: request.cfgWeight ?? "",
          referenceAudio: request.referenceAudio ?? "",
        })
      : "";

    if (useCache && this.audioCache) {
      const hit = this.audioCache.get(cacheKey);
      if (hit) return hit;
    }

    const segments: StitchSegment[] = [];
    const timedMeta: Array<{ readonly text: string; readonly pcmLen: number; readonly pauseMs: number }> = [];
    let outputRate = request.sampleRate ?? resolved.spec?.sampleRate ?? 24000;
    let detectedRate = false;

    for (const chunk of chunks) {
      if (chunk.kind !== "speech") {
        segments.push({ pcm: new Float32Array(0), pauseAfterMs: chunk.pauseAfterMs, kind: chunk.kind });
        timedMeta.push({ text: "", pcmLen: 0, pauseMs: chunk.pauseAfterMs });
        continue;
      }

      const chunkStyle: ExpressiveStyle | undefined = chunk.style;
      const baseChunkSpeed = request.autoProsody ? suggestChunkMicroTempo(chunk.text, speed) : speed;
      const effectiveSpeed =
        chunkStyle === "whisper" ? Math.max(0.6, baseChunkSpeed * 0.9)
        : chunkStyle === "excited" ? Math.min(1.6, baseChunkSpeed * 1.07)
        : chunkStyle === "calm" ? Math.max(0.65, baseChunkSpeed * 0.93)
        : baseChunkSpeed;

      const stylePrompt =
        chunkStyle && !request.instruct
          ? chunkStyle === "whisper"
            ? "Soft, intimate whisper close to the microphone"
            : chunkStyle === "excited"
              ? "Warm, lively and enthusiastic delivery"
              : "Calm, measured, soothing tone"
          : request.instruct;

      const raw = await backend.synthesizeChunk({
        text: chunk.text,
        voice: resolved.voiceId,
        lang: norm.lang,
        speed: effectiveSpeed,
        blend: resolved.blend,
        style: chunkStyle,
        instruct: stylePrompt,
        emotion: request.emotion ?? (chunkStyle === "excited" ? "happy" : chunkStyle === "calm" ? "calm" : undefined),
        exaggeration: request.exaggeration ?? (chunkStyle === "excited" ? 0.72 : undefined),
        cfgWeight: request.cfgWeight,
        referenceAudio: request.referenceAudio,
      });

      if (!request.sampleRate && !detectedRate) {
        outputRate = raw.sampleRate;
        detectedRate = true;
      }

      let aligned =
        raw.sampleRate === outputRate
          ? raw.samples
          : resamplePcm(raw.samples, raw.sampleRate, outputRate);

      if (chunkStyle && (backend.id === "kokoro" || backend.id === "piper" || backend.id === "custom")) {
        aligned = applyExpressiveStyle(aligned, outputRate, chunkStyle);
      }

      segments.push({ pcm: aligned, pauseAfterMs: chunk.pauseAfterMs, kind: "speech" });
      timedMeta.push({ text: chunk.text, pcmLen: aligned.length, pauseMs: chunk.pauseAfterMs });
    }

    const stitched = stitchSegments(segments, outputRate, masterCfg);
    const mastered = masterAudio(stitched, outputRate, masterCfg);
    let finalSamples = mastered.samples;
    let finalRate = outputRate;
    let audio: Uint8Array;
    if (format === "pcm") {
      audio = encodePcm16(finalSamples);
    } else if (format === "mulaw" || format === "alaw") {
      const targetRate = request.sampleRate ?? 8000;
      if (finalRate !== targetRate) {
        finalSamples = resamplePcm(finalSamples, finalRate, targetRate);
        finalRate = targetRate;
      }
      audio = format === "mulaw" ? encodeMulaw(finalSamples) : encodeAlaw(finalSamples);
    } else if (format === "mp3" || format === "opus") {
      audio = await transcodeWavWithFfmpeg(encodeWav(finalSamples, finalRate), format);
    } else {
      audio = encodeWav(finalSamples, finalRate);
    }

    // Build sample-accurate subtitle cues
    const timedSegments: TimedSpeechSegment[] = [];
    let sampleCursor = 0;
    for (const item of timedMeta) {
      if (item.pcmLen > 0 && item.text) {
        timedSegments.push({
          text: item.text,
          startSec: sampleCursor / outputRate,
          endSec: (sampleCursor + item.pcmLen) / outputRate,
        });
      }
      sampleCursor += item.pcmLen + Math.round((item.pauseMs / 1000) * outputRate);
    }
    const timestamps = buildSubtitleCues(timedSegments);
    const srt = formatSrt(timestamps);
    const vtt = formatVtt(timestamps);

    const result: SynthesisResult = {
      audio,
      pcm: finalSamples,
      sampleRate: finalRate,
      format,
      voice: resolved.voiceId,
      lang: norm.lang,
      backend: backend.id,
      normalizedText: norm.normalized,
      chunks,
      metrics: mastered.metrics,
      elapsedMs: Number((performance.now() - t0).toFixed(1)),
      timestamps,
      srt,
      vtt,
      cached: false,
      channels: 1,
    };

    if (useCache && this.audioCache) {
      this.audioCache.set(cacheKey, result);
    }

    return result;
  }

  /** Streams synthesized audio chunk-by-chunk as soon as each sentence completes. */
  public async *stream(request: SynthesisRequest): AsyncGenerator<StreamAudioChunk> {
    const { norm, resolved, backend, chunks, speed, masterCfg } = this.preparePipeline(request);
    let outputRate = request.sampleRate ?? resolved.spec?.sampleRate ?? 24000;
    let detectedRate = false;
    let elapsedSec = 0;

    for (const chunk of chunks) {
      if (chunk.kind !== "speech") {
        elapsedSec += chunk.pauseAfterMs / 1000;
        continue;
      }

      const raw = await backend.synthesizeChunk({
        text: chunk.text,
        voice: resolved.voiceId,
        lang: norm.lang,
        speed,
        blend: resolved.blend,
        style: chunk.style,
        instruct: request.instruct,
        emotion: request.emotion,
        exaggeration: request.exaggeration,
        cfgWeight: request.cfgWeight,
        referenceAudio: request.referenceAudio,
      });

      if (!request.sampleRate && !detectedRate) {
        outputRate = raw.sampleRate;
        detectedRate = true;
      }

      let aligned =
        raw.sampleRate === outputRate
          ? raw.samples
          : resamplePcm(raw.samples, raw.sampleRate, outputRate);
      if (chunk.style && (backend.id === "kokoro" || backend.id === "piper" || backend.id === "custom")) {
        aligned = applyExpressiveStyle(aligned, outputRate, chunk.style);
      }
      const stitched = stitchSegments(
        [{ pcm: aligned, pauseAfterMs: chunk.pauseAfterMs, kind: "speech" }],
        outputRate,
        masterCfg,
      );
      const mastered = masterAudio(stitched, outputRate, masterCfg);
      const startSec = Number(elapsedSec.toFixed(3));
      const chunkDur = mastered.samples.length / outputRate;
      elapsedSec += chunkDur;

      yield {
        index: chunk.index,
        total: chunks.length,
        text: chunk.text,
        pcm: mastered.samples,
        wav: encodeWav(mastered.samples, outputRate),
        sampleRate: outputRate,
        pauseAfterMs: chunk.pauseAfterMs,
        startSec,
        endSec: Number(elapsedSec.toFixed(3)),
      };
    }
  }

  /**
   * Synthesizes a multi-speaker dialogue / podcast script with distinct voices,
   * optional stereo speaker panning, optional background music sidechain ducking,
   * and speaker-attributed SRT/VTT transcripts.
   */
  public async dialogue(
    script: string,
    options: DialogueSynthesisOptions = {},
  ): Promise<SynthesisResult> {
    const t0 = performance.now();
    const turns = parseDialogueScript(script, options);
    if (turns.length === 0) {
      throw new Error("Dialogue script contains no speakable turns.");
    }

    const lang = options.lang && options.lang !== "auto" ? options.lang : detectLanguage(script).lang;
    const defaultPalette = lang === "tr"
      ? ["tr_fahrettin", "tr_dfki", "tr_fettah"]
      : ["af_heart", "am_michael", "bf_emma", "bm_george"];
    const defaultPans = [-0.22, 0.22, -0.35, 0.35];
    const speakerVoices = new Map<string, string>();
    const speakerPanMap = new Map<string, number>();
    let paletteIdx = 0;

    const segments: Array<{
      readonly pcm: Float32Array;
      readonly pauseAfterMs: number;
      readonly pan: number;
      readonly speaker: string;
      readonly text: string;
    }> = [];
    const allChunks: SynthesisResult["chunks"][number][] = [];
    const normalizedLines: string[] = [];
    let outputRate = options.sampleRate ?? 24000;
    let detectedRate = false;
    let usedBackend: BackendId = "custom";

    for (const turn of turns) {
      const spKey = turn.speaker.toLowerCase();
      let assigned = turn.voice ?? speakerVoices.get(spKey);
      if (!assigned) {
        assigned = defaultPalette[paletteIdx % defaultPalette.length] ?? "af_heart";
        speakerVoices.set(spKey, assigned);
        speakerPanMap.set(
          spKey,
          options.speakerPans?.[turn.speaker] ?? options.speakerPans?.[spKey] ?? defaultPans[paletteIdx % defaultPans.length] ?? 0,
        );
        paletteIdx++;
      }

      const part = await this.speak({
        ...options,
        text: turn.text,
        voice: assigned,
        lang,
        master: false, // Master the full conversation cohesively at the end
      });

      usedBackend = part.backend;
      if (!options.sampleRate && !detectedRate) {
        outputRate = part.sampleRate;
        detectedRate = true;
      }

      const aligned =
        part.sampleRate === outputRate
          ? part.pcm
          : resamplePcm(part.pcm, part.sampleRate, outputRate);

      segments.push({
        pcm: aligned,
        pauseAfterMs: turn.pauseAfterMs,
        pan: turn.pan ?? speakerPanMap.get(spKey) ?? 0,
        speaker: turn.speaker,
        text: part.normalizedText,
      });
      normalizedLines.push(`[${turn.speaker}]: ${part.normalizedText}`);
      for (const ch of part.chunks) {
        allChunks.push({ ...ch, index: allChunks.length });
      }
    }

    const masterCfg: MasteringOptions =
      options.master === false
        ? { enabled: false }
        : typeof options.master === "object"
          ? { ...this.defaultMastering, ...options.master }
          : { ...this.defaultMastering, enabled: true };

    const timedSegments: TimedSpeechSegment[] = [];
    let cursor = 0;
    for (const seg of segments) {
      timedSegments.push({
        speaker: seg.speaker,
        text: seg.text,
        startSec: cursor / outputRate,
        endSec: (cursor + seg.pcm.length) / outputRate,
      });
      cursor += seg.pcm.length + Math.round((seg.pauseAfterMs / 1000) * outputRate);
    }
    const timestamps = buildSubtitleCues(timedSegments);
    const srt = formatSrt(timestamps);
    const vtt = formatVtt(timestamps);

    const format = options.format ?? "wav";
    const bed =
      options.backgroundBedPcm && options.backgroundBedPcm.length > 0
        ? resamplePcm(options.backgroundBedPcm, options.backgroundBedSampleRate ?? outputRate, outputRate)
        : undefined;

    if (options.stereo && format === "wav") {
      const mixedStereo = mixStereoDialogue(
        segments.map((s) => ({ pcm: s.pcm, pan: s.pan, pauseAfterMs: s.pauseAfterMs })),
        outputRate,
        masterCfg,
      );
      let left = masterAudio(mixedStereo.left, outputRate, masterCfg).samples;
      let right = masterAudio(mixedStereo.right, outputRate, masterCfg).samples;
      if (bed) {
        left = mixWithBackgroundDucking(left, bed, outputRate, { bedLevelDb: options.bedLevelDb ?? -15 });
        right = mixWithBackgroundDucking(right, bed, outputRate, { bedLevelDb: options.bedLevelDb ?? -15 });
      }
      const monoDownmix = new Float32Array(left.length);
      for (let i = 0; i < left.length; i++) {
        monoDownmix[i] = ((left[i] ?? 0) + (right[i] ?? 0)) * 0.5;
      }
      const stereoMetrics = masterAudio(monoDownmix, outputRate, { enabled: false }).metrics;
      return {
        audio: encodeStereoWav(left, right, outputRate),
        pcm: monoDownmix,
        sampleRate: outputRate,
        format,
        voice: [...speakerVoices.values()].join(","),
        lang,
        backend: usedBackend,
        normalizedText: normalizedLines.join("\n"),
        chunks: allChunks,
        metrics: stereoMetrics,
        elapsedMs: Number((performance.now() - t0).toFixed(1)),
        timestamps,
        srt,
        vtt,
        channels: 2,
      };
    }

    const stitched = stitchSegments(
      segments.map((s) => ({ pcm: s.pcm, pauseAfterMs: s.pauseAfterMs, kind: "speech" as const })),
      outputRate,
      masterCfg,
    );
    const mastered = masterAudio(stitched, outputRate, masterCfg);
    const finalSamples = bed
      ? mixWithBackgroundDucking(mastered.samples, bed, outputRate, { bedLevelDb: options.bedLevelDb ?? -15 })
      : mastered.samples;
    const audio = format === "pcm" ? encodePcm16(finalSamples) : encodeWav(finalSamples, outputRate);

    return {
      audio,
      pcm: finalSamples,
      sampleRate: outputRate,
      format,
      voice: [...speakerVoices.values()].join(","),
      lang,
      backend: usedBackend,
      normalizedText: normalizedLines.join("\n"),
      chunks: allChunks,
      metrics: mastered.metrics,
      elapsedMs: Number((performance.now() - t0).toFixed(1)),
      timestamps,
      srt,
      vtt,
      channels: 1,
    };
  }
}
