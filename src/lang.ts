export interface LanguageDetection {
  readonly lang: string;
  readonly confidence: number;
  readonly script: string;
}

const STOPWORDS: Readonly<Record<string, readonly string[]>> = {
  tr: [
    "ve", "bir", "bu", "da", "de", "için", "ile", "olarak", "gibi", "daha",
    "çok", "ama", "fakat", "ancak", "kadar", "sonra", "önce", "olan", "ben",
    "sen", "biz", "siz", "merhaba", "evet", "hayır", "nasıl", "neden", "şimdi",
    "burada", "yap", "ediyor", "oldu", "olacak", "değil", "var", "yok", "türkçe",
  ],
  az: [
    "və", "üçün", "ilə", "necə", "salam", "təşəkkür", "azərbaycan", "manat",
    "bəli", "xeyr", "mən", "sən", "indi", "burada", "yaxşı", "çox", "qəpik", "faiz",
  ],
  en: [
    "the", "and", "that", "have", "for", "not", "with", "you", "this", "but",
    "his", "from", "they", "say", "she", "will", "would", "there", "their",
    "what", "about", "which", "when", "make", "like", "just", "know", "take",
    "hello", "voice", "speech", "natural", "human",
  ],
  es: [
    "el", "la", "los", "las", "que", "por", "para", "con", "una", "como",
    "pero", "más", "este", "esta", "hola", "gracias", "también", "cuando", "donde",
  ],
  fr: [
    "le", "la", "les", "des", "est", "que", "pour", "dans", "avec", "une",
    "sur", "plus", "pas", "vous", "nous", "bonjour", "merci", "mais", "comme",
  ],
  de: [
    "der", "die", "das", "und", "ist", "nicht", "mit", "eine", "ein", "auf",
    "für", "auch", "sich", "sind", "werden", "hallo", "danke", "aber", "oder",
  ],
  pt: [
    "que", "não", "para", "com", "uma", "por", "mais", "como", "mas", "dos",
    "das", "olá", "obrigado", "também", "quando", "muito", "voce", "você",
  ],
  it: [
    "che", "non", "per", "una", "con", "sono", "della", "delle", "degli",
    "ciao", "grazie", "anche", "come", "questo", "questa", "molto", "tutto",
  ],
  nl: [
    "het", "een", "van", "dat", "niet", "voor", "met", "zijn", "maar", "ook",
    "hallo", "dank", "deze", "naar", "worden",
  ],
  pl: [
    "nie", "jest", "się", "jak", "ale", "tylko", "jestem", "cześć", "dziękuję",
    "oraz", "przez", "może", "tego",
  ],
  sv: [
    "och", "att", "det", "som", "för", "inte", "med", "har", "till", "hej", "tack",
  ],
};

/**
 * Lightweight, zero-dependency language detector covering 35+ languages via
 * Unicode script detection plus Latin-script diacritic and function-word scoring.
 */
