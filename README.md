# VoxLoom

[![CI](https://github.com/musbabaff/voxloom/actions/workflows/ci.yml/badge.svg)](https://github.com/musbabaff/voxloom/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/voxloom.svg)](https://www.npmjs.com/package/voxloom)
[![License: MIT](https://img.shields.io/badge/License-MIT-111316.svg)](./LICENSE)
[![Live Studio](https://img.shields.io/badge/Live_Studio-Multi--Page_Console-D64118.svg)](https://musbabaff.github.io/voxloom/)

**Replace ElevenLabs & OpenAI TTS with 1 line of code (`baseURL: http://127.0.0.1:8880`) — `$0/mo`, local-first, MIT, zero runtime npm dependencies.**

VoxLoom is a studio-realistic multilingual open-weight TTS engine, spoken-text prosody & lexicon normalizer, pure-TypeScript vocal mastering DSP (`-16 LUFS`, dynamic de-esser, vocal-booth ambience, WSOLA time-stretching), ElevenLabs & OpenAI drop-in API server, WSOLA SRT video dubbing engine, NotebookLM-style article-to-podcast generator, Oculus/Unity/Godot lip-sync viseme generator, coding-agent voice hook installer, MCP server, Chrome Natural Reader extension, and a 6-language (`EN`, `TR`, `AZ`, `DE`, `ES`, `FR`) multi-page Browser WebGPU/WASM Broadcast Studio.

- **[Overview & Quick Audition →](https://musbabaff.github.io/voxloom/)**
- **[Voice Studio (TTS, 256-D Latent Blending, 5s Mic Cloning, Live Voice Agent, 9:16 Shorts Export) →](https://musbabaff.github.io/voxloom/studio.html)**
- **[Dubbing & Podify Suite (WSOLA SRT Video Dubber, NotebookLM Stereo Podcast, Blind A/B Arena) →](https://musbabaff.github.io/voxloom/dubbing.html)**
- **[71-Voice Catalog & 4-Stage Mastering Bench →](https://musbabaff.github.io/voxloom/voices.html)**
- **[Full API, CLI, Hooks & Docker Reference →](https://musbabaff.github.io/voxloom/api.html)**

![VoxLoom Studio Preview](./docs/og.png)

---

## Why default TTS sounds robotic (and how VoxLoom fixes it)

Most "AI voice" failures happen *before* and *after* the neural model:

1. **Raw symbols go straight to the model** (`₺1.250,50`, `14:30'da`, `%85'si`, `v2.4.1`, `Dr.`, `K8s`, Markdown links, SSML `<break/>`). VoxLoom normalizes raw text into natural spoken prose in Turkish and English while preserving explicit `[pause 350ms]`, `[breath]`, `[sigh]`, `[laugh]`, and `[whisper]` cues.
2. **Long sentences wobble or rush.** VoxLoom splits input at abbreviation-safe sentence and clause boundaries with calibrated punctuation pause timing (`145 ms` clauses, `300 ms` sentences, `540 ms` paragraphs) and includes `createStreamingChunker()` for token-by-token LLM streams.
3. **Abrupt digital silence, metallic AI shimmer & erratic loudness.** Every chunk gets `10 ms` Hann raised-cosine fades, `-62 dBFS` pink-filtered studio room tone during pauses, shaped breath/sigh/laugh envelopes, close-mic vocal warmth EQ, split-band `5.4–8.8 kHz` dynamic de-essing, `2.4:1` RMS vocal compression, vocal-booth early reflections, ITU-R BS.1770 **`-16.0 LUFS`** normalization, and **`-1.0 dBTP`** peak limiting in pure TypeScript.

---

## Highlights (v0.6.0)

| Capability | CLI / API / Browser |
|---|---|
| **ElevenLabs 1-Line Drop-In Server** | `POST /v1/text-to-speech/:voice_id`, `/stream`, `/with-timestamps`, `GET /v1/voices` (maps `Rachel`, `Adam`, `Bella`, `Antoni`, `Elli`, `Josh`, etc. automatically) |
| **OpenAI Drop-In + SSE Streaming** | `POST /v1/audio/speech` + low-latency chunked `POST /v1/audio/stream` with SHA-256 disk/RAM LRU cache |
| **WSOLA SRT / VTT Video Dubbing** | `npx voxloom dub captions.srt --voice tr_fahrettin --out dubbed.wav` or drag-and-drop in Browser Dubbing Studio (pitch-preserving WSOLA time-stretch fits every subtitle slot) |
| **NotebookLM-Style Stereo Podify** | `npx voxloom podify https://example.com/post --stereo --out podcast.wav --srt podcast.srt` (offline deterministic OR local Ollama/OpenAI `--llm-url`) |
| **9:16 Vertical Shorts / Reels Video Export** | Export broadcast-mastered talking `.webm` clips with live oscilloscope and karaoke subtitles directly in the browser (zero server cost) |
| **Unity / Unreal / Godot Lip-Sync Visemes** | `npx voxloom speak "..." --visemes out.visemes.json` (15-shape Oculus/Unity/Live2D timeline + 40 fps openness curve) |
| **Coding Agent Voice Hooks** | `npx voxloom hook install --target claude` (also `cursor`, `shell`) speaks completion/error/approval notifications automatically |
| **256-D Latent Voice Blending & 5s Mic Cloning** | Interpolate real Kokoro `510×256` voice style tensors in browser + record 5s mic clone for local GPU or 1-click **Hugging Face Space (`huggingface-space/`)** |
| **Multi-Page Dark Studio in 6 Languages** | Instant `EN`, `TR`, `AZ`, `DE`, `ES`, `FR` interface switcher across all 5 studio rooms |

---

## Quick Start

### 1. CLI

```bash
# Check GPU, Python, Piper, and local 2B TTS sidecars automatically
npx voxloom doctor

# Start ElevenLabs + OpenAI drop-in server with persistent SHA-256 disk cache
npx voxloom serve --port 8880 --cache-dir .voxloom-cache

# Synthesize -16 LUFS mastered WAV + SRT subtitles + Unity/Godot lip-sync visemes JSON
npx voxloom speak "Release v0.6.0 shipped at 19:05." --voice af_heart --profile warm --out intro.wav --srt intro.srt --visemes intro.visemes.json

# Dub an SRT or VTT subtitle file with automatic pitch-safe WSOLA timing fit
npx voxloom dub video.srt --voice tr_fahrettin --out dubbed-tr.wav --srt synced.srt

# Turn any URL, Markdown file, or article into a stereo 2-speaker podcast (NotebookLM-style)
npx voxloom podify article.md --voices Host=af_heart,Guest=am_michael --stereo --out show.wav --srt show.srt

# Give Claude Code, Cursor, or your shell a natural voice when long tasks finish
npx voxloom hook install --target claude --voice tr_fahrettin --lang tr

# Render a Markdown book into -16 LUFS mastered chapters + SRT + manifest.json
npx voxloom audiobook book.md --voice tr_fahrettin --out-dir ./audiobook

# Or run via Docker Compose
docker compose up -d
```

### 2. Drop-In ElevenLabs Replacement (1 Line Change)

```ts
// Point your existing ElevenLabs client to VoxLoom — $0/mo, local, MIT
const res = await fetch("http://127.0.0.1:8880/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM/with-timestamps", {
  method: "POST",
  headers: { "Content-Type": "application/json", "xi-api-key": "local-voxloom" },
  body: JSON.stringify({
    text: "Dr. Maya saved $1,250.50 at 19:05 with zero cloud voice fees.",
    model_id: "eleven_multilingual_v2",
  }),
});
const { audio_base64, alignment } = await res.json();
```

### 3. Drop-In OpenAI SDK Replacement

```ts
import OpenAI from "openai";
import { writeFileSync } from "node:fs";

const openai = new OpenAI({
  baseURL: "http://127.0.0.1:8880/v1",
  apiKey: "local-voxloom",
});

const speech = await openai.audio.speech.create({
  model: "tts-1",
  voice: "shimmer", // maps to af_heart (or pass tr_fahrettin, bf_emma, jf_alpha...)
  input: "Release v0.6.0 shipped at 19:05 with zero per-character fees.",
  response_format: "wav",
});

writeFileSync("studio.wav", Buffer.from(await speech.arrayBuffer()));
```

Every speech response also exposes mastering telemetry headers: `X-VoxLoom-Voice`, `X-VoxLoom-Lang`, `X-VoxLoom-Backend`, `X-VoxLoom-Lufs`, `X-VoxLoom-Peak-Db`, `X-VoxLoom-Duration-Sec`, and `X-VoxLoom-Elapsed-Ms`.

### 4. Ultra-Human Native Turkish & 35+ Languages (2026 SOTA Open Weights + HF Space)

VoxLoom separates spoken-text normalization and warm studio mastering from neural inference so you can run lightweight ONNX right in a browser OR connect 2026's human-parity 2B open-weight models locally or on a **Hugging Face Space** (`./huggingface-space/`):

| Backend | Languages & Realism Tier | Sample Rate | Runtime | License |
|---|---|---|---|---|
| **Qwen3-TTS** (`--qwen-url`) | **Ultra-Human Tier** — Native **Turkish** + 10 languages, natural-language style prompts (`--instruct`), 3-second zero-shot cloning | 24 kHz | Local GPU (`scripts/launch-human-tts.py --engine qwen3`) or HF Space | Apache-2.0 |
| **Chatterbox Multilingual** (`--chatterbox-url`) | **Ultra-Human Tier** — Native **Turkish** + 23 languages, emotion `--exaggeration`, natural breaths & 5s voice cloning | 24 kHz | Local GPU (`scripts/launch-human-tts.py --engine chatterbox`) or HF Space | MIT |
| **Ahenk VoxCPM2** (`--ahenk-url`) | **Ultra-Human Turkish** — Dedicated 2B Turkish model with 6 emotions, laughter, and authentic Turkish question intonation | 24 kHz | Local GPU / CPU (`Ahenk Cep`) | Apache-2.0 |
| **Kokoro-82M ONNX** (`kokoro-js`) | **Instant WebGPU/CPU** — English (US/UK), Spanish, French, Italian, Portuguese, Japanese, Mandarin, Hindi (54 voices + 256-D blends, `fp32` WebGPU) | 24 kHz | Browser WebGPU/WASM & Node CPU | Apache-2.0 |
| **Piper VITS ONNX** (`piper`) | **Instant Browser WASM / CPU** — **Turkish** (`tr_fahrettin`, `tr_dfki`, `tr_fettah`), German, Arabic, Russian, Polish, Dutch + 30 langs | 22.05 kHz | Browser WASM (`piper-tts-web`) & Local CPU | MIT |

#### 1-Command Ultra-Human Turkish Launch (Local GPU or HF Space)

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

# Option C: Zero-install cloud GPU backend -> upload ./huggingface-space/ to Hugging Face Spaces
```

### 5. MCP Server & Chrome Natural Reader Extension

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

Load `./extensions/chrome-reader/` unpacked in Chrome/Edge (`chrome://extensions`) to listen to any webpage paragraph in natural mastered speech.

---

## Development

```bash
npm install
npm run verify   # strict tsc typecheck + build + node:test suite (42/42 tests)
```

See [CONTRIBUTING.md](./CONTRIBUTING.md) and the full [API & CLI Reference](https://musbabaff.github.io/voxloom/api.html).

## Credits & License

- **VoxLoom** is licensed under the [MIT License](./LICENSE).
- Open-weight models are downloaded or run by the user directly from their upstream projects:
  - [Kokoro-82M ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) (Apache-2.0)
  - [Piper Voices](https://huggingface.co/rhasspy/piper-voices) (MIT / upstream voice licenses)
  - [Qwen3-TTS](https://huggingface.co/Qwen) (Apache-2.0) & [Chatterbox Multilingual](https://huggingface.co/ResembleAI/chatterbox) (MIT)
