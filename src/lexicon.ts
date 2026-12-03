import { readFileSync } from "node:fs";

/**
 * Curated default pronunciation dictionaries for common technical, finance,
 * and software terms that raw neural TTS models routinely mispronounce.
 */
export const DEFAULT_LEXICON_TR: Readonly<Record<string, string>> = {
  K8s: "Kubernetes",
  PostgreSQL: "Post-gres Kü El",
  SQL: "Es Kü El",
  JSON: "Ceyson",
  API: "Ey Pi Ay",
  SDK: "Es Di Key",
  CLI: "Si El Ay",
  MCP: "Em Si Pi",
  LLM: "El El Em",
  TTS: "Ti Ti Es",
  GPU: "Ci Pi Yu",
  CPU: "Si Pi Yu",
  WebGPU: "Veb Ci Pi Yu",
  ONNX: "Oniks",
  WASM: "Vazım",
  UI: "Yu Ay",
  UX: "Yu Eks",
  OpenAI: "Opın Ey Ay",
  GitHub: "Git Hab",
  TypeScript: "Tayp Skript",
  JavaScript: "Cava Skript",
  TCMB: "Türkiye Cumhuriyet Merkez Bankası",
  KDV: "Ka De Ve",
  ÖTV: "Ö Te Ve",
  SGK: "Es Ge Ka",
  TÜİK: "Tüik",
  AI: "Yapay Zeka",
};

export const DEFAULT_LEXICON_EN: Readonly<Record<string, string>> = {
  K8s: "Kubernetes",
  PostgreSQL: "Postgres Q L",
  SQL: "sequel",
  JSON: "Jay-son",
  ONNX: "onics",
  WASM: "wah-zum",
  WebGPU: "Web G P U",
  MCP: "M C P",
  LLM: "L L M",
  SDK: "S D K",
  UI: "U I",
  UX: "U X",
  PyTorch: "Pie-Torch",
  FastAPI: "Fast A P I",
  nginx: "engine-ex",
  kubectl: "kube-control",
  GraphQL: "Graph Q L",
  OAuth: "Oh-Auth",
};

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Returns the default built-in pronunciation lexicon for a language code.
 */
export function getDefaultLexicon(lang: string): Readonly<Record<string, string>> {
  const code = lang.toLowerCase().split("-")[0] ?? "en";
  if (code === "tr") return DEFAULT_LEXICON_TR;
  return DEFAULT_LEXICON_EN;
}

/**
 * Applies a pronunciation dictionary with Unicode word boundaries so
 * abbreviations, brand names, and technical terms speak cleanly.
 */
export function applyPronunciationLexicon(
  text: string,
  lexicon: Readonly<Record<string, string>>,
): { readonly text: string; readonly applied: number } {
  const entries = Object.entries(lexicon)
    .filter(([k, v]) => k.trim().length > 0 && v.trim().length > 0)
    .sort((a, b) => b[0].length - a[0].length);

  if (entries.length === 0) return { text, applied: 0 };

  let out = text;
  let applied = 0;

  for (const [term, spoken] of entries) {
    // Match exact term at non-letter boundaries; case-sensitive for ALL-CAPS acronyms, insensitive otherwise
    const isAcronym = /^[A-ZÇĞİÖŞÜ0-9]{2,}$/.test(term);
    const flags = isAcronym ? "gu" : "giu";
    const re = new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRegExp(term)}(?![\\p{L}\\p{N}_])`, flags);
    out = out.replace(re, () => {
      applied++;
      return spoken;
    });
  }

  return { text: out, applied };
}

/**
 * Loads a JSON pronunciation lexicon file (`{ "K8s": "Kubernetes", ... }`).
 */
export function loadLexiconFile(filePath: string): Record<string, string> {
  const raw = readFileSync(filePath, "utf8");
  const parsed = JSON.parse(raw) as unknown;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`Invalid lexicon JSON in '${filePath}': expected a key/value object.`);
  }
  const result: Record<string, string> = {};
  for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
    if (typeof val === "string" && key.trim()) {
      result[key.trim()] = val.trim();
    }
  }
  return result;
}
