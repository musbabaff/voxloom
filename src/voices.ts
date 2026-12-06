import type { BackendId, VoiceBlendComponent, VoiceGender, VoiceSpec } from "./types.js";

function kokoroVoice(
  id: string,
  name: string,
  lang: string,
  locale: string,
  languageName: string,
  gender: VoiceGender,
  description: string,
): VoiceSpec {
  return {
    id,
    name,
    lang,
    locale,
    languageName,
    gender,
    backend: "kokoro",
    sampleRate: 24000,
    modelId: "onnx-community/Kokoro-82M-v1.0-ONNX",
    license: "Apache-2.0",
    browserWebGpu: true,
    description,
  };
}

function piperVoice(
  id: string,
  name: string,
  lang: string,
  locale: string,
  languageName: string,
  gender: VoiceGender,
  modelId: string,
  description: string,
  sampleRate = 22050,
): VoiceSpec {
  return {
    id,
    name,
    lang,
    locale,
    languageName,
    gender,
    backend: "piper",
    sampleRate,
    modelId,
    license: "MIT",
    browserWebGpu: false,
    description,
  };
}

/**
 * Curated catalog of open-weight neural voices spanning Kokoro-82M (54 voices,
 * Apache-2.0, runs in Browser WebGPU & Node CPU) and Piper VITS ONNX (Turkish +
 * global languages).
 */
