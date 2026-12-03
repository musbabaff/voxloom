import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { SynthesisResult } from "./types.js";
import { decodePcm16, decodeWav } from "./wav.js";

export interface AudioCacheOptions {
  /** Maximum number of synthesized results kept in RAM (LRU). Default: 64. */
  readonly maxMemoryEntries?: number;
  /** Optional directory for persistent disk caching across restarts. */
  readonly diskDir?: string;
}

export interface AudioCacheStats {
  readonly hits: number;
  readonly misses: number;
  readonly entries: number;
  readonly diskDir?: string;
}

interface DiskMetadata {
  readonly sampleRate: number;
  readonly format: SynthesisResult["format"];
  readonly voice: string;
  readonly lang: string;
  readonly backend: SynthesisResult["backend"];
  readonly normalizedText: string;
  readonly chunks: SynthesisResult["chunks"];
  readonly metrics: SynthesisResult["metrics"];
  readonly timestamps: SynthesisResult["timestamps"];
  readonly srt: string;
  readonly vtt: string;
  readonly channels?: 1 | 2;
}

/**
 * Deterministic SHA-256 content-addressed audio cache (in-memory LRU + optional disk persistence).
 * Eliminates redundant neural inference for repeated prompts, UI greetings, and agent phrases.
 */
export class AudioCache {
  private readonly maxMemoryEntries: number;
  private readonly diskDir?: string;
  private readonly memory = new Map<string, SynthesisResult>();
  private hits = 0;
  private misses = 0;

  public constructor(options: AudioCacheOptions = {}) {
    this.maxMemoryEntries = Math.max(1, options.maxMemoryEntries ?? 64);
    this.diskDir = options.diskDir;
    if (this.diskDir) {
      mkdirSync(this.diskDir, { recursive: true });
    }
  }

  public static computeKey(payload: Record<string, unknown>): string {
    const canonical = JSON.stringify(payload, Object.keys(payload).sort());
    return createHash("sha256").update(canonical).digest("hex").slice(0, 32);
  }

  public get(key: string): SynthesisResult | undefined {
    const mem = this.memory.get(key);
    if (mem) {
      // Refresh LRU position
      this.memory.delete(key);
      this.memory.set(key, mem);
      this.hits++;
      return { ...mem, cached: true, elapsedMs: 0 };
    }

    if (this.diskDir) {
      const metaPath = join(this.diskDir, `${key}.json`);
      const audioPath = join(this.diskDir, `${key}.bin`);
      if (existsSync(metaPath) && existsSync(audioPath)) {
        try {
          const meta = JSON.parse(readFileSync(metaPath, "utf8")) as DiskMetadata;
          const audio = new Uint8Array(readFileSync(audioPath));
          const pcm = meta.format === "wav" ? decodeWav(audio).samples : decodePcm16(audio);
          const hydrated: SynthesisResult = {
            ...meta,
            audio,
            pcm,
            elapsedMs: 0,
            cached: true,
          };
          this.putMemory(key, hydrated);
          this.hits++;
          return hydrated;
        } catch {
          // Corrupted cache entry; treat as miss
        }
      }
    }

    this.misses++;
    return undefined;
  }

  public set(key: string, result: SynthesisResult): void {
    this.putMemory(key, result);
    if (this.diskDir) {
      const meta: DiskMetadata = {
        sampleRate: result.sampleRate,
        format: result.format,
        voice: result.voice,
        lang: result.lang,
        backend: result.backend,
        normalizedText: result.normalizedText,
        chunks: result.chunks,
        metrics: result.metrics,
        timestamps: result.timestamps,
        srt: result.srt,
        vtt: result.vtt,
        ...(result.channels ? { channels: result.channels } : {}),
      };
      try {
        writeFileSync(join(this.diskDir, `${key}.json`), JSON.stringify(meta));
        writeFileSync(join(this.diskDir, `${key}.bin`), result.audio);
      } catch {
        // Non-fatal disk cache failure
      }
    }
  }

  public clear(): void {
    this.memory.clear();
  }

  public stats(): AudioCacheStats {
    return {
      hits: this.hits,
      misses: this.misses,
      entries: this.memory.size,
      ...(this.diskDir ? { diskDir: this.diskDir } : {}),
    };
  }

  private putMemory(key: string, value: SynthesisResult): void {
    if (this.memory.has(key)) this.memory.delete(key);
    this.memory.set(key, value);
    while (this.memory.size > this.maxMemoryEntries) {
      const oldest = this.memory.keys().next().value;
      if (oldest === undefined) break;
      this.memory.delete(oldest);
    }
  }
}
