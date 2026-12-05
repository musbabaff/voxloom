import type { EnvironmentPreset, MasteringProfile } from "./types.js";

export interface VoiceRecipe {
  readonly id: string;
  readonly title: string;
  readonly category: "turkish" | "english" | "creative" | "broadcast" | "global";
  readonly voice: string;
  readonly blend?: string;
  readonly lang: string;
  readonly profile: MasteringProfile;
  readonly environment: EnvironmentPreset;
  readonly speed: number;
  readonly autoProsody: boolean;
  readonly description: string;
  readonly sampleText: string;
}

/**
 * 15 curated studio voice recipes — shareable via URL query params
 * (`studio.html?recipe=<id>` or `?voice=...&blend=...&profile=...&env=...&rate=...`).
 */
export const VOICE_RECIPES: readonly VoiceRecipe[] = [
  {
    id: "gece-radyosu-tr",
    title: "Gece Radyosu (TR)",
    category: "turkish",
    voice: "tr_fahrettin",
    lang: "tr",
    profile: "intimate",
    environment: "radio",
    speed: 0.94,
    autoProsody: true,
    description: "Warm late-night FM close-mic Turkish host with velvety lows and relaxed pacing.",
    sampleText: "İyi geceler... [breath] Saat 23:45, şehrin ışıkları kısılırken stüdyoda yine birlikteyiz.",
  },
  {
    id: "turkce-belgesel",
    title: "Türkçe Belgesel",
    category: "turkish",
    voice: "tr_dfki",
    lang: "tr",
    profile: "warm",
    environment: "booth",
    speed: 0.96,
    autoProsody: true,
    description: "Crisp documentary Turkish narrator tuned for long-form history and science scripts.",
    sampleText: "1995'te başlayan bu yolculuk, bugün dünyanın dört bir yanında milyonlarca insana ulaşıyor.",
  },
  {
    id: "haber-spikeri-tr",
    title: "Haber Spikeri (TR)",
    category: "broadcast",
    voice: "tr_dfki",
    lang: "tr",
    profile: "broadcast",
    environment: "radio",
    speed: 1.04,
    autoProsody: false,
    description: "Punchy broadcast news anchor with tight -16 LUFS compression and bright articulation.",
    sampleText: "Saat 19:00 ana haber bültenine hoş geldiniz. TCMB raporu %85 oranında hızlanma öngörüyor.",
  },
  {
    id: "masal-anlatici-tr",
    title: "Masal & Sesli Kitap",
    category: "turkish",
    voice: "tr_fahrettin",
    lang: "tr",
    profile: "intimate",
    environment: "booth",
    speed: 0.92,
    autoProsody: true,
    description: "Gentle storytelling Turkish warmth with organic breath spacing and zero harsh sibilance.",
    sampleText: "Bir zamanlar, sisli dağların ardında kimsenin bilmediği eski bir saat kulesi varmış...",
  },
  {
    id: "shorts-viral-tr",
    title: "Shorts / Reels Hook (TR)",
    category: "turkish",
    voice: "tr_dfki",
    lang: "tr",
    profile: "broadcast",
    environment: "booth",
    speed: 1.08,
    autoProsody: true,
    description: "High-retention vertical video narrator optimized for phone speakers and fast pacing.",
    sampleText: "Dur! [pause 200ms] Hala yapay ses API'lerine ayda yüzlerce dolar mı ödüyorsun?",
  },
  {
    id: "late-night-fm",
    title: "Late Night FM Radio",
    category: "broadcast",
    voice: "am_michael",
    blend: "am_michael:0.70+bm_george:0.30",
    lang: "en",
    profile: "intimate",
    environment: "radio",
    speed: 0.94,
    autoProsody: true,
    description: "Rich baritone FM broadcast voice with warm low-end proximity and analog glue.",
    sampleText: "You're tuned into midnight frequencies. [breath] Let's slow down and listen closely.",
  },
  {
    id: "bbc-documentary",
    title: "British Documentary",
    category: "english",
    voice: "bf_emma",
    blend: "bf_emma:0.65+bm_george:0.35",
    lang: "en",
    profile: "warm",
    environment: "booth",
    speed: 0.96,
    autoProsody: true,
    description: "Articulate British studio narration balanced for essays, science, and audiobooks.",
    sampleText: "Beneath the surface of the Atlantic, sound travels nearly five times faster than in air.",
  },
  {
    id: "tech-podcast-host",
    title: "Tech Podcast Host",
    category: "english",
    voice: "af_heart",
    blend: "af_heart:0.72+af_bella:0.28",
    lang: "en",
    profile: "warm",
    environment: "booth",
    speed: 1.02,
    autoProsody: true,
    description: "Natural conversational flagship US host with studio de-essing and room presence.",
    sampleText: "Welcome back! Today we benchmarked open-weight speech engines running locally at $0/mo.",
  },
  {
    id: "asmr-whisper",
    title: "ASMR Close Whisper",
    category: "creative",
    voice: "af_bella",
    lang: "en",
    profile: "intimate",
    environment: "asmr",
    speed: 0.88,
    autoProsody: true,
    description: "Ultra-close airy microphone proximity with delicate top-end sparkle and soft dynamics.",
    sampleText: "[whisper] Take a slow breath in... [breath] everything is calm, quiet, and unhurried. [/whisper]",
  },
  {
    id: "radio-dispatch",
    title: "Walkie-Talkie / Telephone",
    category: "creative",
    voice: "am_michael",
    lang: "en",
    profile: "broadcast",
    environment: "telephone",
    speed: 1.05,
    autoProsody: false,
    description: "Authentic 300-3400 Hz narrowband telephony filter for games, drama, and dispatch lines.",
    sampleText: "Control to Alpha Seven: carrier signal locked at 14:30. Proceed to sector four.",
  },
  {
    id: "conference-keynote",
    title: "Keynote Auditorium",
    category: "broadcast",
    voice: "bm_george",
    lang: "en",
    profile: "broadcast",
    environment: "hall",
    speed: 0.98,
    autoProsody: true,
    description: "Commanding stage voice with subtle acoustic conference-hall early reflections.",
    sampleText: "Good morning everyone. Today we are open-sourcing our entire acoustic mastering stack.",
  },
  {
    id: "game-npc-forge",
    title: "Game NPC / Trailer",
    category: "creative",
    voice: "bm_george",
    blend: "bm_george:0.60+am_michael:0.40",
    lang: "en",
    profile: "intimate",
    environment: "hall",
    speed: 0.9,
    autoProsody: true,
    description: "Deep dramatic narrator suited for RPG dialogue, bosses, and viseme lip-sync export.",
    sampleText: "The iron remembers every strike. [pause 320ms] Step forward, traveler, and claim your blade.",
  },
  {
    id: "azerbaycan-xeber",
    title: "Azərbaycan Studiyası (AZ)",
    category: "global",
    voice: "tr_fahrettin",
    lang: "az",
    profile: "warm",
    environment: "booth",
    speed: 0.98,
    autoProsody: true,
    description: "Azerbaijani spoken-number & currency normalizer paired with warm studio mastering.",
    sampleText: "Salam! Saat 14:30-da 150 ₼ məbləğində yeni açıq mənbəli səs yeniləməsi yayımlandı.",
  },
  {
    id: "deutsch-horbuch",
    title: "Deutsch Hörbuch (DE)",
    category: "global",
    voice: "de_thorsten",
    lang: "de",
    profile: "warm",
    environment: "booth",
    speed: 0.96,
    autoProsody: true,
    description: "Balanced German audiobook mastering with full German number, Euro, and clock expansion.",
    sampleText: "Um 14:30 begann die Übertragung mit €42,50 Einsparung und 100% lokaler Verarbeitung.",
  },
  {
    id: "podcast-espanol",
    title: "Podcast en Español (ES)",
    category: "global",
    voice: "ef_dora",
    lang: "es",
    profile: "warm",
    environment: "radio",
    speed: 1.0,
    autoProsody: true,
    description: "Warm Castilian Spanish WebGPU studio voice tuned for news and podcasts.",
    sampleText: "Hola a todos. A las 19:30 analizamos cómo la síntesis abierta supera a las voces robóticas.",
  },
];