export const VOICE_CATALOG: readonly VoiceSpec[] = [
  // ---- Ultra-Human Studio Tier (2026 Flagship Open Weights: Trendyol-TTS 48kHz, Qwen3-TTS, Chatterbox Multilingual, Ahenk VoxCPM2) ----
  {
    id: "trendyol_tr",
    name: "Trendyol-TTS 48kHz (TR)",
    lang: "tr",
    locale: "tr-TR",
    languageName: "Turkish",
    gender: "neutral",
    backend: "trendyol",
    sampleRate: 48000,
    modelId: "Trendyol/Trendyol-TTS",
    license: "Apache-2.0",
    browserWebGpu: false,
    description: "Native 48 kHz studio Turkish built on VoxCPM2 LoRA with authentic Turkish cadence, emphasis, and zero-shot cloning",
  },
  {
    id: "tr_nisan",
    name: "Nisan Kumru Kokoro (TR)",
    lang: "tr",
    locale: "tr-TR",
    languageName: "Turkish",
    gender: "male",
    backend: "kokoro",
    sampleRate: 24000,
    modelId: "duxx/kikiri_turkish_nisanONNX",
    license: "CC-BY-SA-3.0",
    browserWebGpu: true,
    description: "Next-gen 24 kHz Turkish Kokoro-82M StyleTTS2 ONNX trained on 53h Turkish with adversarial prosody (runs in browser)",
  },
  {
    id: "tr_zerre_a",
    name: "Zerre SES-A (TR)",
    lang: "tr",
    locale: "tr-TR",
    languageName: "Turkish",
    gender: "male",
    backend: "zerre",
    sampleRate: 24000,
    modelId: "erkint/zerre-tts",
    license: "Apache-2.0",
    browserWebGpu: true,
    description: "Ultra-fast 8.5 MB int8 24 kHz Turkish ONNX neural voice with neural pitch/stress control (1.3% WER, browser WASM)",
  },
  {
    id: "tr_zerre_b",
    name: "Zerre SES-B (TR)",
    lang: "tr",
    locale: "tr-TR",
    languageName: "Turkish",
    gender: "female",
    backend: "zerre",
    sampleRate: 24000,
    modelId: "erkint/zerre-tts",
    license: "Apache-2.0",
    browserWebGpu: true,
    description: "Warm 8.5 MB int8 24 kHz female Turkish ONNX neural voice with neural prosody & stress control (Apache-2.0)",
  },
  {
    id: "pocket_alba",
    name: "Pocket Alba (Browser Clone)",
    lang: "en",
    locale: "en-US",
    languageName: "English (US)",
    gender: "female",
    backend: "pocket",
    sampleRate: 24000,
    modelId: "kyutai/pocket-tts",
    license: "CC-BY-4.0",
    browserWebGpu: true,
    description: "Kyutai 100M Flow-Matching + Mimi 24 kHz neural codec enabling 100% client-side browser 5s zero-shot voice cloning",
  },
  {
    id: "pocket_marius",
    name: "Pocket Marius (Browser Clone)",
    lang: "en",
    locale: "en-US",
    languageName: "English (US)",
    gender: "male",
    backend: "pocket",
    sampleRate: 24000,
    modelId: "kyutai/pocket-tts",
    license: "CC-BY-4.0",
    browserWebGpu: true,
    description: "Kyutai 100M Flow-Matching + Mimi 24 kHz male voice with zero-server browser voice cloning support",
  },
  {
    id: "qwen3_turkish",
    name: "Qwen3 Turkish Studio",
    lang: "tr",
    locale: "tr-TR",
    languageName: "Turkish",
    gender: "neutral",
    backend: "qwen3",
    sampleRate: 24000,
    modelId: "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice",
    license: "Apache-2.0",
    browserWebGpu: false,
    description: "Lifelike native Turkish with natural breaths, style prompts, and 3s voice cloning (Qwen3-TTS)",
  },
  {
    id: "chatterbox_tr",
    name: "Chatterbox Turkish",
    lang: "tr",
    locale: "tr-TR",
    languageName: "Turkish",
    gender: "neutral",
    backend: "chatterbox",
    sampleRate: 24000,
    modelId: "ResembleAI/chatterbox-multilingual",
    license: "MIT",
    browserWebGpu: false,
    description: "Expressive human Turkish & 23 languages with emotion control and 5s zero-shot cloning",
  },
  {
    id: "orpheus_tara",
    name: "Orpheus Tara (3B)",
    lang: "en",
    locale: "en-US",
    languageName: "English (US)",
    gender: "female",
    backend: "orpheus",
    sampleRate: 24000,
    modelId: "canopylabs/orpheus-3b-0.1-ft",
    license: "Apache-2.0",
    browserWebGpu: false,
    description: "Human-grade 3B emotional speech supporting native <laugh>, <sigh>, <gasp>, and <chuckle> tags",
  },
  {
    id: "orpheus_leo",
    name: "Orpheus Leo (3B)",
    lang: "en",
    locale: "en-US",
    languageName: "English (US)",
    gender: "male",
    backend: "orpheus",
    sampleRate: 24000,
    modelId: "canopylabs/orpheus-3b-0.1-ft",
    license: "Apache-2.0",
    browserWebGpu: false,
    description: "Natural conversational male 3B Orpheus voice with organic breath and laughter reactions",
  },
  {
    id: "csm_conversational",
    name: "Sesame CSM-1B Dialogue",
    lang: "en",
    locale: "en-US",
    languageName: "English (US)",
    gender: "neutral",
    backend: "csm",
    sampleRate: 24000,
    modelId: "sesame/csm-1b",
    license: "Apache-2.0",
    browserWebGpu: false,
    description: "Context-aware conversational speech model that adapts intonation to preceding dialogue turns",
  },
  {
    id: "f5_clone",
    name: "F5-TTS Zero-Shot Clone",
    lang: "en",
    locale: "en-US",
    languageName: "Multilingual",
    gender: "neutral",
    backend: "f5",
    sampleRate: 24000,
    modelId: "SWivid/F5-TTS",
    license: "MIT",
    browserWebGpu: false,
    description: "Flow-matching diffusion TTS for high-fidelity 5-10s zero-shot voice cloning",
  },
  {
    id: "fish_s1_multilingual",
    name: "Fish Speech S1",
    lang: "tr",
    locale: "tr-TR",
    languageName: "Multilingual",
    gender: "neutral",
    backend: "f5",
    sampleRate: 24000,
    modelId: "fishaudio/openaudio-s1-mini",
    license: "Apache-2.0",
    browserWebGpu: false,
    description: "Multilingual expressive neural speech & cloning supporting Turkish, English, Japanese, and European languages",
  },
  {
    id: "ahenk_tr",
    name: "Ahenk VoxCPM2 Turkish",
    lang: "tr",
    locale: "tr-TR",
    languageName: "Turkish",
    gender: "female",
    backend: "ahenk",
    sampleRate: 24000,
    modelId: "ozgurguler/ahenk-turkish-tts",
    license: "Apache-2.0",
    browserWebGpu: false,
    description: "Turkish-specialized 2B VoxCPM2 model with 6 emotions, laughter, and natural soru tonlaması",
  },
  {
    id: "qwen3_multilingual",
    name: "Qwen3 Multilingual",
    lang: "en",
    locale: "en-US",
    languageName: "English (US)",
    gender: "neutral",
    backend: "qwen3",
    sampleRate: 24000,
    modelId: "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice",
    license: "Apache-2.0",
    browserWebGpu: false,
    description: "Human-grade multilingual voice acting with ~100ms streaming and 3s voice cloning",
  },
  {
    id: "chatterbox_en",
    name: "Chatterbox English",
    lang: "en",
    locale: "en-US",
    languageName: "English (US)",
    gender: "neutral",
    backend: "chatterbox",
    sampleRate: 24000,
    modelId: "ResembleAI/chatterbox-multilingual",
    license: "MIT",
    browserWebGpu: false,
    description: "Highly expressive conversational English with emotion exaggeration and zero-shot cloning",
  },

  // ---- Turkish Lightweight ONNX (Browser WASM & Local CPU) ----
  {
    ...piperVoice("tr_fahrettin", "Fahrettin", "tr", "tr-TR", "Turkish", "male", "tr_TR-fahrettin-medium", "Warm native Turkish ONNX voice (runs in Browser WASM & CPU)"),
    browserWebGpu: true,
  },
  {
    ...piperVoice("tr_dfki", "DFKI Broadcast", "tr", "tr-TR", "Turkish", "male", "tr_TR-dfki-medium", "Crisp broadcast Turkish ONNX voice (runs in Browser WASM & CPU)"),
    browserWebGpu: true,
  },
  {
    ...piperVoice("tr_fettah", "Fettah", "tr", "tr-TR", "Turkish", "male", "tr_TR-fettah-medium", "Clear documentary Turkish ONNX voice (runs in Browser WASM & CPU)"),
    browserWebGpu: true,
  },
  {
    id: "tf_nisan",
    name: "Nisan",
    lang: "tr",
    locale: "tr-TR",
    languageName: "Turkish",
    gender: "female",
    backend: "openai",
    sampleRate: 24000,
    modelId: "duxx/kikiri_turkish_nisanONNX",
    license: "Apache-2.0",
    browserWebGpu: false,
    description: "Expressive Turkish female neural voice (Kikiri / OpenAI-compat endpoint)",
  },

  // ---- English (US) — Kokoro-82M ----
  kokoroVoice("af_heart", "Heart", "en", "en-US", "English (US)", "female", "Expressive, warm flagship narrator"),
  kokoroVoice("af_bella", "Bella", "en", "en-US", "English (US)", "female", "Conversational, clear storytelling voice"),
  kokoroVoice("af_nicole", "Nicole", "en", "en-US", "English (US)", "female", "Intimate, soft-spoken studio voice"),
  kokoroVoice("af_nova", "Nova", "en", "en-US", "English (US)", "female", "Bright, balanced assistant voice"),
  kokoroVoice("af_sarah", "Sarah", "en", "en-US", "English (US)", "female", "Calm, articulate editorial voice"),
  kokoroVoice("af_sky", "Sky", "en", "en-US", "English (US)", "female", "Airy, upbeat dialogue voice"),
  kokoroVoice("af_alloy", "Alloy", "en", "en-US", "English (US)", "female", "Neutral, crisp studio voice"),
  kokoroVoice("af_aoede", "Aoede", "en", "en-US", "English (US)", "female", "Lyrical, composed audiobook voice"),
  kokoroVoice("af_jessica", "Jessica", "en", "en-US", "English (US)", "female", "Direct, lively podcast voice"),
  kokoroVoice("af_kore", "Kore", "en", "en-US", "English (US)", "female", "Measured, poised technical voice"),
  kokoroVoice("af_river", "River", "en", "en-US", "English (US)", "female", "Relaxed, natural conversational tone"),
  kokoroVoice("am_michael", "Michael", "en", "en-US", "English (US)", "male", "Grounded, authoritative narrator"),
  kokoroVoice("am_fenrir", "Fenrir", "en", "en-US", "English (US)", "male", "Deep, resonant documentary voice"),
  kokoroVoice("am_adam", "Adam", "en", "en-US", "English (US)", "male", "Smooth, even broadcast voice"),
  kokoroVoice("am_echo", "Echo", "en", "en-US", "English (US)", "male", "Warm mid-range dialogue voice"),
  kokoroVoice("am_eric", "Eric", "en", "en-US", "English (US)", "male", "Friendly, modern explainer voice"),
  kokoroVoice("am_liam", "Liam", "en", "en-US", "English (US)", "male", "Crisp, youthful studio voice"),
  kokoroVoice("am_onyx", "Onyx", "en", "en-US", "English (US)", "male", "Low, cinematic baritone"),
  kokoroVoice("am_puck", "Puck", "en", "en-US", "English (US)", "male", "Energetic, expressive character voice"),
  kokoroVoice("am_santa", "Santa", "en", "en-US", "English (US)", "male", "Jovial, rich storytelling voice"),

  // ---- English (UK) — Kokoro-82M ----
  kokoroVoice("bf_emma", "Emma", "en", "en-GB", "English (UK)", "female", "Refined British studio narrator"),
  kokoroVoice("bf_alice", "Alice", "en", "en-GB", "English (UK)", "female", "Bright, articulate British voice"),
  kokoroVoice("bf_isabella", "Isabella", "en", "en-GB", "English (UK)", "female", "Warm, composed documentary voice"),
  kokoroVoice("bf_lily", "Lily", "en", "en-GB", "English (UK)", "female", "Gentle British audiobook voice"),
  kokoroVoice("bm_george", "George", "en", "en-GB", "English (UK)", "male", "Classic British radio anchor"),
  kokoroVoice("bm_fable", "Fable", "en", "en-GB", "English (UK)", "male", "Expressive British storyteller"),
  kokoroVoice("bm_daniel", "Daniel", "en", "en-GB", "English (UK)", "male", "Clear British technical voice"),
  kokoroVoice("bm_lewis", "Lewis", "en", "en-GB", "English (UK)", "male", "Deep British editorial narrator"),

  // ---- Spanish — Kokoro-82M ----
  kokoroVoice("ef_dora", "Dora", "es", "es-ES", "Spanish", "female", "Natural Spanish studio narrator"),
  kokoroVoice("em_alex", "Alex", "es", "es-ES", "Spanish", "male", "Clear Spanish conversational voice"),
  kokoroVoice("em_santa", "Santa (ES)", "es", "es-ES", "Spanish", "male", "Warm Spanish storyteller"),

  // ---- French — Kokoro-82M ----
  kokoroVoice("ff_siwis", "Siwis", "fr", "fr-FR", "French", "female", "Crisp, natural French studio voice"),

  // ---- Italian — Kokoro-82M ----
  kokoroVoice("if_sara", "Sara", "it", "it-IT", "Italian", "female", "Warm, expressive Italian narrator"),
  kokoroVoice("im_nicola", "Nicola", "it", "it-IT", "Italian", "male", "Clear Italian broadcast voice"),

  // ---- Portuguese (BR) — Kokoro-82M ----
  kokoroVoice("pf_dora", "Dora (PT)", "pt", "pt-BR", "Portuguese (BR)", "female", "Natural Brazilian Portuguese narrator"),
  kokoroVoice("pm_alex", "Alex (PT)", "pt", "pt-BR", "Portuguese (BR)", "male", "Warm Brazilian Portuguese voice"),
  kokoroVoice("pm_santa", "Santa (PT)", "pt", "pt-BR", "Portuguese (BR)", "male", "Deep Brazilian storytelling voice"),

  // ---- Japanese — Kokoro-82M ----
  kokoroVoice("jf_alpha", "Alpha", "ja", "ja-JP", "Japanese", "female", "Natural Japanese studio narrator"),
  kokoroVoice("jf_gongitsune", "Gongitsune", "ja", "ja-JP", "Japanese", "female", "Expressive Japanese audiobook voice"),
  kokoroVoice("jf_nezumi", "Nezumi", "ja", "ja-JP", "Japanese", "female", "Soft Japanese conversational voice"),
  kokoroVoice("jf_tebukuro", "Tebukuro", "ja", "ja-JP", "Japanese", "female", "Warm Japanese narrative voice"),
  kokoroVoice("jm_kumo", "Kumo", "ja", "ja-JP", "Japanese", "male", "Calm Japanese male narrator"),

  // ---- Mandarin Chinese — Kokoro-82M ----
  kokoroVoice("zf_xiaoxiao", "Xiaoxiao", "zh", "zh-CN", "Chinese (Mandarin)", "female", "Clear Mandarin studio voice"),
  kokoroVoice("zf_xiaobei", "Xiaobei", "zh", "zh-CN", "Chinese (Mandarin)", "female", "Warm Mandarin narrator"),
  kokoroVoice("zf_xiaoni", "Xiaoni", "zh", "zh-CN", "Chinese (Mandarin)", "female", "Natural Mandarin dialogue voice"),
  kokoroVoice("zf_xiaoyi", "Xiaoyi", "zh", "zh-CN", "Chinese (Mandarin)", "female", "Calm Mandarin explainer voice"),
  kokoroVoice("zm_yunxi", "Yunxi", "zh", "zh-CN", "Chinese (Mandarin)", "male", "Balanced Mandarin male narrator"),
  kokoroVoice("zm_yunjian", "Yunjian", "zh", "zh-CN", "Chinese (Mandarin)", "male", "Broadcast Mandarin baritone"),
  kokoroVoice("zm_yunxia", "Yunxia", "zh", "zh-CN", "Chinese (Mandarin)", "male", "Lively Mandarin voice"),
  kokoroVoice("zm_yunyang", "Yunyang", "zh", "zh-CN", "Chinese (Mandarin)", "male", "News-style Mandarin narrator"),

  // ---- Hindi — Kokoro-82M ----
  kokoroVoice("hf_alpha", "Alpha (HI)", "hi", "hi-IN", "Hindi", "female", "Natural Hindi studio voice"),
  kokoroVoice("hf_beta", "Beta (HI)", "hi", "hi-IN", "Hindi", "female", "Warm Hindi conversational narrator"),
  kokoroVoice("hm_omega", "Omega", "hi", "hi-IN", "Hindi", "male", "Clear Hindi broadcast voice"),
  kokoroVoice("hm_psi", "Psi", "hi", "hi-IN", "Hindi", "male", "Grounded Hindi male narrator"),

  // ---- Global Piper ONNX Languages ----
  piperVoice("de_thorsten", "Thorsten", "de", "de-DE", "German", "male", "de_DE-thorsten-high", "Studio-grade German male narrator"),
  piperVoice("de_eva", "Eva", "de", "de-DE", "German", "female", "de_DE-eva_k-x_low", "Clear German female voice", 16000),
  piperVoice("ar_kareem", "Kareem", "ar", "ar-JO", "Arabic", "male", "ar_JO-kareem-medium", "Clear Modern Standard Arabic voice"),
  piperVoice("ru_irina", "Irina", "ru", "ru-RU", "Russian", "female", "ru_RU-irina-medium", "Natural Russian female narrator"),
  piperVoice("ru_dmitri", "Dmitri", "ru", "ru-RU", "Russian", "male", "ru_RU-dmitri-medium", "Grounded Russian male narrator"),
  piperVoice("pl_gosia", "Gosia", "pl", "pl-PL", "Polish", "female", "pl_PL-gosia-medium", "Warm Polish studio narrator"),
  piperVoice("nl_nathalie", "Nathalie", "nl", "nl-BE", "Dutch", "female", "nl_BE-nathalie-medium", "Natural Dutch female voice"),
  piperVoice("uk_lada", "Lada", "uk", "uk-UA", "Ukrainian", "female", "uk_UA-lada-x_low", "Clear Ukrainian narrator", 16000),
  piperVoice("sv_lisa", "Lisa", "sv", "sv-SE", "Swedish", "female", "sv_SE-lisa-medium", "Warm Swedish narrator"),
  piperVoice("vi_vais1000", "VAIS", "vi", "vi-VN", "Vietnamese", "female", "vi_VN-vais1000-medium", "Natural Vietnamese narrator"),
  piperVoice("fa_amir", "Amir", "fa", "fa-IR", "Persian", "male", "fa_IR-amir-medium", "Clear Persian studio narrator"),
  piperVoice("el_rapunzelina", "Rapunzelina", "el", "el-GR", "Greek", "female", "el_GR-rapunzelina-low", "Natural Greek female voice", 16000),
];