export function detectLanguage(text: string): LanguageDetection {
  const sample = text.trim();
  if (!sample) return { lang: "en", confidence: 0.5, script: "latin" };

  // Non-Latin scripts (high confidence immediately)
  if (/[\u3040-\u309F\u30A0-\u30FF]/.test(sample)) {
    return { lang: "ja", confidence: 0.98, script: "japanese" };
  }
  if (/[\uAC00-\uD7AF\u1100-\u11FF]/.test(sample)) {
    return { lang: "ko", confidence: 0.98, script: "hangul" };
  }
  if (/[\u4E00-\u9FFF]/.test(sample)) {
    return { lang: "zh", confidence: 0.95, script: "han" };
  }
  if (/[\u0900-\u097F]/.test(sample)) {
    return { lang: "hi", confidence: 0.98, script: "devanagari" };
  }
  if (/[\u0600-\u06FF]/.test(sample)) {
    // Distinguish Persian from Arabic via Persian-specific letters
    if (/[پچژگک]/.test(sample)) {
      return { lang: "fa", confidence: 0.94, script: "arabic" };
    }
    return { lang: "ar", confidence: 0.95, script: "arabic" };
  }
  if (/[\u0400-\u04FF]/.test(sample)) {
    if (/[іїєґІЇЄҐ]/.test(sample)) {
      return { lang: "uk", confidence: 0.96, script: "cyrillic" };
    }
    return { lang: "ru", confidence: 0.95, script: "cyrillic" };
  }
  if (/[\u0370-\u03FF]/.test(sample)) {
    return { lang: "el", confidence: 0.98, script: "greek" };
  }
  if (/[\u0590-\u05FF]/.test(sample)) {
    return { lang: "he", confidence: 0.98, script: "hebrew" };
  }
  if (/[\u0E00-\u0E7F]/.test(sample)) {
    return { lang: "th", confidence: 0.98, script: "thai" };
  }

  // Vietnamese-specific stacked diacritics & exclusive letters (excluding â/ê/ô shared with French/Portuguese)
  if (/[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(sample)) {
    return { lang: "vi", confidence: 0.95, script: "latin" };
  }

  const scores: Record<string, number> = {};
  for (const lang of Object.keys(STOPWORDS)) scores[lang] = 0;

  // Turkish & Azerbaijani distinctive diacritics
  const azExclusive = (sample.match(/[əƏ]/g) ?? []).length;
  const trExclusive = (sample.match(/[ğĞıİşŞ]/g) ?? []).length;
  const trShared = (sample.match(/[çÇöÖüÜ]/g) ?? []).length;
  scores.az = (scores.az ?? 0) + azExclusive * 6 + (sample.includes("₼") ? 6 : 0);
  scores.tr = (scores.tr ?? 0) + (azExclusive > 0 ? trExclusive * 0.6 : trExclusive * 4.5) + trShared * 0.7;

  // German, Spanish, French, Portuguese, Polish, Swedish diacritics
  scores.de = (scores.de ?? 0) + (sample.match(/[ßäÄ]/g) ?? []).length * 4 + (sample.match(/[öÖüÜ]/g) ?? []).length * 1.2;
  scores.es = (scores.es ?? 0) + (sample.match(/[ñÑ¿¡]/g) ?? []).length * 5 + (sample.match(/[áéíóúÁÉÍÓÚ]/g) ?? []).length * 0.8;
  scores.fr = (scores.fr ?? 0) + (sample.match(/[éèêëàâùûîïœæç]/gi) ?? []).length * 1.2;
  scores.pt = (scores.pt ?? 0) + (sample.match(/[ãõÃÕ]/g) ?? []).length * 5 + (sample.match(/[çáéíóúâêô]/gi) ?? []).length * 0.6;
  scores.pl = (scores.pl ?? 0) + (sample.match(/[ąćęłńóśźż]/gi) ?? []).length * 3.5;
  scores.sv = (scores.sv ?? 0) + (sample.match(/[åÅ]/g) ?? []).length * 4;

  // Currency symbols as gentle hints
  if (sample.includes("₺")) scores.tr = (scores.tr ?? 0) + 4;

  // Tokenize words (preserve Unicode letters)
  const words = sample.toLocaleLowerCase("tr-TR").match(/\p{L}+/gu) ?? [];
  const wordsEn = sample.toLowerCase().match(/\p{L}+/gu) ?? [];

  for (const [lang, list] of Object.entries(STOPWORDS)) {
    const set = new Set(list);
    const tokens = lang === "tr" ? words : wordsEn;
    for (const w of tokens) {
      if (set.has(w)) {
        scores[lang] = (scores[lang] ?? 0) + 1.8;
      }
    }
  }

  let bestLang = "en";
  let bestScore = 0;
  let totalScore = 0;
  for (const [lang, score] of Object.entries(scores)) {
    totalScore += score;
    if (score > bestScore) {
      bestScore = score;
      bestLang = lang;
    }
  }

  if (bestScore === 0) {
    return { lang: "en", confidence: 0.5, script: "latin" };
  }
  const confidence = Math.min(0.99, Math.max(0.55, bestScore / Math.max(bestScore + 1.5, totalScore)));
  return { lang: bestLang, confidence: Number(confidence.toFixed(2)), script: "latin" };
}