export function getVoiceRecipe(id: string): VoiceRecipe | undefined {
  return VOICE_RECIPES.find((r) => r.id === id);
}

/** Encodes a recipe or custom studio dial configuration into a shareable query string. */
export function encodeRecipeQuery(params: {
  readonly recipe?: string;
  readonly voice?: string;
  readonly blend?: string;
  readonly profile?: MasteringProfile;
  readonly env?: EnvironmentPreset;
  readonly rate?: number;
  readonly autoProsody?: boolean;
}): string {
  const qs = new URLSearchParams();
  if (params.recipe) qs.set("recipe", params.recipe);
  if (params.voice) qs.set("voice", params.voice);
  if (params.blend) qs.set("blend", params.blend);
  if (params.profile) qs.set("profile", params.profile);
  if (params.env && params.env !== "none") qs.set("env", params.env);
  if (typeof params.rate === "number" && params.rate !== 1) qs.set("rate", params.rate.toFixed(2));
  if (params.autoProsody) qs.set("prosody", "1");
  return qs.toString();
}

/** Parses a shareable studio URL query string back into recipe parameters. */
export function parseRecipeQuery(search: string): {
  readonly recipe?: VoiceRecipe;
  readonly voice?: string;
  readonly blend?: string;
  readonly profile?: MasteringProfile;
  readonly env?: EnvironmentPreset;
  readonly rate?: number;
  readonly autoProsody?: boolean;
} {
  const qs = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const recipeId = qs.get("recipe");
  const recipe = recipeId ? getVoiceRecipe(recipeId) : undefined;
  const rateRaw = qs.get("rate");
  const rate = rateRaw !== null && Number.isFinite(Number(rateRaw)) ? Number(rateRaw) : recipe?.speed;
  return {
    recipe,
    voice: qs.get("voice") ?? recipe?.voice,
    blend: qs.get("blend") ?? recipe?.blend,
    profile: (qs.get("profile") as MasteringProfile | null) ?? recipe?.profile,
    env: (qs.get("env") as EnvironmentPreset | null) ?? recipe?.environment,
    rate,
    autoProsody: qs.get("prosody") === "1" ? true : recipe?.autoProsody,
  };
}