/** OpenAI TTS API voice aliases mapped to open-weight studio voices for drop-in compatibility. */
export const OPENAI_VOICE_ALIASES: Readonly<Record<string, string>> = {
  alloy: "af_alloy",
  ash: "am_michael",
  coral: "af_bella",
  echo: "am_echo",
  fable: "bm_fable",
  nova: "af_nova",
  onyx: "am_onyx",
  sage: "bf_emma",
  shimmer: "af_heart",
};

const DEFAULT_VOICE_BY_LANG: Readonly<Record<string, string>> = {
  tr: "tr_fahrettin",
  en: "af_heart",
  es: "ef_dora",
  fr: "ff_siwis",
  it: "if_sara",
  pt: "pf_dora",
  ja: "jf_alpha",
  zh: "zf_xiaoxiao",
  hi: "hf_alpha",
  de: "de_thorsten",
  ar: "ar_kareem",
  ru: "ru_irina",
  pl: "pl_gosia",
  nl: "nl_nathalie",
  uk: "uk_lada",
  sv: "sv_lisa",
  vi: "vi_vais1000",
  fa: "fa_amir",
  el: "el_rapunzelina",
};

/**
 * Drop-in compatibility map for official ElevenLabs voice IDs and voice names,
 * enabling zero-code-change migration from ElevenLabs SDKs to local VoxLoom.
 */
