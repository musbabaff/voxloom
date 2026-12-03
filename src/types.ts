export type BackendId =
  | "kokoro"
  | "piper"
  | "chatterbox"
  | "qwen3"
  | "ahenk"
  | "openai"
  | "custom";

export type MasteringProfile = "warm" | "broadcast" | "natural" | "raw";

export type AudioFormat = "wav" | "pcm";

export type VoiceGender = "female" | "male" | "neutral";

export interface VoiceSpec {
  readonly id: string;
  readonly name: string;
  readonly lang: string;
  readonly locale: string;
  readonly languageName: string;
  readonly gender: VoiceGender;
  readonly backend: BackendId;
  readonly sampleRate: number;
  readonly modelId: string;
  readonly license: string;
  readonly browserWebGpu?: boolean;
  readonly description: string;
}

export interface VoiceBlendComponent {
  readonly voiceId: string;
  readonly weight: number;
}

export interface NormalizeOptions {
  /** ISO 639-1 language code (e.g. 'tr', 'en', 'es', 'de', 'fr') or 'auto'. */
  readonly lang?: string;
  /** Strip Markdown formatting, links, headings, and fenced code blocks. Default: true. */
  readonly stripMarkdown?: boolean;
  /** Expand numbers, currencies, times, dates, percentages, and versions. Default: true. */
  readonly expandNumbers?: boolean;
  /** Expand common language-specific abbreviations (e.g. Dr., vb., e.g.). Default: true. */
  readonly expandAbbreviations?: boolean;
  /** Convert raw URLs into concise spoken hostnames. Default: true. */
  readonly cleanUrls?: boolean;
}

export interface NormalizeResult {
  readonly original: string;
  readonly normalized: string;
  readonly lang: string;
  readonly transformations: readonly string[];
}

export interface SpeechChunk {
  readonly index: number;
  readonly text: string;
  readonly pauseAfterMs: number;
  readonly isParagraphEnd: boolean;
  readonly kind: "speech" | "pause" | "breath";
}

export interface DialogueTurn {
  readonly index: number;
  readonly speaker: string;
  readonly voice?: string;
  readonly text: string;
  readonly pauseAfterMs: number;
}

export interface MasteringOptions {
  /** Enable studio vocal mastering pipeline. Default: true. */
  readonly enabled?: boolean;
  /** Acoustic EQ & dynamics profile: 'warm' (studio mic warmth + de-shimmer), 'broadcast', 'natural', or 'raw'. Default: 'warm'. */
  readonly profile?: MasteringProfile;
  /** Target integrated loudness in LUFS (ITU-R BS.1770). Default: -16. */
  readonly targetLufs?: number;
  /** True-peak ceiling in dBFS. Default: -1.0. */
  readonly peakCeilingDb?: number;
  /** Apply vocal warmth & de-shimmer biquad EQ. Default: true. */
  readonly vocalEq?: boolean;
  /** Apply gentle studio vocal compression for natural syllable cohesion. Default: true. */
  readonly compressor?: boolean;
  /** Add subtle studio room-tone (-62 dBFS) during stitched pauses. Default: true. */
  readonly roomTone?: boolean;
  /** Room tone level in dBFS. Default: -62. */
  readonly roomToneDb?: number;
  /** Fade in/out duration per chunk in milliseconds. Default: 10. */
  readonly edgeFadeMs?: number;
}

export interface AudioBufferData {
  readonly samples: Float32Array;
  readonly sampleRate: number;
}

export interface MasteringMetrics {
  readonly inputLufs: number;
  readonly outputLufs: number;
  readonly gainAppliedDb: number;
  readonly peakDb: number;
  readonly durationSec: number;
}

export interface SynthesisRequest {
  readonly text: string;
  readonly voice?: string;
  readonly lang?: string;
  readonly speed?: number;
  readonly backend?: BackendId;
  readonly format?: AudioFormat;
  readonly normalize?: boolean | NormalizeOptions;
  readonly master?: boolean | MasteringOptions;
  readonly sampleRate?: number;
  readonly maxChunkChars?: number;
  /** Optional natural-language vocal acting/style prompt (e.g. Qwen3-TTS 'Warm Turkish podcast host'). */
  readonly instruct?: string;
  /** Optional emotion label (e.g. Ahenk 'warm' | 'happy' | 'calm' | 'neutral'). */
  readonly emotion?: string;
  /** Optional expressiveness / emotion exaggeration 0.0–1.0 (Chatterbox Multilingual). */
  readonly exaggeration?: number;
  /** Optional CFG pacing weight 0.1–1.0 (Chatterbox Multilingual). */
  readonly cfgWeight?: number;
  /** Optional path or URL to a 3–10s reference voice clip for zero-shot cloning (Qwen3-TTS / Chatterbox). */
  readonly referenceAudio?: string;
}

export interface SynthesisResult {
  readonly audio: Uint8Array;
  readonly pcm: Float32Array;
  readonly sampleRate: number;
  readonly format: AudioFormat;
  readonly voice: string;
  readonly lang: string;
  readonly backend: BackendId;
  readonly normalizedText: string;
  readonly chunks: readonly SpeechChunk[];
  readonly metrics: MasteringMetrics;
  readonly elapsedMs: number;
}

export interface StreamAudioChunk {
  readonly index: number;
  readonly total?: number;
  readonly text: string;
  readonly pcm: Float32Array;
  readonly wav: Uint8Array;
  readonly sampleRate: number;
  readonly pauseAfterMs: number;
}

export interface TtsBackend {
  readonly id: BackendId;
  readonly label: string;
  supportsVoice(voiceId: string, lang: string): boolean;
  synthesizeChunk(params: {
    text: string;
    voice: string;
    lang: string;
    speed: number;
    blend?: readonly VoiceBlendComponent[];
    instruct?: string;
    emotion?: string;
    exaggeration?: number;
    cfgWeight?: number;
    referenceAudio?: string;
  }): Promise<AudioBufferData>;
}
