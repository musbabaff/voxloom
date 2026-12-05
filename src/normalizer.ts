import { detectLanguage } from "./lang.js";
import { applyPronunciationLexicon, getDefaultLexicon } from "./lexicon.js";
import type { NormalizeOptions, NormalizeResult } from "./types.js";

// ─── Turkish Number-to-Words ────────────────────────────────────────────────

const TR_ONES = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const TR_TENS = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];
const TR_SCALES = ["", "bin", "milyon", "milyar", "trilyon"];
const TR_MONTHS = [
  "", "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];

function trUnderThousand(n: number): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rem = n % 100;
  if (h === 1) parts.push("yüz");
  else if (h > 1) parts.push(`${TR_ONES[h]} yüz`);
  const t = Math.floor(rem / 10);
  const o = rem % 10;
  if (t > 0) parts.push(TR_TENS[t]!);
  if (o > 0) parts.push(TR_ONES[o]!);
  return parts.join(" ");
}

export function numberToTurkish(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (n === 0) return "sıfır";
  const neg = n < 0;
  const abs = Math.floor(Math.abs(n));
  if (abs === 0) return "sıfır";
  const groups: string[] = [];
  let rem = abs;
  let scaleIdx = 0;
  while (rem > 0 && scaleIdx < TR_SCALES.length) {
    const chunk = rem % 1000;
    if (chunk > 0) {
      const scale = TR_SCALES[scaleIdx]!;
      if (scaleIdx === 1 && chunk === 1) {
        groups.unshift("bin");
      } else {
        groups.unshift(scale ? `${trUnderThousand(chunk)} ${scale}` : trUnderThousand(chunk));
      }
    }
    rem = Math.floor(rem / 1000);
    scaleIdx += 1;
  }
  const text = groups.join(" ");
  return neg ? `eksi ${text}` : text;
}

function turkishOrdinal(n: number): string {
  const base = numberToTurkish(n);
  const lastWord = base.split(" ").pop() ?? base;
  const map: Record<string, string> = {
    sıfır: "sıfırıncı",
    bir: "birinci",
    iki: "ikinci",
    üç: "üçüncü",
    dört: "dördüncü",
    beş: "beşinci",
    altı: "altıncı",
    yedi: "yedinci",
    sekiz: "sekizinci",
    dokuz: "dokuzuncu",
    on: "onuncu",
    yirmi: "yirminci",
    otuz: "otuzuncu",
    kırk: "kırkıncı",
    elli: "ellinci",
    altmış: "altmışıncı",
    yetmiş: "yetmişinci",
    seksen: "sekseninci",
    doksan: "doksanıncı",
    yüz: "yüzüncü",
    bin: "bininci",
    milyon: "milyonuncu",
  };
  const replaced = map[lastWord];
  if (!replaced) return `${base} inci`;
  const parts = base.split(" ");
  parts[parts.length - 1] = replaced;
  return parts.join(" ");
}

// ─── English Number-to-Words ────────────────────────────────────────────────

const EN_ONES = [
  "", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
  "seventeen", "eighteen", "nineteen",
];
const EN_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const EN_SCALES = ["", "thousand", "million", "billion", "trillion"];
const EN_MONTHS = [
  "", "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function enUnderThousand(n: number): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rem = n % 100;
  if (h > 0) parts.push(`${EN_ONES[h]} hundred`);
  if (rem >= 20) {
    const t = Math.floor(rem / 10);
    const o = rem % 10;
    parts.push(o > 0 ? `${EN_TENS[t]}-${EN_ONES[o]}` : EN_TENS[t]!);
  } else if (rem > 0) {
    parts.push(EN_ONES[rem]!);
  }
  return parts.join(" ");
}

export function numberToEnglish(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (n === 0) return "zero";
  const neg = n < 0;
  const abs = Math.floor(Math.abs(n));
  if (abs === 0) return "zero";
  const groups: string[] = [];
  let rem = abs;
  let scaleIdx = 0;
  while (rem > 0 && scaleIdx < EN_SCALES.length) {
    const chunk = rem % 1000;
    if (chunk > 0) {
      const scale = EN_SCALES[scaleIdx]!;
      groups.unshift(scale ? `${enUnderThousand(chunk)} ${scale}` : enUnderThousand(chunk));
    }
    rem = Math.floor(rem / 1000);
    scaleIdx += 1;
  }
  const text = groups.join(" ");
  return neg ? `minus ${text}` : text;
}

