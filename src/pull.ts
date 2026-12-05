import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { getVoice, VOICE_CATALOG } from "./voices.js";

const HF_PIPER_BASE = "https://huggingface.co/rhasspy/piper-voices/resolve/main";

export interface PiperDownloadSpec {
  readonly voiceId: string;
  readonly modelId: string;
  readonly locale: string;
  readonly onnxUrl: string;
  readonly configUrl: string;
}

export interface PullVoiceOptions {
  /** Target directory for downloaded ONNX files. Defaults to VOXLOOM_PIPER_DIR or ~/.voxloom/models. */
  readonly modelsDir?: string;
  /** Re-download even if files already exist locally. Default: false. */
  readonly force?: boolean;
  /** Optional custom fetch implementation (useful for tests or proxies). */
  readonly fetchImpl?: typeof fetch;
  /** Optional progress callback invoked with status lines. */
  readonly onProgress?: (message: string) => void;
}

export interface PullVoiceResult {
  readonly voiceId: string;
  readonly modelId: string;
  readonly onnxPath: string;
  readonly configPath: string;
  readonly bytes: number;
  readonly sha256: string;
  readonly skipped: boolean;
}

/** Returns the default local directory where `voxloom pull` stores Piper ONNX models. */
export function getDefaultModelsDir(): string {
  if (process.env["VOXLOOM_PIPER_DIR"]) {
    return resolve(process.env["VOXLOOM_PIPER_DIR"]);
  }
  return join(homedir(), ".voxloom", "models");
}

/**
 * Resolves a VoxLoom Piper voice ID (e.g. `tr_fahrettin`) or canonical Piper model ID
 * (e.g. `tr_TR-fahrettin-medium`) into its official Hugging Face ONNX & JSON download URLs.
 */
export function resolvePiperDownloadSpec(voiceOrModel: string): PiperDownloadSpec {
  const key = voiceOrModel.trim();
  const spec = getVoice(key);
  const modelId = spec?.backend === "piper" ? spec.modelId : key;
  const voiceId = spec?.id ?? key;

  // Canonical Piper filename pattern: <lang>_<REGION>-<speaker>-<quality>
  // e.g. tr_TR-fahrettin-medium -> tr/tr_TR/fahrettin/medium/tr_TR-fahrettin-medium.onnx
  const m = /^([a-z]{2,3})_([A-Za-z0-9]+)-([A-Za-z0-9_]+)-([a-z_]+)$/.exec(modelId);
  if (!m) {
    throw new Error(
      `Voice '${voiceOrModel}' is not a pullable Piper ONNX model. Try e.g. 'tr_fahrettin', 'tr_dfki', 'de_thorsten', or 'es_davefx'.`,
    );
  }
  const [, lang, region, speaker, quality] = m;
  const locale = `${lang}_${region}`;
  const pathPrefix = `${lang}/${locale}/${speaker}/${quality}/${modelId}`;
  return {
    voiceId,
    modelId,
    locale,
    onnxUrl: `${HF_PIPER_BASE}/${pathPrefix}.onnx?download=true`,
    configUrl: `${HF_PIPER_BASE}/${pathPrefix}.onnx.json?download=true`,
  };
}

/** Returns all pullable Piper voices from the built-in catalog. */
export function listPullableVoices(): readonly PiperDownloadSpec[] {
  const out: PiperDownloadSpec[] = [];
  for (const v of VOICE_CATALOG) {
    if (v.backend !== "piper") continue;
    try {
      out.push(resolvePiperDownloadSpec(v.id));
    } catch {
      // Ignore non-standard model IDs
    }
  }
  return out;
}

/** Lists already downloaded `.onnx` model IDs present in the local models directory. */
export async function listPulledModels(modelsDir = getDefaultModelsDir()): Promise<string[]> {
  if (!existsSync(modelsDir)) return [];
  const entries = await readdir(modelsDir);
  return entries
    .filter((f) => f.endsWith(".onnx"))
    .map((f) => f.slice(0, -".onnx".length))
    .sort();
}

/**
 * Downloads a Piper ONNX voice model and its `.onnx.json` phoneme config into the
 * local models cache (`~/.voxloom/models` by default) and computes its SHA-256 digest.
 */
export async function pullVoiceModel(
  voiceOrModel: string,
  options: PullVoiceOptions = {},
): Promise<PullVoiceResult> {
  const spec = resolvePiperDownloadSpec(voiceOrModel);
  const dir = resolve(options.modelsDir ?? getDefaultModelsDir());
  await mkdir(dir, { recursive: true });

  const onnxPath = join(dir, `${spec.modelId}.onnx`);
  const configPath = join(dir, `${spec.modelId}.onnx.json`);

  if (!options.force && existsSync(onnxPath) && existsSync(configPath)) {
    const existingBytes = await (await import("node:fs/promises")).readFile(onnxPath);
    const sha256 = createHash("sha256").update(existingBytes).digest("hex");
    options.onProgress?.(`Cached: ${spec.modelId} (${(existingBytes.byteLength / 1048576).toFixed(1)} MB)`);
    return {
      voiceId: spec.voiceId,
      modelId: spec.modelId,
      onnxPath,
      configPath,
      bytes: existingBytes.byteLength,
      sha256,
      skipped: true,
    };
  }

  const fetcher = options.fetchImpl ?? fetch;

  options.onProgress?.(`Downloading ${spec.modelId}.onnx.json ...`);
  const cfgRes = await fetcher(spec.configUrl);
  if (!cfgRes.ok) {
    throw new Error(`Failed to download Piper config (${cfgRes.status}): ${spec.configUrl}`);
  }
  const cfgBytes = new Uint8Array(await cfgRes.arrayBuffer());
  await writeFile(configPath, cfgBytes);

  options.onProgress?.(`Downloading ${spec.modelId}.onnx ...`);
  const modelRes = await fetcher(spec.onnxUrl);
  if (!modelRes.ok) {
    throw new Error(`Failed to download Piper ONNX model (${modelRes.status}): ${spec.onnxUrl}`);
  }
  const modelBytes = new Uint8Array(await modelRes.arrayBuffer());
  const sha256 = createHash("sha256").update(modelBytes).digest("hex");
  await writeFile(onnxPath, modelBytes);

  options.onProgress?.(`Saved ${spec.modelId}.onnx (${(modelBytes.byteLength / 1048576).toFixed(1)} MB, sha256:${sha256.slice(0, 12)})`);
  return {
    voiceId: spec.voiceId,
    modelId: spec.modelId,
    onnxPath,
    configPath,
    bytes: modelBytes.byteLength,
    sha256,
    skipped: false,
  };
}