export const ELEVENLABS_VOICE_ALIASES: Readonly<Record<string, string>> = {
  "21m00tcm4tlvdq8ikwam": "af_heart", // Rachel
  rachel: "af_heart",
  "exavitqu4vr4xnsdxmal": "af_bella", // Bella
  bella: "af_bella",
  "erxwobayin019pkysvjv": "am_michael", // Antoni
  antoni: "am_michael",
  "mf3mgyeycl7xywbv9v6o": "bf_emma", // Elli
  elli: "bf_emma",
  "txgeqnhwrfwftfgw9xjx": "bm_george", // Josh
  josh: "bm_george",
  "pninz6obpgdqgcfmajgb": "am_adam", // Adam
  adam: "am_adam",
  "vr6aewltigwg4xsoukag": "am_adam", // Arnold
  arnold: "am_adam",
  "aznzlk1xvdvuebnxmlld": "af_sky", // Domi
  domi: "af_sky",
  "yoz06amxzjj28mfd3poq": "am_michael", // Sam
  sam: "am_michael",
  "jbfqnchbsd6rmkjvdrz": "bm_george", // George
  george: "bm_george",
};

function mapAlias(id: string): string {
  const key = id.toLowerCase();
  return OPENAI_VOICE_ALIASES[key] ?? ELEVENLABS_VOICE_ALIASES[key] ?? id;
}

