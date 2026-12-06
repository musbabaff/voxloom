export type BackendId =
  | "kokoro"
  | "piper"
  | "zerre"
  | "pocket"
  | "trendyol"
  | "chatterbox"
  | "qwen3"
  | "ahenk"
  | "orpheus"
  | "csm"
  | "f5"
  | "openai"
  | "custom";

export type MasteringProfile = "warm" | "broadcast" | "intimate" | "natural" | "raw";

export type EnvironmentPreset = "none" | "booth" | "radio" | "telephone" | "hall" | "asmr";

export type ExpressiveStyle = "neutral" | "whisper" | "excited" | "calm";

export type AudioFormat = "wav" | "pcm" | "mulaw" | "alaw" | "mp3" | "opus";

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
  /** Custom word/term pronunciation replacements (e.g. { K8s: "Kubernetes" }). */
  readonly lexicon?: Readonly<Record<string, string>>;
  /** Apply built-in technical & brand pronunciation lexicon when no custom override matches. Default: false. */
  readonly useDefaultLexicon?: boolean;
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
  readonly kind: "speech" | "pause" | "breath" | "sigh" | "laugh";
  /** Optional expressive vocal delivery style derived from inline tags like [whisper] or [excited]. */
  readonly style?: ExpressiveStyle;
}

export interface DialogueTurn {
  readonly index: number;
  readonly speaker: string;
  readonly voice?: string;
  readonly text: string;
  readonly pauseAfterMs: number;
  /** Optional stereo pan position (-1.0 left .. 0.0 center .. +1.0 right). */
  readonly pan?: number;
}

export interface WordTiming {
  readonly word: string;
  readonly startSec: number;
  readonly endSec: number;
}

export interface SubtitleCue {
  readonly index: number;
  readonly startSec: number;
  readonly endSec: number;
  readonly text: string;
  readonly speaker?: string;
  readonly words: readonly WordTiming[];
}

export interface MasteringOptions {
  /** Enable studio vocal mastering pipeline. Default: true. */
  readonly enabled?: boolean;
  /** Acoustic EQ & dynamics profile: 'warm' (studio mic warmth + de-shimmer), 'broadcast', 'intimate', 'natural', or 'raw'. Default: 'warm'. */
  readonly profile?: MasteringProfile;
  /** Target integrated loudness in LUFS (ITU-R BS.1770). Default: -16. */
  readonly targetLufs?: number;
  /** True-peak ceiling in dBFS. Default: -1.0. */
  readonly peakCeilingDb?: number;
  /** Apply vocal warmth & de-shimmer biquad EQ. Default: true. */
  readonly vocalEq?: boolean;
  /** Apply dynamic 5.5-8.8 kHz sibilance de-esser (tames harsh s/sh/ch). Default: true. */
  readonly deEsser?: boolean;
  /** Apply subtle treated vocal-booth early reflections to eliminate dry vacuum sterility. Default: true. */
  readonly studioAmbience?: boolean;
  /** Optional acoustic environment preset: 'none' | 'booth' | 'radio' | 'telephone' | 'hall' | 'asmr'. */
  readonly environment?: EnvironmentPreset;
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

export interface StereoAudioBufferData {
  readonly left: Float32Array;
  readonly right: Float32Array;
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
  /** Optional custom pronunciation lexicon map applied during normalization. */
  readonly lexicon?: Readonly<Record<string, string>>;
  /** Enable content-addressed SHA-256 cache lookup/store when cache is configured on engine. Default: true. */
  readonly cache?: boolean;
  /** Optional natural-language vocal acting/style prompt (e.g. Qwen3-TTS 'Warm Turkish podcast host'). */
  readonly instruct?: string;
  /** Optional emotion label (e.g. Ahenk 'warm' | 'happy' | 'calm' | 'neutral'). */
  readonly emotion?: string;
  /** Optional expressiveness / emotion exaggeration 0.0-1.0 (Chatterbox Multilingual). */
  readonly exaggeration?: number;
  /** Optional CFG pacing weight 0.1-1.0 (Chatterbox Multilingual). */
  readonly cfgWeight?: number;
  /** Optional path or URL to a 3-10s reference voice clip for zero-shot cloning (Qwen3-TTS / Chatterbox / F5-TTS). */
  readonly referenceAudio?: string;
  /** Enable Auto-Prosody Director (injects natural breaths, clause pauses, and micro-tempo variation). */
  readonly autoProsody?: boolean;
  /** Optional acoustic environment preset applied during studio mastering. */
  readonly environment?: EnvironmentPreset;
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
  /** Sample-accurate sentence/chunk cues and estimated word timings. */
  readonly timestamps: readonly SubtitleCue[];
  /** Standard SubRip (.srt) subtitle text. */
  readonly srt: string;
  /** Standard WebVTT (.vtt) subtitle text. */
  readonly vtt: string;
  /** True when returned instantaneously from the content-addressed audio cache. */
  readonly cached?: boolean;
  /** Output channel count (1 for mono speech, 2 for stereo podcast/dialogue). */
  readonly channels?: 1 | 2;
}

export interface StreamAudioChunk {
  readonly index: number;
  readonly total?: number;
  readonly text: string;
  readonly pcm: Float32Array;
  readonly wav: Uint8Array;
  readonly sampleRate: number;
  readonly pauseAfterMs: number;
  readonly startSec?: number;
  readonly endSec?: number;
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
    style?: ExpressiveStyle;
    instruct?: string;
    emotion?: string;
    exaggeration?: number;
    cfgWeight?: number;
    referenceAudio?: string;
  }): Promise<AudioBufferData>;
}