// ─── Azerbaijani, German, Spanish & French Number-to-Words ──────────────────

const AZ_ONES = ["", "bir", "iki", "üç", "dörd", "beş", "altı", "yeddi", "səkkiz", "doqquz"];
const AZ_TENS = ["", "on", "iyirmi", "otuz", "qırx", "əlli", "altmış", "yetmiş", "səksən", "doxsan"];
const AZ_SCALES = ["", "min", "milyon", "milyard", "trilyon"];
const AZ_MONTHS = [
  "", "Yanvar", "Fevral", "Mart", "Aprel", "May", "İyun",
  "İyul", "Avqust", "Sentyabr", "Oktyabr", "Noyabr", "Dekabr",
];

function azUnderThousand(n: number): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rem = n % 100;
  if (h === 1) parts.push("yüz");
  else if (h > 1) parts.push(`${AZ_ONES[h]} yüz`);
  const t = Math.floor(rem / 10);
  const o = rem % 10;
  if (t > 0) parts.push(AZ_TENS[t]!);
  if (o > 0) parts.push(AZ_ONES[o]!);
  return parts.join(" ");
}

export function numberToAzerbaijani(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (n === 0) return "sıfır";
  const neg = n < 0;
  const abs = Math.floor(Math.abs(n));
  if (abs === 0) return "sıfır";
  const groups: string[] = [];
  let rem = abs;
  let scaleIdx = 0;
  while (rem > 0 && scaleIdx < AZ_SCALES.length) {
    const chunk = rem % 1000;
    if (chunk > 0) {
      const scale = AZ_SCALES[scaleIdx]!;
      if (scaleIdx === 1 && chunk === 1) groups.unshift("min");
      else groups.unshift(scale ? `${azUnderThousand(chunk)} ${scale}` : azUnderThousand(chunk));
    }
    rem = Math.floor(rem / 1000);
    scaleIdx += 1;
  }
  return neg ? `mənfi ${groups.join(" ")}` : groups.join(" ");
}

const DE_ONES = [
  "", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun",
  "zehn", "elf", "zwölf", "dreizehn", "vierzehn", "fünfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn",
];
const DE_TENS = ["", "", "zwanzig", "dreißig", "vierzig", "fünfzig", "sechzig", "siebzig", "achtzig", "neunzig"];
const DE_MONTHS = [
  "", "Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember",
];

function deUnderThousand(n: number): string {
  let out = "";
  const h = Math.floor(n / 100);
  const rem = n % 100;
  if (h > 0) out += `${h === 1 ? "ein" : DE_ONES[h]}hundert`;
  if (rem >= 20) {
    const t = Math.floor(rem / 10);
    const o = rem % 10;
    out += o === 0 ? DE_TENS[t]! : `${o === 1 ? "ein" : DE_ONES[o]}und${DE_TENS[t]}`;
  } else if (rem > 0) {
    out += DE_ONES[rem]!;
  }
  return out;
}

export function numberToGerman(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (n === 0) return "null";
  const neg = n < 0;
  let rem = Math.floor(Math.abs(n));
  if (rem === 0) return "null";
  const parts: string[] = [];
  const billions = Math.floor(rem / 1_000_000_000);
  rem %= 1_000_000_000;
  const millions = Math.floor(rem / 1_000_000);
  rem %= 1_000_000;
  const thousands = Math.floor(rem / 1000);
  rem %= 1000;
  if (billions > 0) parts.push(billions === 1 ? "eine Milliarde" : `${deUnderThousand(billions)} Milliarden`);
  if (millions > 0) parts.push(millions === 1 ? "eine Million" : `${deUnderThousand(millions)} Millionen`);
  if (thousands > 0) {
    const tStr = thousands === 1 ? "eintausend" : `${deUnderThousand(thousands)}tausend`;
    parts.push(rem > 0 ? `${tStr}${deUnderThousand(rem)}` : tStr);
  } else if (rem > 0) {
    parts.push(deUnderThousand(rem));
  }
  return neg ? `minus ${parts.join(" ")}` : parts.join(" ");
}

