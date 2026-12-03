# VoxLoom

[![CI](https://github.com/musbabaff/voxloom/actions/workflows/ci.yml/badge.svg)](https://github.com/musbabaff/voxloom/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/voxloom.svg)](https://www.npmjs.com/package/voxloom)
[![License: MIT](https://img.shields.io/badge/License-MIT-111316.svg)](./LICENSE)
[![Live Studio](https://img.shields.io/badge/Live_Studio-WebGPU_Demo-C93B14.svg)](https://musbabaff.github.io/voxloom/)

**Studio-realistic multilingual open-weight TTS engine, spoken-text prosody & lexicon normalizer, DSP v2 vocal mastering (de-esser + booth ambience + `-16 LUFS`), latent voice blending, stereo podcast & Markdown audiobook renderer, SRT/VTT subtitles, SSE streaming OpenAI-compatible server, CLI, MCP server, Chrome Reader extension, and Browser WebGPU/WASM Studio.**

Built for developers who are tired of robotic browser `speechSynthesis` / `gTTS` voices and cloud per-character billing. Zero runtime npm dependencies, zero Python required, full TypeScript types, SHA-256 content-addressed audio cache, and first-class **Turkish + English + 35+ language** routing.

**[Try the live A/B Broadcast Audition Studio (WebGPU / WASM) →](https://musbabaff.github.io/voxloom/)**

![VoxLoom Studio Preview](./docs/og.png)

---

## Why default TTS sounds robotic (and how VoxLoom fixes it)

Most "AI voice" failures happen *before* and *after* the neural model:

1. **Raw symbols go straight to the model** (`₺1.250,50`, `14:30`, `%85`, `v2.4.1`, `Dr.`, Markdown links, URLs). VoxLoom normalizes raw text into natural spoken prose in Turkish and English while preserving explicit `[pause 350ms]` and `[breath]` cues.
2. **Long sentences wobble or rush.** VoxLoom splits input at abbreviation-safe sentence and clause boundaries with calibrated punctuation pause timing (`145 ms` clauses, `300 ms` sentences, `540 ms` paragraphs) and includes `createStreamingChunker()` for token-by-token LLM streams.
3. **Abrupt digital silence, metallic AI shimmer & erratic loudness.** Every chunk gets `10 ms` Hann raised-cosine edge fades, subtle `-62 dBFS` pink-filtered studio room tone during pauses, shaped breath envelopes for `[breath]` cues, close-mic vocal warmth & vocoder de-shimmer EQ (`68 Hz` HPF, `185 Hz +1.8 dB` warmth, `2.2 kHz` clarity, `6.8 kHz -2.6 dB` de-shimmer), a smooth `2.4:1` RMS studio vocal compressor, ITU-R BS.1770 K-weighted **`-16.0 LUFS`** normalization, and a **`-1.0 dBTP`** soft-knee peak limiter in pure TypeScript.

---

## Quick Start

### 1. CLI

```bash
# Check GPU, Python, Piper, and local 2B TTS sidecars automatically
npx voxloom doctor

# Inspect Turkish/English normalization, expressive cues & built-in tech lexicon (K8s, TCMB, KDV...)
npx voxloom normalize "[whisper] K8s ve TCMB raporu 14:30'da %85 hızlandı. [/whisper]" --lang tr --default-lexicon

# List 71 open-weight neural voices
npx voxloom voices --lang tr

# Synthesize -16 LUFS warm-mastered WAV + sample-accurate SRT/VTT subtitles
npx voxloom speak "Release v2.4.1 shipped at 19:05." --voice af_heart --profile warm --out intro.wav --srt intro.srt

# Render a stereo two-speaker podcast with optional -18 dB background music ducking
npx voxloom podcast episode.txt --voices Host=tr_fahrettin,Guest=tr_dfki --stereo --bed music.wav --out ep.wav --srt ep.srt

# Split a Markdown book into -16 LUFS mastered chapters + SRT + manifest.json
npx voxloom audiobook book.md --voice tr_fahrettin --out-dir ./audiobook

# Start OpenAI-compatible /v1/audio/speech + SSE /v1/audio/stream server with persistent SHA-256 disk cache
npx voxloom serve --port 8880 --cache-dir .voxloom-cache

# Or run via Docker Compose
docker compose up -d
```

### 2. Drop-In OpenAI SDK Replacement

Keep your existing `openai` client code — just point `baseURL` at `voxloom serve`:

```ts
import OpenAI from "openai";
import { writeFileSync } from "node:fs";

const openai = new OpenAI({
  baseURL: "http://127.0.0.1:8880/v1",
  apiKey: "local-voxloom",
});

const speech = await openai.audio.speech.create({
  model: "tts-1",
  voice: "shimmer", // maps automatically to af_heart (or use tr_fahrettin, bf_emma, jf_alpha...)
  input: "Dr. Maya saved $1,250.50 at 19:05 with zero cloud voice fees.",
  response_format: "wav",
});

writeFileSync("studio.wav", Buffer.from(await speech.arrayBuffer()));
```

Every `POST /v1/audio/speech` response also exposes real mastering headers: `X-VoxLoom-Voice`, `X-VoxLoom-Lang`, `X-VoxLoom-Backend`, `X-VoxLoom-Lufs`, `X-VoxLoom-Peak-Db`, `X-VoxLoom-Duration-Sec`, and `X-VoxLoom-Elapsed-Ms`.

### 3. TypeScript SDK (Streaming, Dialogue & Pure DSP)

```ts
import { VoxLoom, createStreamingChunker, masterAudio } from "voxloom";
import { writeFileSync } from "node:fs";

const vox = new VoxLoom();

// Auto language detection + normalization + mastering
const res = await vox.speak({
  text: "Merhaba! [pause 350ms] Saat 14:30 itibarıyla ₺250 ödeme onaylandı.",
  lang: "tr",
});
writeFileSync("duyuru.wav", res.audio);
console.log(res.metrics); // { inputLufs, outputLufs: -16.0, peakDb: -1.0, durationSec }

// Multi-speaker podcast / dialogue rendering
const show = await vox.dialogue(
  `[Host]: Welcome to VoxLoom.
   [Guest]: Every sentence is normalized and mastered before output.`,
  { voices: { Host: "af_heart", Guest: "am_michael" } },
);
writeFileSync("dialogue.wav", show.audio);
```

### 4. Ultra-Human Native Turkish & 35+ Languages (2026 SOTA Open Weights)

VoxLoom separates spoken-text normalization and warm studio mastering from neural inference so you can run lightweight ONNX right in a browser OR connect 2026's indistinguishable-from-human 2B open-weight models locally:

| Backend | Languages & Realism Tier | Sample Rate | Runtime | License |
|---|---|---|---|---|
| **Qwen3-TTS** (`--qwen-url`) | **Ultra-Human Tier** — Native **Turkish** + 10 languages, natural-language style prompts (`--instruct`), 3-second zero-shot cloning | 24 kHz | Local GPU (`scripts/launch-human-tts.py --engine qwen3`) | Apache-2.0 |
| **Chatterbox Multilingual** (`--chatterbox-url`) | **Ultra-Human Tier** — Native **Turkish** + 23 languages, emotion `--exaggeration`, natural breaths & 5s voice cloning | 24 kHz | Local GPU (`scripts/launch-human-tts.py --engine chatterbox`) | MIT |
| **Ahenk VoxCPM2** (`--ahenk-url`) | **Ultra-Human Turkish** — Dedicated 2B Turkish model with 6 emotions, laughter, and authentic Turkish question intonation | 24 kHz | Local GPU / CPU (`Ahenk Cep`) | Apache-2.0 |
| **Kokoro-82M ONNX** (`kokoro-js`) | **Instant WebGPU/CPU** — English (US/UK), Spanish, French, Italian, Portuguese, Japanese, Mandarin, Hindi (54 voices + blends, `fp32` WebGPU) | 24 kHz | Browser WebGPU/WASM & Node CPU | Apache-2.0 |
| **Piper VITS ONNX** (`piper`) | **Instant Browser WASM / CPU** — **Turkish** (`tr_fahrettin`, `tr_dfki`, `tr_fettah`), German, Arabic, Russian, Polish, Dutch + 30 langs | 22.05 kHz | Browser WASM (`piper-tts-web`) & Local CPU | MIT |

#### 1-Command Ultra-Human Turkish Launch (Chatterbox / Qwen3-TTS)

```bash
# Option A: Chatterbox Multilingual (MIT, native Turkish + emotion + 5s voice cloning)
pip install fastapi uvicorn soundfile chatterbox-tts
python scripts/launch-human-tts.py --engine chatterbox --port 8004
npx voxloom serve --chatterbox-url http://127.0.0.1:8004 --port 8880

# Option B: Qwen3-TTS (Apache-2.0, native Turkish + style acting prompts + 3s cloning)
pip install fastapi uvicorn soundfile qwen-tts
python scripts/launch-human-tts.py --engine qwen3 --port 8005
npx voxloom speak "1995'te kurulan sistem 14:30'da %85 hızlandı." \
  --qwen-url http://127.0.0.1:8005 --voice qwen3_turkish --instruct "Warm Turkish podcast host" --out tr.wav
```

### 5. MCP Server for AI Coding & Voice Agents

Add VoxLoom to Claude Desktop, Cursor, or any MCP-compatible client:

```json
{
  "mcpServers": {
    "voxloom": {
      "command": "npx",
      "args": ["-y", "voxloom", "mcp"]
    }
  }
}
```

Exposes 4 stdio JSON-RPC tools: `normalize_speech`, `list_voices`, `speak_text`, and `synthesize_dialogue`.

---

## Development

```bash
npm install
npm run verify   # strict tsc typecheck + build + node:test suite
```

See [CONTRIBUTING.md](./CONTRIBUTING.md) and the full [API & CLI Reference](https://musbabaff.github.io/voxloom/api.html).

## Credits & License

- **VoxLoom** is licensed under the [MIT License](./LICENSE).
- Open-weight models are downloaded or run by the user directly from their upstream projects:
  - [Kokoro-82M ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) (Apache-2.0)
  - [Piper Voices](https://huggingface.co/rhasspy/piper-voices) (MIT / upstream voice licenses)
