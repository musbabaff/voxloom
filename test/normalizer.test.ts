import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { detectLanguage } from "../src/lang.js";
import { normalizeForSpeech, numberToEnglish, numberToTurkish } from "../src/normalizer.js";

describe("detectLanguage", () => {
  it("detects Turkish via diacritics and stopwords", () => {
    const res = detectLanguage("Merhaba! Bugün saat 14:30 için yeni ses modeli hazırlandı.");
    assert.equal(res.lang, "tr");
    assert.ok(res.confidence >= 0.7);
  });

  it("detects English prose cleanly", () => {
    const res = detectLanguage("Hello, this is a natural human speech synthesis benchmark.");
    assert.equal(res.lang, "en");
  });

  it("detects non-Latin scripts accurately", () => {
    assert.equal(detectLanguage("こんにちは世界").lang, "ja");
    assert.equal(detectLanguage("안녕하세요 반갑습니다").lang, "ko");
    assert.equal(detectLanguage("你好世界，语音合成").lang, "zh");
    assert.equal(detectLanguage("नमस्ते दुनिया").lang, "hi");
    assert.equal(detectLanguage("مرحبا بالعالم").lang, "ar");
    assert.equal(detectLanguage("سلام دنیا پژوهش").lang, "fa");
    assert.equal(detectLanguage("Привет мир").lang, "ru");
    assert.equal(detectLanguage("Привіт світе їжак").lang, "uk");
    assert.equal(detectLanguage("Γεια σου κόσμε").lang, "el");
    assert.equal(detectLanguage("สวัสดีชาวโลก").lang, "th");
  });

  it("detects European Latin-script languages", () => {
    assert.equal(detectLanguage("¡Hola! ¿Cómo estás hoy? Muchas gracias.").lang, "es");
    assert.equal(detectLanguage("Bonjour, merci beaucoup pour votre aide.").lang, "fr");
    assert.equal(detectLanguage("Hallo, für diese Straße brauchen wir Zeit.").lang, "de");
    assert.equal(detectLanguage("Olá, não sei também quando você vem.").lang, "pt");
    assert.equal(detectLanguage("Cześć, dziękuję bardzo za pomoc.").lang, "pl");
  });
});

describe("number-to-words", () => {
  it("converts Turkish cardinals accurately including 1000 without 'bir bin'", () => {
    assert.equal(numberToTurkish(0), "sıfır");
    assert.equal(numberToTurkish(100), "yüz");
    assert.equal(numberToTurkish(1000), "bin");
    assert.equal(numberToTurkish(1250), "bin iki yüz elli");
    assert.equal(numberToTurkish(2026), "iki bin yirmi altı");
    assert.equal(numberToTurkish(-42), "eksi kırk iki");
  });

  it("converts English cardinals accurately", () => {
    assert.equal(numberToEnglish(0), "zero");
    assert.equal(numberToEnglish(42), "forty-two");
    assert.equal(numberToEnglish(1250), "one thousand two hundred fifty");
    assert.equal(numberToEnglish(-7), "minus seven");
  });
});

describe("normalizeForSpeech", () => {
  it("joins Turkish suffixes to the spoken number, percentage, time or year", () => {
    const cases = [
      ["1995'te", "bin dokuz yüz doksan beşte"],
      ["2026'da", "iki bin yirmi altıda"],
      ["3'üncü", "üçüncü"],
      ["24’üncü", "yirmi dördüncü"],
      ["2'nci", "ikinci"],
      ["%50'si", "yüzde ellisi"],
      ["14:30'da", "on dört otuzda"],
      ["4'te", "dörtte"],
      ["15.03.2026’da 14:30'da", "on beş Mart iki bin yirmi altıda on dört otuzda"],
      ["A4'te", "A4'te"],
      ["Ankara'da 4'ü", "Ankara'da dördü"],
    ] as const;
    for (const [input, expected] of cases) {
      assert.equal(normalizeForSpeech(input, { lang: "tr" }).normalized, expected, input);
    }
    assert.equal(normalizeForSpeech("4'te", { lang: "tr", expandNumbers: false }).normalized, "4'te");
  });

  it("expands Turkish currencies, times, percentages, dates, ordinals, and abbreviations", () => {
    const input =
      "Dr. Ahmet 15.03.2026 saat 14:30 tarihinde 3. katta ₺1.250,50 ve %85 indirimle v2.4.1 sürümünü tanıttı.";
    const res = normalizeForSpeech(input, { lang: "tr" });
    assert.equal(res.lang, "tr");
    assert.match(res.normalized, /Doktor Ahmet/);
    assert.match(res.normalized, /on beş Mart iki bin yirmi altı/);
    assert.match(res.normalized, /on dört otuz/);
    assert.match(res.normalized, /üçüncü katta/);
    assert.match(res.normalized, /bin iki yüz elli lira elli kuruş/);
    assert.match(res.normalized, /yüzde seksen beş/);
    assert.match(res.normalized, /sürüm iki nokta dört nokta bir/);
  });

  it("expands English currencies, times, percentages, versions, and strips Markdown + URLs", () => {
    const input =
      "## Release **v1.2.0**\nDr. Maya saved $1,250.50 (92.5%) at 19:05 via [VoxLoom](https://voxloom.dev/docs). [pause 400ms] Visit https://github.com/musbabaff/voxloom!";
    const res = normalizeForSpeech(input, { lang: "en" });
    assert.equal(res.lang, "en");
    assert.match(res.normalized, /version one point two point zero/);
    assert.match(res.normalized, /Doctor Maya/);
    assert.match(res.normalized, /one thousand two hundred fifty dollars and fifty cents/);
    assert.match(res.normalized, /ninety-two point five percent/);
    assert.match(res.normalized, /seven oh five PM/);
    assert.match(res.normalized, /\[pause 400ms\]/);
    assert.match(res.normalized, /github dot com/);
    assert.ok(!res.normalized.includes("**"));
    assert.ok(!res.normalized.includes("##"));
  });

  it("preserves [breath] and [pause] cues cleanly", () => {
    const res = normalizeForSpeech("Merhaba [breath] dünya [pause 500ms] nasılsın?", { lang: "tr" });
    assert.match(res.normalized, /\[breath\]/);
    assert.match(res.normalized, /\[pause 500ms\]/);
  });

  it("converts SSML <break/> tags into pause cues before HTML stripping", () => {
    const res = normalizeForSpeech(
      'First sentence.<break time="350ms"/> Second <b>bold</b><break time="0.5s"/> third.',
      { lang: "en" },
    );
    assert.match(res.normalized, /\[pause 350ms\]/);
    assert.match(res.normalized, /\[pause 0\.5s\]/);
    assert.ok(!res.normalized.includes("<b>"));
    assert.ok(!res.normalized.includes("<break"));
  });
});
