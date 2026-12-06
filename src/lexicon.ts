import { readFileSync } from "node:fs";

/**
 * Curated default pronunciation dictionaries for common technical, finance,
 * and software terms that raw neural TTS models routinely mispronounce.
 */
export const DEFAULT_LEXICON_TR: Readonly<Record<string, string>> = {
  // Core software, DevOps, AI & cloud acronyms
  K8s: "Kubernetes",
  PostgreSQL: "Post-gres Kü El",
  MySQL: "May Es Kü El",
  SQLite: "Es Kü Layt",
  MongoDB: "Mongo Di Bi",
  Redis: "Redis",
  GraphQL: "Graf Kü El",
  SQL: "Es Kü El",
  JSON: "Ceyson",
  YAML: "Yamıl",
  TOML: "Tomıl",
  API: "Ey Pi Ay",
  REST: "Rest",
  SDK: "Es Di Key",
  CLI: "Si El Ay",
  MCP: "Em Si Pi",
  LLM: "El El Em",
  TTS: "Ti Ti Es",
  STT: "Es Ti Ti",
  ASR: "Ey Es Ar",
  NLP: "En El Pi",
  RAG: "Reg",
  GPU: "Ci Pi Yu",
  CPU: "Si Pi Yu",
  RAM: "Rem",
  SSD: "Es Es Di",
  WebGPU: "Veb Ci Pi Yu",
  WebAssembly: "Veb Asembli",
  WebSocket: "Veb Soket",
  WebRTC: "Veb Ar Ti Si",
  ONNX: "Oniks",
  WASM: "Vazım",
  UI: "Yu Ay",
  UX: "Yu Eks",
  HTML: "Eyç Ti Em El",
  CSS: "Si Es Es",
  HTTP: "Eyç Ti Ti Pi",
  HTTPS: "Eyç Ti Ti Pi Es",
  URL: "Yu Ar El",
  DNS: "Di En Es",
  VPN: "Vi Pi En",
  SSH: "Es Es Eyç",
  JWT: "Cey Dabılyu Ti",
  OAuth: "O Aut",
  OIDC: "O Ay Di Si",
  PDF: "Pi Di Ef",
  USB: "Yu Es Bi",
  HDMI: "Eyç Di Em Ay",
  "Wi-Fi": "Vayfay",
  WiFi: "Vayfay",
  Bluetooth: "Blutut",
  // Major AI, tech & platform names Turkish models otherwise garble
  VoxLoom: "Voks Lum",
  OpenAI: "Opın Ey Ay",
  ChatGPT: "Çet Ci Pi Ti",
  Claude: "Klod",
  Anthropic: "Antropik",
  Gemini: "Cemini",
  DeepSeek: "Dip Sik",
  ElevenLabs: "İlevın Lebs",
  "Hugging Face": "Haging Feys",
  HuggingFace: "Haging Feys",
  GitHub: "Git Hab",
  GitLab: "Git Leb",
  Google: "Gugıl",
  YouTube: "Yutub",
  WhatsApp: "Vatsap",
  Instagram: "İnstagram",
  TikTok: "Tiktok",
  Spotify: "Sıpotifay",
  Netflix: "Netfliks",
  Twitter: "Tivitır",
  LinkedIn: "Linkd İn",
  Discord: "Diskord",
  Twitch: "Tiviç",
  Zoom: "Zum",
  Slack: "Sılek",
  Notion: "Noşın",
  Figma: "Figma",
  Apple: "Epıl",
  iPhone: "Ayfon",
  iPad: "Ayped",
  MacBook: "Mekbuk",
  macOS: "Mek O Es",
  Windows: "Vindovz",
  Linux: "Linuks",
  Microsoft: "Maykrosoft",
  NVIDIA: "Envidya",
  CUDA: "Kuda",
  Docker: "Dakır",
  Kubernetes: "Kubernetes",
  Python: "Paytın",
  PyTorch: "Paytorç",
  FastAPI: "Fest Ey Pi Ay",
  TypeScript: "Tayp Skript",
  JavaScript: "Cava Skript",
  React: "Riekt",
  "Next.js": "Nekst Cey Es",
  "Node.js": "Nod Cey Es",
  Rust: "Rast",
  Vercel: "Versel",
  Cloudflare: "Klaudfler",
  AWS: "Ey Dabılyu Es",
  Azure: "Ejır",
  SpaceX: "Sıpeys Eks",
  PlayStation: "Pley Steyşın",
  Xbox: "Eksboks",
  Bitcoin: "Bitkoyin",
  Ethereum: "Eteryum",
  // Everyday English loanwords frequent in Turkish podcasts & YouTube scripts
  Podcast: "Podkest",
  Shorts: "Şorts",
  Reels: "Rils",
  Streaming: "Sıtriming",
  Online: "Onlayn",
  Offline: "Oflayn",
  Startup: "Startap",
  Feedback: "Fidbek",
  Deadline: "Dedlayn",
  Meeting: "Miting",
  Freelance: "Frilens",
  Freelancer: "Frilensır",
  Dashboard: "Deşbord",
  Backend: "Bekend",
  Frontend: "Frontend",
  Fullstack: "Fulstek",
  DevOps: "Devops",
  Serverless: "Sörvırlıs",
  Benchmark: "Bençmark",
  Prompt: "Promt",
  Token: "Tokın",
  "Fine-tune": "Fayn Tyun",
  Workflow: "Vörkflov",
  Pipeline: "Payplayn",
  Deploy: "Diploy",
  Release: "Rilis",
  Update: "Apdeyt",
  Download: "Davnlod",
  Upload: "Aplod",
  Browser: "Bravzır",
  Server: "Sörvır",
  Cloud: "Klaud",
  Cache: "Keş",
  Buffer: "Bafır",
  Latency: "Leytınsi",
  // Turkish institutional acronyms
  TCMB: "Türkiye Cumhuriyet Merkez Bankası",
  KDV: "Ka De Ve",
  ÖTV: "Ö Te Ve",
  SGK: "Es Ge Ka",
  TÜİK: "Tüik",
  TÜBİTAK: "Tübitak",
  TBMM: "Te Be Me Me",
  BDDK: "Be De De Ka",
  SPK: "Es Pe Ka",
  BİST: "Bist",
  EFT: "E Fe Te",
  IBAN: "İban",
  YKS: "Ye Ka Se",
  KPSS: "Ka Pe Es Se",
  ÖSYM: "Ö Se Ye Me",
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