const VOICE_MAP = new Map<string, VoiceSpec>(VOICE_CATALOG.map((v) => [v.id, v]));

/**
 * Parses a blended voice expression like `"af_heart:0.65+af_bella:0.35"` or
 * `"af_heart+af_bella"` into normalized weights summing to 1.0.
 */
export function parseVoiceBlend(spec: string): VoiceBlendComponent[] {
  const parts = spec
    .split("+")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return [];

  const parsed = parts.map((part) => {
    const [rawId, rawWeight] = part.split(":");
    const id = (rawId ?? "").trim();
    const mappedId = mapAlias(id);
    const weight = rawWeight !== undefined ? Number.parseFloat(rawWeight) : 1;
    return {
      voiceId: mappedId,
      weight: Number.isFinite(weight) && weight > 0 ? weight : 1,
    };
  });

  const total = parsed.reduce((acc, p) => acc + p.weight, 0);
  if (total <= 0) return [];
  return parsed.map((p) => ({
    voiceId: p.voiceId,
    weight: Number((p.weight / total).toFixed(4)),
  }));
}

export function getVoice(voiceId: string): VoiceSpec | undefined {
  const mapped = mapAlias(voiceId);
  return VOICE_MAP.get(mapped);
}

/**
 * Resolves a requested voice ID, OpenAI alias, or language code to a concrete
 * voice ID and optional catalog entry.
 */
