/**
 * Pure-TypeScript Turkish IPA & Morphological Stress Phonemizer (G2P).
 *
 * Powers two next-generation open-weight Turkish neural engines without external
 * native dependencies:
 * - `erkint/zerre-tts` (8.5 MB Apache-2.0 24 kHz ONNX, 62 IPA symbols + stress tensor)
 * - `duxx/kikiri_turkish_nisanONNX` (24 kHz Turkish Kokoro-82M StyleTTS2 ONNX)
 */

export const ZERRE_SYMBOLS: readonly string[] = [
  "<pad>", "<bos>", "<eos>", "<sp>", "<unk>",
  ",", ".", "?", "!", ";", ":", "\"", "'", "(", ")", "—", "…",
  "p", "b", "t", "d", "c", "ɟ", "k", "g", "f", "v", "s", "z",
  "ʃ", "ʒ", "h", "m", "n", "ɲ", "ŋ", "l", "ɫ", "ɾ", "r", "j", "w",
  "tʃ", "dʒ",
  "a", "e", "i", "o", "u", "y", "ø", "œ", "ɯ",
  "aː", "eː", "iː", "oː", "uː", "yː", "øː", "œː", "ɯː",
];

const VOWEL_SET = new Set(["a", "e", "i", "o", "u", "y", "ø", "œ", "ɯ"]);
const BACK_VOWELS = new Set(["a", "ı", "o", "u"]);
const FRONT_VOWELS = new Set(["e", "i", "ö", "ü"]);

const BASE_TR_IPA: Readonly<Record<string, string>> = {
  a: "a", â: "aː", b: "b", c: "dʒ", ç: "tʃ", d: "d", e: "e", f: "f",
  g: "g", h: "h", ı: "ɯ", i: "i", î: "iː", j: "ʒ", k: "k", l: "l",
  m: "m", n: "n", o: "o", ö: "œ", p: "p", r: "ɾ", s: "s", ş: "ʃ",
  t: "t", u: "u", û: "uː", ü: "y", v: "v", y: "j", z: "z",
  w: "v", q: "k", x: "ks",
};

/**
 * Common Turkish words with non-final (initial or penultimate) lexical stress.
 * Value = 0-based vowel syllable index carrying primary stress.
 * Correcting non-final stress noticeably improves natural Turkish intonation
 * over naive word-final stress heuristics.
 */
const TR_IRREGULAR_STRESS: Readonly<Record<string, number>> = {
  // Interrogatives & discourse adverbs (initial stress)
  nasıl: 0, neden: 0, niçin: 0, niye: 0, nerede: 0, nereye: 0, nereden: 0,
  hangi: 0, hangisi: 0, acaba: 0, belki: 0, şimdi: 0, hemen: 0, artık: 0,
  zaten: 0, sadece: 0, yalnızca: 0, yalnız: 0, bütün: 0, sonra: 0, önce: 0,
  ancak: 0, fakat: 0, ama: 0, çünkü: 0, sanki: 0, yoksa: 0, hatta: 0,
  henüz: 0, tekrar: 0, yeniden: 0, beraber: 1, birlikte: 1, elbette: 1,
  gerçekten: 0, özellikle: 1, mutlaka: 0, kesinlikle: 1, yaklaşık: 0,
  // Place names (Sezer stress rule)
  türkiye: 0, istanbul: 1, ankara: 0, izmir: 0, antalya: 1, adana: 1,
  bursa: 0, konya: 0, kayseri: 0, trabzon: 0, samsun: 0, mersin: 0,
  eskişehir: 1, gaziantep: 2, diyarbakır: 2, avrupa: 1, asya: 0, amerika: 1,
  almanya: 1, fransa: 1, ingiltere: 2, azerbaycan: 2, bakü: 0,
  // Common unaccented clitics & particles (stress = -1 -> unstressed)
  de: -1, da: -1, ki: -1, mı: -1, mi: -1, mu: -1, mü: -1,
  mısın: -1, misin: -1, musun: -1, müsün: -1,
  mıyım: -1, miyim: -1, muyum: -1, müyüm: -1,
  mıdır: -1, midir: -1, mudur: -1, müdür: -1,
  ve: -1, ile: -1, veya: -1, ya: -1,
};

/** Turkish pre-stressing suffixes that push word stress onto the syllable immediately before them. */
const TR_PRESTRESS_SUFFIXES = [
  "miyorum", "mıyorum", "muyorum", "müyorum",
  "miyorsun", "mıyorsun", "muyorsun", "müyorsun",
  "miyor", "mıyor", "muyor", "müyor",
  "medim", "madım", "medin", "madın", "medi", "madı",
  "medik", "madık", "mediler", "madılar",
  "meyecek", "mayacak", "mez", "maz",
  "meden", "madan", "meksizin", "maksızın",
  "ken", "iken", "cesine", "casına",
  "leyin", "dır", "dir", "dur", "dür", "tır", "tir", "tur", "tür",
];

export interface ZerrePhonemeResult {
  readonly ids: readonly number[];
  readonly stress: readonly number[];
  readonly symbols: readonly string[];
}

function isVowelPhone(phone: string): boolean {
  return VOWEL_SET.has(phone.replace("ː", ""));
}

/**
 * Converts a single lowercase Turkish word into IPA phonemes and per-phoneme
 * morphological stress flags (`0` or `1`) compatible with Zerre-TTS.
 */
