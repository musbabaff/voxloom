import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { chunkSpeechText } from "./chunker.js";
import { parseDialogueScript, type ParseDialogueOptions } from "./dialogue.js";
import { masterAudio, resamplePcm, stitchSegments, type StitchSegment } from "./dsp.js";
import { detectLanguage } from "./lang.js";
import { normalizeSpeechText } from "./normalizer.js";
import type {
  AudioBufferData,
  BackendId,
  MasteringOptions,
  NormalizeOptions,
  StreamAudioChunk,
  SynthesisRequest,
  SynthesisResult,
  TtsBackend,
  VoiceBlendComponent,
} from "./types.js";
import { getVoice, resolveVoice } from "./voices.js";
import { decodePcm16, decodeWav, encodePcm16, encodeWav } from "./wav.js";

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
    const candidate = join(this.modelsDir, `${modelName}.onnx`);
    if (!existsSync(candidate)) {
      throw new Error(
        `Piper voice model not found at '${candidate}'. Download ${modelName}.onnx and ${modelName}.onnx.json from https://huggingface.co/rhasspy/piper-voices into '${this.modelsDir}' (or set VOXLOOM_PIPER_DIR).`,
      );
    }
    return { path: candidate, sampleRate };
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
}

/**
 * Main VoxLoom speech engine. Orchestrates automatic language detection,
 * spoken-text normalization, prosody-aware chunking, multi-backend synthesis,
 * room-tone stitching, and -16 LUFS studio vocal mastering.
 */
export class VoxLoom {
  private readonly backends: TtsBackend[];
  private readonly defaultVoice?: string;
  private readonly defaultSpeed: number;
  private readonly defaultMastering: MasteringOptions;
  private readonly defaultNormalize: NormalizeOptions;

  public constructor(options: VoxLoomOptions = {}) {
    this.backends = options.backends
      ? [...options.backends]
      : [new KokoroBackend(), new PiperBackend()];
    this.defaultVoice = options.defaultVoice;
    this.defaultSpeed = options.defaultSpeed ?? 1.0;
    this.defaultMastering = options.mastering ?? {};
    this.defaultNormalize = options.normalize ?? {};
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
    const normOpt: NormalizeOptions | false =
      request.normalize === false
        ? false
        : typeof request.normalize === "object"
          ? { ...this.defaultNormalize, ...request.normalize, lang: rawLang }
          : { ...this.defaultNormalize, lang: rawLang };

    const norm =
      normOpt === false
        ? { original: request.text, normalized: request.text, lang: rawLang, transformations: [] as string[] }
        : normalizeSpeechText(request.text, normOpt);

    const resolved = resolveVoice(request.voice ?? this.defaultVoice, norm.lang);
    const backend = this.selectBackend(resolved.voiceId, norm.lang, request.backend);
    const chunks = chunkSpeechText(norm.normalized, { maxChars: request.maxChunkChars });
    const speed = Math.max(0.5, Math.min(2.0, request.speed ?? this.defaultSpeed));

    const masterCfg: MasteringOptions =
      request.master === false
        ? { enabled: false }
        : typeof request.master === "object"
          ? { ...this.defaultMastering, ...request.master }
          : { ...this.defaultMastering, enabled: true };

    return { norm, resolved, backend, chunks, speed, masterCfg };
  }