const ES_ONES = [
  "", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve",
  "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve",
  "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco",
  "veintiséis", "veintisiete", "veintiocho", "veintinueve",
];
const ES_TENS = ["", "", "veinte", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
const ES_HUNDREDS = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];
const ES_MONTHS = [
  "", "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

function esUnderThousand(n: number): string {
  if (n === 100) return "cien";
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rem = n % 100;
  if (h > 0) parts.push(ES_HUNDREDS[h]!);
  if (rem >= 30) {
    const t = Math.floor(rem / 10);
    const o = rem % 10;
    parts.push(o > 0 ? `${ES_TENS[t]} y ${ES_ONES[o]}` : ES_TENS[t]!);
  } else if (rem > 0) {
    parts.push(ES_ONES[rem]!);
  }
  return parts.join(" ");
}

export function numberToSpanish(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (n === 0) return "cero";
  const neg = n < 0;
  let rem = Math.floor(Math.abs(n));
  if (rem === 0) return "cero";
  const parts: string[] = [];
  const millions = Math.floor(rem / 1_000_000);
  rem %= 1_000_000;
  const thousands = Math.floor(rem / 1000);
  rem %= 1000;
  if (millions > 0) parts.push(millions === 1 ? "un millón" : `${esUnderThousand(millions)} millones`);
  if (thousands > 0) {
    parts.push(thousands === 1 ? "mil" : `${esUnderThousand(thousands).replace(/uno$/, "un")} mil`);
  }
  if (rem > 0) parts.push(esUnderThousand(rem));
  return neg ? `menos ${parts.join(" ")}` : parts.join(" ");
}

const FR_ONES = [
  "", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf",
  "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf",
];
const FR_TENS = ["", "dix", "vingt", "trente", "quarante", "cinquante", "soixante", "soixante", "quatre-vingt", "quatre-vingt"];
const FR_MONTHS = [
  "", "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

function frUnderHundred(n: number): string {
  if (n < 20) return FR_ONES[n]!;
  const t = Math.floor(n / 10);
  const o = n % 10;
  if (t === 7 || t === 9) {
    const sub = 10 + o;
    if (t === 7 && o === 1) return "soixante et onze";
    return `${FR_TENS[t]}-${FR_ONES[sub]}`;
  }
  if (t === 8) {
    return o === 0 ? "quatre-vingts" : `quatre-vingt-${FR_ONES[o]}`;
  }
  if (o === 0) return FR_TENS[t]!;
  if (o === 1) return `${FR_TENS[t]} et un`;
  return `${FR_TENS[t]}-${FR_ONES[o]}`;
}

function frUnderThousand(n: number): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rem = n % 100;
  if (h === 1) parts.push("cent");
  else if (h > 1) parts.push(rem === 0 ? `${FR_ONES[h]} cents` : `${FR_ONES[h]} cent`);
  if (rem > 0) parts.push(frUnderHundred(rem));
  return parts.join(" ");
}

export function numberToFrench(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (n === 0) return "zéro";
  const neg = n < 0;
  let rem = Math.floor(Math.abs(n));
  if (rem === 0) return "zéro";
  const parts: string[] = [];
  const millions = Math.floor(rem / 1_000_000);
  rem %= 1_000_000;
  const thousands = Math.floor(rem / 1000);
  rem %= 1000;
  if (millions > 0) parts.push(millions === 1 ? "un million" : `${frUnderThousand(millions)} millions`);
  if (thousands > 0) parts.push(thousands === 1 ? "mille" : `${frUnderThousand(thousands)} mille`);
  if (rem > 0) parts.push(frUnderThousand(rem));
  return neg ? `moins ${parts.join(" ")}` : parts.join(" ");
}

function readDigits(digits: string, lang: string): string {
  return digits.split("").map((d) => speakInteger(Number(d), lang)).join(" ");
}

function speakInteger(n: number, lang: string): string {
  if (lang === "tr") return numberToTurkish(n);
  if (lang === "az") return numberToAzerbaijani(n);
  if (lang === "de") return numberToGerman(n);
  if (lang === "es") return numberToSpanish(n);
  if (lang === "fr") return numberToFrench(n);
  return numberToEnglish(n);
}

function getMonthsForLang(lang: string): readonly string[] {
  if (lang === "tr") return TR_MONTHS;
  if (lang === "az") return AZ_MONTHS;
  if (lang === "de") return DE_MONTHS;
  if (lang === "es") return ES_MONTHS;
  if (lang === "fr") return FR_MONTHS;
  return EN_MONTHS;
}

// ─── Abbreviations ──────────────────────────────────────────────────────────

const ABBREVIATIONS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  tr: {
    "Dr.": "Doktor",
    "Prof.": "Profesör",
    "Doç.": "Doçent",
    "Av.": "Avukat",
    "vb.": "ve benzeri",
    "vd.": "ve diğerleri",
    "vs.": "vesaire",
    "ör.": "örneğin",
    "bkz.": "bakınız",
    "yy.": "yüzyıl",
    "sa.": "saat",
    "dk.": "dakika",
    "sn.": "saniye",
    "TL": "Türk lirası",
  },
  az: {
    "Dr.": "Doktor",
    "Prof.": "Professor",
    "və s.": "və sair",
    "məs.": "məsələn",
    "AZN": "manat",
    "dəq.": "dəqiqə",
    "san.": "saniyə",
  },
  en: {
    "Dr.": "Doctor",
    "Mr.": "Mister",
    "Mrs.": "Missus",
    "Ms.": "Miz",
    "Prof.": "Professor",
    "St.": "Saint",
    "e.g.": "for example",
    "i.e.": "that is",
    "etc.": "et cetera",
    "vs.": "versus",
    "approx.": "approximately",
    "API": "A P I",
    "CLI": "C L I",
    "TTS": "T T S",
    "GPU": "G P U",
    "CPU": "C P U",
  },
  de: {
    "z.B.": "zum Beispiel",
    "usw.": "und so weiter",
    "Dr.": "Doktor",
    "ca.": "circa",
  },
  fr: {
    "M.": "Monsieur",
    "Mme": "Madame",
    "Dr.": "Docteur",
    "etc.": "et cetera",
  },
  es: {
    "Dr.": "Doctor",
    "Dra.": "Doctora",
    "Sr.": "Señor",
    "Sra.": "Señora",
    "etc.": "etcétera",
  },
};

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Normalize raw text (Markdown, URLs, numbers, currencies, times, dates,
 * semantic versions, abbreviations) into natural spoken phrasing while
 * preserving explicit inline prosody markers like `[pause 400ms]` and `[breath]`.
 */