export function resolveVoice(
  voiceOrAlias: string | undefined,
  lang: string,
): { readonly voiceId: string; readonly spec?: VoiceSpec; readonly blend?: readonly VoiceBlendComponent[] } {
  const normalizedLang = lang.toLowerCase().split("-")[0] ?? "en";

  if (!voiceOrAlias || voiceOrAlias === "auto") {
    const defaultId = DEFAULT_VOICE_BY_LANG[normalizedLang] ?? "af_heart";
    return { voiceId: defaultId, spec: VOICE_MAP.get(defaultId) };
  }

  if (voiceOrAlias.includes("+")) {
    const blend = parseVoiceBlend(voiceOrAlias);
    const primary = blend[0]?.voiceId ?? "af_heart";
    return { voiceId: voiceOrAlias, spec: VOICE_MAP.get(primary), blend };
  }

  const mapped = mapAlias(voiceOrAlias);
  return { voiceId: mapped, spec: VOICE_MAP.get(mapped) };
}

export interface ListVoicesFilter {
  readonly lang?: string;
  readonly backend?: BackendId;
  readonly gender?: VoiceGender;
  readonly browserWebGpu?: boolean;
}

export function listVoices(filter: ListVoicesFilter = {}): readonly VoiceSpec[] {
  return VOICE_CATALOG.filter((v) => {
    if (filter.lang) {
      const target = filter.lang.toLowerCase();
      if (v.lang !== target && v.locale.toLowerCase() !== target) return false;
    }
    if (filter.backend && v.backend !== filter.backend) return false;
    if (filter.gender && v.gender !== filter.gender) return false;
    if (filter.browserWebGpu !== undefined && Boolean(v.browserWebGpu) !== filter.browserWebGpu) {
      return false;
    }
    return true;
  });
}