  /** Synthesizes text end-to-end into mastered WAV or PCM16 audio with metrics. */
  public async speak(request: SynthesisRequest): Promise<SynthesisResult> {
    const t0 = performance.now();
    const { norm, resolved, backend, chunks, speed, masterCfg } = this.preparePipeline(request);

    if (chunks.length === 0) {
      throw new Error("Cannot synthesize empty text.");
    }

    const segments: StitchSegment[] = [];
    let outputRate = request.sampleRate ?? resolved.spec?.sampleRate ?? 24000;
    let detectedRate = false;

    for (const chunk of chunks) {
      if (chunk.kind !== "speech") {
        segments.push({ pcm: new Float32Array(0), pauseAfterMs: chunk.pauseAfterMs, kind: chunk.kind });
        continue;
      }

      const raw = await backend.synthesizeChunk({
        text: chunk.text,
        voice: resolved.voiceId,
        lang: norm.lang,
        speed,
        blend: resolved.blend,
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

      const aligned =
        raw.sampleRate === outputRate
          ? raw.samples
          : resamplePcm(raw.samples, raw.sampleRate, outputRate);

      segments.push({ pcm: aligned, pauseAfterMs: chunk.pauseAfterMs, kind: "speech" });
    }

    const stitched = stitchSegments(segments, outputRate, masterCfg);
    const mastered = masterAudio(stitched, outputRate, masterCfg);
    const format = request.format ?? "wav";
    const audio = format === "pcm" ? encodePcm16(mastered.samples) : encodeWav(mastered.samples, outputRate);

    return {
      audio,
      pcm: mastered.samples,
      sampleRate: outputRate,
      format,
      voice: resolved.voiceId,
      lang: norm.lang,
      backend: backend.id,
      normalizedText: norm.normalized,
      chunks,
      metrics: mastered.metrics,
      elapsedMs: Number((performance.now() - t0).toFixed(1)),
    };
  }

  /** Streams synthesized audio chunk-by-chunk as soon as each sentence completes. */
  public async *stream(request: SynthesisRequest): AsyncGenerator<StreamAudioChunk> {
    const { norm, resolved, backend, chunks, speed, masterCfg } = this.preparePipeline(request);
    let outputRate = request.sampleRate ?? resolved.spec?.sampleRate ?? 24000;
    let detectedRate = false;

    for (const chunk of chunks) {
      if (chunk.kind !== "speech") continue;

      const raw = await backend.synthesizeChunk({
        text: chunk.text,
        voice: resolved.voiceId,
        lang: norm.lang,
        speed,
        blend: resolved.blend,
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

      const aligned =
        raw.sampleRate === outputRate
          ? raw.samples
          : resamplePcm(raw.samples, raw.sampleRate, outputRate);
      const stitched = stitchSegments(
        [{ pcm: aligned, pauseAfterMs: chunk.pauseAfterMs, kind: "speech" }],
        outputRate,
        masterCfg,
      );
      const mastered = masterAudio(stitched, outputRate, masterCfg);

      yield {
        index: chunk.index,
        total: chunks.length,
        text: chunk.text,
        pcm: mastered.samples,
        wav: encodeWav(mastered.samples, outputRate),
        sampleRate: outputRate,
        pauseAfterMs: chunk.pauseAfterMs,
      };
    }
  }

  /** Synthesizes a multi-speaker dialogue script with distinct voices and turn pauses. */
  public async dialogue(
    script: string,
    options: ParseDialogueOptions & Omit<SynthesisRequest, "text" | "voice"> = {},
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
    const speakerVoices = new Map<string, string>();
    let paletteIdx = 0;

    const segments: StitchSegment[] = [];
    const allChunks: SynthesisResult["chunks"][number][] = [];
    const normalizedLines: string[] = [];
    let outputRate = options.sampleRate ?? 24000;
    let detectedRate = false;
    let usedBackend: BackendId = "custom";

    for (const turn of turns) {
      let assigned = turn.voice ?? speakerVoices.get(turn.speaker.toLowerCase());
      if (!assigned) {
        assigned = defaultPalette[paletteIdx % defaultPalette.length] ?? "af_heart";
        paletteIdx++;
        speakerVoices.set(turn.speaker.toLowerCase(), assigned);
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

      segments.push({ pcm: aligned, pauseAfterMs: turn.pauseAfterMs, kind: "speech" });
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

    const stitched = stitchSegments(segments, outputRate, masterCfg);
    const mastered = masterAudio(stitched, outputRate, masterCfg);
    const format = options.format ?? "wav";
    const audio = format === "pcm" ? encodePcm16(mastered.samples) : encodeWav(mastered.samples, outputRate);

    return {
      audio,
      pcm: mastered.samples,
      sampleRate: outputRate,
      format,
      voice: [...speakerVoices.values()].join(","),
      lang,
      backend: usedBackend,
      normalizedText: normalizedLines.join("\n"),
      chunks: allChunks,
      metrics: mastered.metrics,
      elapsedMs: Number((performance.now() - t0).toFixed(1)),
    };
  }
}