export function normalizeForSpeech(
  input: string,
  options: NormalizeOptions = {},
): NormalizeResult {
  const detected = !options.lang || options.lang === "auto"
    ? detectLanguage(input).lang
    : options.lang.toLowerCase().split("-")[0]!;

  const stripMarkdown = options.stripMarkdown ?? true;
  const expandNumbers = options.expandNumbers ?? true;
  const expandAbbreviations = options.expandAbbreviations ?? true;
  const cleanUrls = options.cleanUrls ?? true;

  const transformations: string[] = [];
  let text = input.replace(/\r\n/g, "\n");

  // Protect explicit inline cues ([pause 400ms], [breath], [sigh], [laugh], [whisper], [excited], [calm],
  // plus Turkish aliases and SSML <break/> / <emphasis>) using PUA sentinels so Markdown/HTML stripping never alters them.
  const cues: string[] = [];
  text = text.replace(/<emphasis\b[^>]*>([\s\S]*?)<\/emphasis>/gi, "[excited] $1 [/excited]");
  text = text.replace(
    /\[(?:pause(?:\s+\d+(?:\.\d+)?\s*m?s)?|breath|sigh|laugh|iç\s*çekiş|gülme|\/?(?:whisper|excited|calm|fısıldayarak|heyecanlı|sakin))\]|<break\b(?:\s+time\s*=\s*["'](\d+(?:\.\d+)?)\s*(ms|s)["'])?[^>]*\/?>/gi,
    (m, num?: string, unit?: string) => {
      const token = `\uE000VOXLOOM_CUE_${cues.length}\uE001`;
      if (m.startsWith("<")) {
        cues.push(num && unit ? `[pause ${num}${unit.toLowerCase()}]` : "[pause]");
      } else {
        const lower = m.toLowerCase().replace(/\s+/g, " ");
        const mapped =
          lower === "[iç çekiş]" ? "[sigh]"
          : lower === "[gülme]" ? "[laugh]"
          : lower === "[fısıldayarak]" ? "[whisper]"
          : lower === "[/fısıldayarak]" ? "[/whisper]"
          : lower === "[heyecanlı]" ? "[excited]"
          : lower === "[/heyecanlı]" ? "[/excited]"
          : lower === "[sakin]" ? "[calm]"
          : lower === "[/sakin]" ? "[/calm]"
          : lower;
        cues.push(mapped);
      }
      return token;
    },
  );

  if (stripMarkdown) {
    const before = text;
    // Fenced code blocks -> brief spoken note or stripped
    text = text.replace(/```[\s\S]*?```/g, () => (detected === "tr" ? " " : " "));
    // Markdown images ![alt](url) -> alt text
    text = text.replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1");
    // Markdown links [label](url) -> label
    text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
    // Headings & blockquote prefixes
    text = text.replace(/^\s{0,3}#{1,6}\s+/gm, "");
    text = text.replace(/^\s*>\s?/gm, "");
    // List bullets
    text = text.replace(/^\s*[-*+]\s+/gm, "");
    // Inline formatting (**bold**, *italic*, `code`, ~~strike~~)
    text = text.replace(/`([^`]+)`/g, "$1");
    text = text.replace(/(\*\*|__|~~)(.*?)\1/g, "$2");
    text = text.replace(/(?<!\w)\*([^*\n]+)\*(?!\w)/g, "$1");
    // HTML tags
    text = text.replace(/<\/?[a-z][^>]*>/gi, " ");
    if (text !== before) transformations.push("strip-markdown");
  }

  if (cleanUrls) {
    const before = text;
    text = text.replace(/https?:\/\/(?:www\.)?([^\s/]+)([^\s]*)/gi, (_m, host: string, rest: string) => {
      const cleanHost = host.replace(/\./g, detected === "tr" ? " nokta " : " dot ");
      const trimmedPath = rest.replace(/\/+$/, "").replace(/[.,!?;:]+$/, "");
      if (!trimmedPath || trimmedPath.length > 28) return cleanHost;
      const segs = trimmedPath.split("/").filter(Boolean).slice(0, 2);
      const sep = detected === "tr" ? " taksim " : " slash ";
      return segs.length > 0 ? `${cleanHost}${sep}${segs.join(sep)}` : cleanHost;
    });
    if (text !== before) transformations.push("clean-urls");
  }

  function expandNumericText(text: string): string {
    // Semantic versions: v2.4.1
    text = text.replace(/\bv(\d+)\.(\d+)(?:\.(\d+))?\b/gi, (_m, a: string, b: string, c?: string) => {
      const word = detected === "tr" ? "sürüm" : "version";
      const dot = detected === "tr" ? "nokta" : "point";
      const nums = [a, b, ...(c ? [c] : [])].map((x) => speakInteger(Number(x), detected));
      return `${word} ${nums.join(` ${dot} `)}`;
    });

    // Dates: DD.MM.YYYY (Turkish & European) or YYYY-MM-DD (ISO)
    text = text.replace(/\b(\d{1,2})\.(\d{2})\.(\d{4})\b/g, (m, d: string, mo: string, y: string) => {
      const monthIdx = Number(mo);
      const day = Number(d);
      if (monthIdx < 1 || monthIdx > 12 || day < 1 || day > 31) return m;
      const months = getMonthsForLang(detected);
      return `${speakInteger(day, detected)} ${months[monthIdx]} ${speakInteger(Number(y), detected)}`;
    });
    text = text.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (m, y: string, mo: string, d: string) => {
      const monthIdx = Number(mo);
      const day = Number(d);
      if (monthIdx < 1 || monthIdx > 12 || day < 1 || day > 31) return m;
      const months = getMonthsForLang(detected);
      return `${speakInteger(day, detected)} ${months[monthIdx]} ${speakInteger(Number(y), detected)}`;
    });

    // Times: 19:30 or 09:05
    text = text.replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g, (_m, hStr: string, mStr: string) => {
      const h = Number(hStr);
      const min = Number(mStr);
      if (detected === "tr" || detected === "az") {
        if (min === 0) return `${speakInteger(h, detected)} sıfır sıfır`;
        return `${speakInteger(h, detected)} ${min < 10 ? `sıfır ${speakInteger(min, detected)}` : speakInteger(min, detected)}`;
      }
      if (detected === "de") {
        return min === 0 ? `${numberToGerman(h)} Uhr` : `${numberToGerman(h)} Uhr ${numberToGerman(min)}`;
      }
      if (detected === "fr") {
        const hWord = h === 1 ? "une heure" : `${numberToFrench(h)} heures`;
        return min === 0 ? hWord : `${hWord} ${numberToFrench(min)}`;
      }
      if (detected === "es") {
        return min === 0 ? `${numberToSpanish(h)} en punto` : `${numberToSpanish(h)} y ${numberToSpanish(min)}`;
      }
      const period = h >= 12 ? "PM" : "AM";
      const h12 = h % 12 === 0 ? 12 : h % 12;
      if (min === 0) return `${numberToEnglish(h12)} ${period}`;
      return `${numberToEnglish(h12)} ${min < 10 ? `oh ${numberToEnglish(min)}` : numberToEnglish(min)} ${period}`;
    });

    // Currencies
    if (detected === "tr") {
      // ₺1.250,50 or 1.250,50 TL
      text = text.replace(/₺\s*(\d{1,3}(?:\.\d{3})*|\d+)(?:,(\d{1,2}))?/g, (_m, whole: string, frac?: string) => {
        const w = Number(whole.replace(/\./g, ""));
        const base = `${numberToTurkish(w)} lira`;
        if (frac && Number(frac) > 0) {
          const f = Number(frac.padEnd(2, "0"));
          return `${base} ${numberToTurkish(f)} kuruş`;
        }
        return base;
      });
      // $120 or €45 in Turkish text
      text = text.replace(/\$\s*(\d{1,3}(?:[.,]\d{3})*|\d+)/g, (_m, w: string) =>
        `${numberToTurkish(Number(w.replace(/[.,]/g, "")))} dolar`,
      );
      text = text.replace(/€\s*(\d{1,3}(?:[.,]\d{3})*|\d+)/g, (_m, w: string) =>
        `${numberToTurkish(Number(w.replace(/[.,]/g, "")))} avro`,
      );
      // Turkish percentage: %85 or %12,5
      text = text.replace(/%\s*(\d+)(?:,(\d+))?/g, (_m, w: string, frac?: string) =>
        frac ? `yüzde ${numberToTurkish(Number(w))} virgül ${readDigits(frac, "tr")}` : `yüzde ${numberToTurkish(Number(w))}`,
      );
      // Trailing percentage: 85%
      text = text.replace(/\b(\d+)%/g, (_m, w: string) => `yüzde ${numberToTurkish(Number(w))}`);
      // Turkish thousands + decimal: 1.250,75
      text = text.replace(/\b(\d{1,3}(?:\.\d{3})+)(?:,(\d+))?\b/g, (_m, whole: string, frac?: string) => {
        const w = numberToTurkish(Number(whole.replace(/\./g, "")));
        return frac ? `${w} virgül ${readDigits(frac, "tr")}` : w;
      });
      // Turkish ordinals (only when followed by lowercase word, e.g. "3. kat")
      text = text.replace(/\b(\d{1,2})\.(?=\s+[a-zçğıöşü])/g, (_m, n: string) => turkishOrdinal(Number(n)));
      // Plain decimals: 3,5 or 3.5
      text = text.replace(/\b(\d+)[,.](\d+)\b/g, (_m, w: string, frac: string) =>
        `${numberToTurkish(Number(w))} virgül ${readDigits(frac, "tr")}`,
      );
      // Standalone integers up to 12 digits
      text = text.replace(/(?<![\p{L}_])\b(\d{1,12})\b(?![\p{L}_])/gu, (_m, n: string) =>
        numberToTurkish(Number(n)),
      );
    } else if (detected === "az" || detected === "de" || detected === "es" || detected === "fr") {
      const decWord = detected === "az" ? "tam" : detected === "de" ? "Komma" : detected === "es" ? "coma" : "virgule";
      const pctWord = detected === "az" ? "faiz" : detected === "de" ? "Prozent" : detected === "es" ? "por ciento" : "pour cent";
      const curTable: Record<string, Record<string, [string, string]>> = {
        az: { "₼": ["manat", "qəpik"], "$": ["dollar", "sent"], "€": ["avro", "sent"], "₺": ["lirə", "quruş"] },
        de: { "€": ["Euro", "Cent"], "$": ["Dollar", "Cent"], "£": ["Pfund", "Pence"] },
        es: { "€": ["euros", "céntimos"], "$": ["dólares", "centavos"], "£": ["libras", "peniques"] },
        fr: { "€": ["euros", "centimes"], "$": ["dollars", "cents"], "£": ["livres", "pence"] },
      };
      const curMap = curTable[detected]!;
      text = text.replace(/([₼€$£₺])\s*(\d{1,3}(?:\.\d{3})*|\d+)(?:,(\d{1,2}))?/g, (_m, sym: string, whole: string, frac?: string) => {
        const [unit, sub] = curMap[sym] ?? ["Euro", "Cent"];
        const w = Number(whole.replace(/\./g, ""));
        const base = `${speakInteger(w, detected)} ${unit}`;
        if (frac && Number(frac) > 0) {
          return `${base} ${speakInteger(Number(frac.padEnd(2, "0")), detected)} ${sub}`;
        }
        return base;
      });
      text = text.replace(/\b(\d{1,3}(?:\.\d{3})*|\d+)(?:,(\d{1,2}))?\s*([₼€$£₺])/g, (_m, whole: string, frac: string | undefined, sym: string) => {
        const [unit, sub] = curMap[sym] ?? ["Euro", "Cent"];
        const w = Number(whole.replace(/\./g, ""));
        const base = `${speakInteger(w, detected)} ${unit}`;
        if (frac && Number(frac) > 0) {
          return `${base} ${speakInteger(Number(frac.padEnd(2, "0")), detected)} ${sub}`;
        }
        return base;
      });
      text = text.replace(/\b(\d+)(?:[,.](\d+))?\s*%/g, (_m, w: string, frac?: string) =>
        frac
          ? `${speakInteger(Number(w), detected)} ${decWord} ${readDigits(frac, detected)} ${pctWord}`
          : `${speakInteger(Number(w), detected)} ${pctWord}`,
      );
      text = text.replace(/%\s*(\d+)(?:[,.](\d+))?/g, (_m, w: string, frac?: string) =>
        frac
          ? `${speakInteger(Number(w), detected)} ${decWord} ${readDigits(frac, detected)} ${pctWord}`
          : `${speakInteger(Number(w), detected)} ${pctWord}`,
      );
      text = text.replace(/\b(\d{1,3}(?:\.\d{3})+)(?:,(\d+))?\b/g, (_m, whole: string, frac?: string) => {
        const w = speakInteger(Number(whole.replace(/\./g, "")), detected);
        return frac ? `${w} ${decWord} ${readDigits(frac, detected)}` : w;
      });
      text = text.replace(/\b(\d+)[,.](\d+)\b/g, (_m, w: string, frac: string) =>
        `${speakInteger(Number(w), detected)} ${decWord} ${readDigits(frac, detected)}`,
      );
      text = text.replace(/(?<![\p{L}_])\b(\d{1,12})\b(?![\p{L}_])/gu, (_m, n: string) =>
        speakInteger(Number(n), detected),
      );
    } else {
      // English currencies: $1,250.50 / €50 / £20
      const currencyMap: Record<string, [string, string]> = {
        "$": ["dollars", "cents"],
        "€": ["euros", "cents"],
        "£": ["pounds", "pence"],
        "₺": ["Turkish lira", "kurus"],
      };
      text = text.replace(/([$€£₺])\s*(\d{1,3}(?:,\d{3})*|\d+)(?:\.(\d{1,2}))?/g, (_m, sym: string, whole: string, frac?: string) => {
        const [unit, sub] = currencyMap[sym] ?? ["dollars", "cents"];
        const w = Number(whole.replace(/,/g, ""));
        const unitLabel = w === 1 ? unit.replace(/s$/, "") : unit;
        const base = `${numberToEnglish(w)} ${unitLabel}`;
        if (frac && Number(frac) > 0) {
          const f = Number(frac.padEnd(2, "0"));
          return `${base} and ${numberToEnglish(f)} ${sub}`;
        }
        return base;
      });
      // Percentages: 85% or 12.5%
      text = text.replace(/\b(\d+)(?:\.(\d+))?%/g, (_m, w: string, frac?: string) =>
        frac
          ? `${numberToEnglish(Number(w))} point ${readDigits(frac, "en")} percent`
          : `${numberToEnglish(Number(w))} percent`,
      );
      // Thousands with commas: 1,250,000
      text = text.replace(/\b(\d{1,3}(?:,\d{3})+)(?:\.(\d+))?\b/g, (_m, whole: string, frac?: string) => {
        const w = numberToEnglish(Number(whole.replace(/,/g, "")));
        return frac ? `${w} point ${readDigits(frac, "en")}` : w;
      });
      // Decimals: 3.14
      text = text.replace(/\b(\d+)\.(\d+)\b/g, (_m, w: string, frac: string) =>
        `${numberToEnglish(Number(w))} point ${readDigits(frac, "en")}`,
      );
      // Standalone integers up to 12 digits
      text = text.replace(/(?<![\p{L}_])\b(\d{1,12})\b(?![\p{L}_])/gu, (_m, n: string) =>
        numberToEnglish(Number(n)),
      );
    }

    return text;
  }

  if (expandNumbers && (detected === "tr" || detected === "en" || detected === "az" || detected === "de" || detected === "es" || detected === "fr")) {
    const before = text;
    // Keep Turkish/Azerbaijani suffixes separate until the complete date, time or number has been spoken.
    const parts =
      detected === "tr"
        ? text.split(/(?<=\d)(['’][a-zçğıöşü]+)/u)
        : detected === "az"
          ? text.split(/(?<=\d)(['’-][a-zçəğıöşü]+)/u)
          : [text];
    for (let i = 0; i < parts.length; i += 2) {
      let words = expandNumericText(parts[i]!);
      const suffix = parts[i + 1];
      if (suffix && /\p{L}$/u.test(words)) {
        if (detected === "tr" && /^['’][aeıioöuü]/u.test(suffix)) words = words.replace(/dört$/, "dörd");
        parts[i + 1] = suffix.slice(1);
      }
      parts[i] = words;
    }
    text = parts.join("");
    if (text !== before) transformations.push(`expand-numbers-${detected}`);
  }

  if (expandAbbreviations) {
    const dict = ABBREVIATIONS[detected];
    if (dict) {
      const before = text;
      for (const [abbr, expanded] of Object.entries(dict)) {
        const pattern = abbr.endsWith(".")
          ? new RegExp(`(?<!\\p{L})${escapeRegex(abbr)}(?=\\s|$)`, "gu")
          : new RegExp(`(?<!\\p{L})${escapeRegex(abbr)}(?!\\p{L})`, "gu");
        text = text.replace(pattern, expanded);
      }
      if (text !== before) transformations.push(`expand-abbrev-${detected}`);
    }
  }

  // Apply custom or opt-in built-in pronunciation lexicon (e.g. K8s -> Kubernetes, TCMB -> ...)
  if (options.useDefaultLexicon || (options.lexicon && Object.keys(options.lexicon).length > 0)) {
    const merged: Record<string, string> = {
      ...(options.useDefaultLexicon ? getDefaultLexicon(detected) : {}),
      ...(options.lexicon ?? {}),
    };
    const lexRes = applyPronunciationLexicon(text, merged);
    if (lexRes.applied > 0) {
      text = lexRes.text;
      transformations.push(`lexicon-${lexRes.applied}`);
    }
  }

  // Restore protected prosody cues
  cues.forEach((cue, i) => {
    text = text.replace(`\uE000VOXLOOM_CUE_${i}\uE001`, ` ${cue} `);
  });

  // Normalize typographic punctuation & whitespace while keeping paragraph breaks
  text = text
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/ ?\n ?/g, "\n")
    .trim();

  return {
    original: input,
    normalized: text,
    lang: detected,
    transformations,
  };
}

/** Alias for {@link normalizeForSpeech}. */
export const normalizeSpeechText = normalizeForSpeech;