export function phonemizeTurkishWord(rawWord: string): {
  readonly phones: string[];
  readonly stress: number[];
} {
  const word = rawWord.toLocaleLowerCase("tr-TR").replace(/['’]/g, "");
  const phones: string[] = [];
  const stress: number[] = [];

  for (let i = 0; i < word.length; i++) {
    const ch = word[i] ?? "";
    if (ch === "ğ") {
      // Soft-g lengthens the preceding vowel in modern Istanbul Turkish
      if (phones.length > 0 && isVowelPhone(phones[phones.length - 1] ?? "")) {
        const prev = phones[phones.length - 1]!;
        if (!prev.endsWith("ː")) phones[phones.length - 1] = `${prev}ː`;
      }
      continue;
    }

    const mapped = BASE_TR_IPA[ch];
    if (!mapped) continue;

    if (ch === "x") {
      phones.push("k", "s");
      stress.push(0, 0);
      continue;
    }

    const prev = word[i - 1] ?? "";
    const next = word[i + 1] ?? "";
    const frontCtx = FRONT_VOWELS.has(next) || (i === word.length - 1 && FRONT_VOWELS.has(prev));
    const backCtx = BACK_VOWELS.has(prev) || BACK_VOWELS.has(next);

    let phone = mapped;
    if (ch === "k" && frontCtx) phone = "c";
    else if (ch === "g" && frontCtx) phone = "ɟ";
    else if (ch === "l" && backCtx && !FRONT_VOWELS.has(next)) phone = "ɫ";
    else if (ch === "n" && (next === "k" || next === "g")) phone = "ŋ";

    phones.push(phone);
    stress.push(0);
  }

  // Locate vowel indices for stress placement
  const vowelPositions: number[] = [];
  for (let i = 0; i < phones.length; i++) {
    if (isVowelPhone(phones[i] ?? "")) vowelPositions.push(i);
  }

  if (vowelPositions.length > 0) {
    let targetSyllable = vowelPositions.length - 1; // Default Turkish word-final stress

    if (word in TR_IRREGULAR_STRESS) {
      targetSyllable = TR_IRREGULAR_STRESS[word]!;
    } else if (vowelPositions.length >= 2) {
      // Check pre-stressing suffixes (negation, -ken, copula -dır/dir, etc.)
      for (const suffix of TR_PRESTRESS_SUFFIXES) {
        if (word.length > suffix.length + 1 && word.endsWith(suffix)) {
          const stem = word.slice(0, word.length - suffix.length);
          const stemVowels = (stem.match(/[aeıioöuüâîû]/g) ?? []).length;
          if (stemVowels >= 1) {
            targetSyllable = Math.min(vowelPositions.length - 1, stemVowels - 1);
            break;
          }
        }
      }
    }

    if (targetSyllable >= 0) {
      const clamped = Math.min(vowelPositions.length - 1, Math.max(0, targetSyllable));
      const phoneIdx = vowelPositions[clamped];
      if (phoneIdx !== undefined) stress[phoneIdx] = 1;
    }
  }

  return { phones, stress };
}

/**
 * Phonemizes normalized Turkish text into `erkint/zerre-tts` ONNX token IDs and
 * per-phoneme stress levels (`<bos> ... <eos>`).
 */
export function phonemizeTurkishForZerre(
  text: string,
  symbolTable: readonly string[] = ZERRE_SYMBOLS,
): ZerrePhonemeResult {
  const index = new Map(symbolTable.map((sym, idx) => [sym, idx]));
  const ids: number[] = [];
  const stress: number[] = [];

  const push = (sym: string, level: number): void => {
    const id = index.get(sym);
    if (id === undefined) return;
    ids.push(id);
    stress.push(level);
  };

  push("<bos>", 0);
  let lastWasWord = false;
  const tokens = text.match(/[\p{L}]+|[.,!?;:—…]/gu) ?? [];

  for (const tok of tokens) {
    if (/^[\p{L}]+$/u.test(tok)) {
      if (lastWasWord) push("<sp>", 0);
      const { phones, stress: levels } = phonemizeTurkishWord(tok);
      for (let i = 0; i < phones.length; i++) {
        push(phones[i]!, levels[i] ?? 0);
      }
      lastWasWord = true;
    } else {
      push(tok, 0);
      lastWasWord = false;
    }
  }

  push("<eos>", 0);
  return {
    ids,
    stress,
    symbols: ids.map((id) => symbolTable[id] ?? "<unk>"),
  };
}

/**
 * Phonemizes normalized Turkish text into IPA compatible with
 * `duxx/kikiri_turkish_nisanONNX` (Turkish Kokoro-82M StyleTTS2 ONNX):
 * maps `ɫ -> l`, `g -> ɡ`, `tʃ -> ʧ`, `dʒ -> ʤ`, and inserts Kokoro primary
 * stress marker `ˈ` before the stressed vowel.
 */
export function phonemizeTurkishForKokoro(text: string): string {
  const parts: string[] = [];
  const tokens = text.match(/[\p{L}]+|[.,!?;:—…"()]/gu) ?? [];

  for (const tok of tokens) {
    if (/^[\p{L}]+$/u.test(tok)) {
      const { phones, stress } = phonemizeTurkishWord(tok);
      let wordIpa = "";
      for (let i = 0; i < phones.length; i++) {
        let p = phones[i] ?? "";
        if (p === "ɫ") p = "l";
        else if (p === "g") p = "ɡ";
        else if (p === "tʃ") p = "ʧ";
        else if (p === "dʒ") p = "ʤ";
        else if (p === "œ") p = "ø";
        else if (p === "œː") p = "øː";
        if (stress[i] === 1) wordIpa += "ˈ";
        wordIpa += p;
      }
      if (parts.length > 0 && !/^[.,!?;:—…")]$/.test(tok)) {
        parts.push(" ");
      }
      parts.push(wordIpa);
    } else {
      parts.push(tok);
    }
  }

  return parts.join("").replace(/\s+/g, " ").trim();
}
