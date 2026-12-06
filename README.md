# VoxLoom v1.1.0

[![CI](https://github.com/musbabaff/voxloom/actions/workflows/ci.yml/badge.svg)](https://github.com/musbabaff/voxloom/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/voxloom.svg)](https://www.npmjs.com/package/voxloom)
[![License: MIT](https://img.shields.io/badge/License-MIT-111316.svg)](./LICENSE)
[![Live Studio](https://img.shields.io/badge/Live_Studio-v1.1.0_Console-C93810.svg)](https://musbabaff.github.io/voxloom/)

**Replace ElevenLabs, OpenAI TTS, Voice Isolator & Cloud Dubbing with 1 line of code (`baseURL: http://127.0.0.1:8880`) — `$0/mo`, local-first, MIT, zero runtime npm dependencies.**

VoxLoom v1.1.0 introduces the **Neural Realism Core**: **82 open-weight voices**, **Zerre-TR 24 kHz (8.5 MB Apache-2.0)** & **Kikiri Turkish Kokoro-82M** running live in the browser, **100% client-side 5-second zero-shot voice cloning** via **Kyutai Pocket TTS + Mimi 24 kHz Web Worker**, **`Trendyol/Trendyol-TTS` 48 kHz VoxCPM2** backend + one-command Hugging Face Space deployer, **150+ Turkish phonetic G2P & loanword rules**, **morphological Turkish stress G2P**, **equal-power crossfade stitching**, **gapless browser chunk streaming**, and a complete **`VoxLoom-TR-v1` 48 kHz LoRA training kit (`training/`)**.

- **[Overview & Quick Audition →](https://musbabaff.github.io/voxloom/)**
- **[Voice Studio (Zerre 24kHz TR, Kikiri Kokoro-TR, Browser Pocket TTS Cloning, 256-D Blending, Recipes, Voice Isolator, 9:16 Shorts) →](https://musbabaff.github.io/voxloom/studio.html)**
- **[Dubbing, Podify, Multitrack DAW+SFX & Blind Arena →](https://musbabaff.github.io/voxloom/dubbing.html)**
- **[82-Voice Catalog & 4-Stage Mastering Bench →](https://musbabaff.github.io/voxloom/voices.html)**
- **[OBS Studio / Twitch Transparent Lip-Sync Overlay →](https://musbabaff.github.io/voxloom/overlay.html)**
- **[Full API, WebSocket, CLI, Python SDK & Bots Reference →](https://musbabaff.github.io/voxloom/api.html)**

![VoxLoom Studio Preview](./docs/og.png)

---

## Everything Included in v1.1.0

| Pillar | Capabilities |
|---|---|
| **v1.1.0 Neural Realism Core** | **Zerre-TR 24 kHz (8.5 MB int8 Apache-2.0)** with neural stress & pitch dynamics, **Kikiri Turkish Kokoro-82M (`tf_nisan`)**, **Kyutai Pocket TTS + Mimi 24 kHz Web Worker** for **100% browser-side 5s zero-shot voice cloning**, **`Trendyol/Trendyol-TTS` 48 kHz VoxCPM2** backend + HF Space, **Turkish morphological stress G2P + 150-term phonetic lexicon**, **equal-power crossfade**, **22 kHz harmonic air exciter**, and **`training/` VoxLoom-TR-v1 LoRA pipeline** |
| **Drop-In APIs & Zero-Latency Streaming** | OpenAI `POST /v1/audio/speech` (`stream: true` chunked HTTP + SSE `/v1/audio/stream`) + ElevenLabs `POST /v1/text-to-speech/:voice_id` (`/stream`, `/with-timestamps`) + **RFC 6455 Bidirectional WebSocket** `WS /v1/text-to-speech/:voice_id/stream-input` |
| **Telephony, Bots & Model Management** | Pure-TS **G.711 µ-law & A-law 8 kHz** (Twilio/SIP ready), optional ffmpeg `mp3`/`opus` (Telegram/WhatsApp), **`npx voxloom pull tr_fahrettin`** (`ollama pull`-style Hugging Face downloader with SHA-256), **`npx voxloom bench`** latency/LUFS benchmark |
| **DSP v3 Studio Realism** | **Voice Isolator** (`voxloom isolate`, `POST /v1/audio/isolate`), **5 Acoustic Environments** (`booth`, `radio`, `telephone`, `hall`, `asmr`), **Auto-Prosody Director** (breaths + micro-tempo), dynamic de-esser, `-16.0 LUFS` / `-1.0 dBTP` limiting, **8 procedural SFX** (`whoosh`, `chime`, `applause`, `rain`, `typewriter`, `door`, `heartbeat`), **15 shareable Voice Recipes** |
| **6-Language Normalizer** | Native spoken expansion for **Turkish (`tr`)**, **English (`en`)**, **Azerbaijani (`az`)**, **German (`de`)**, **Spanish (`es`)**, and **French (`fr`)** — suffix-aware numbers, currencies (`₺`, `₼`, `$`, `€`, `£`), times, dates, percentages, and technical lexicons |
| **2026 Human-Parity Backends** | Connectors for **Qwen3-TTS** (Apache-2.0), **Chatterbox Multilingual** (MIT), **Ahenk VoxCPM2** (2B Turkish), **Orpheus-TTS 3B** (`<laugh>`, `<sigh>`), **Sesame CSM-1B** (dialogue context), **F5-TTS / Fish Speech S1**, plus instant browser/CPU **Kokoro-82M** & **Piper VITS** |
| **Creator Studio & Ecosystem** | Browser **9:16 Shorts `.webm` Exporter**, **Single-File Dubbed Video `.webm`**, **Multitrack 4-Lane DAW**, **Barge-In Mic VAD Voice Agent**, **OBS Transparent Streamer Overlay (`/overlay.html`)**, **Python SDK + LiveKit Plugin (`sdk/python/`)**, **Discord & Telegram Bots (`examples/`)**, **VS Code (`extensions/vscode-voxloom/`)** & **Chrome (`extensions/chrome-reader/`)** extensions, **Claude/Cursor Voice Hooks**, **MCP Server** & **Hugging Face Space (`huggingface-space/`)** |

---

## Quick Start

```bash
# 1. Pull a Piper voice model automatically (like ollama pull)
npx voxloom pull tr_fahrettin

# 2. Start OpenAI + ElevenLabs HTTP, Chunked Stream, SSE & Bidirectional WebSocket server
npx voxloom serve --port 8880 --cache-dir .voxloom-cache

# 3. Speak with Auto-Prosody, FM Radio environment, SRT captions & Unity/Godot lip-sync visemes
npx voxloom speak "Saat 14:30'da ₺1.250 rapor %85 hızlandı." \
  --voice tr_fahrettin --profile warm --env radio --auto-prosody \
  --out intro.wav --srt intro.srt --visemes intro.visemes.json

# 4. Clean a noisy microphone recording with pure-TS Studio Voice Isolator
npx voxloom isolate noisy_mic.wav --out clean_studio.wav

# 5. Dub an SRT file with pitch-safe WSOLA time-stretching or Podify an article
npx voxloom dub captions.srt --voice tr_fahrettin --out dubbed.wav
npx voxloom podify article.md --stereo --out podcast.wav --srt podcast.srt

# 6. Give Claude Code or Cursor a natural voice & run latency/LUFS benchmarks
npx voxloom hook install --target claude --voice tr_fahrettin --lang tr
npx voxloom bench
```

### Python SDK & LiveKit Agents (`./sdk/python`)

```python
from voxloom import VoxLoomClient, VoxLoomLiveKitTTS

client = VoxLoomClient("http://127.0.0.1:8880")
wav = client.speak("Salam! Saat 14:30-da 150 ₼ yeniləmə hazırdır.", lang="az", auto_prosody=True)
```

---

## Development & Verification

```bash
npm install
npm run verify                             # strict tsc + build + 50/50 node:test suite
python -m unittest discover -s sdk/python/tests -v
```

Licensed under the [MIT License](./LICENSE). Built by [Mustafa Babayev](https://github.com/musbabaff).
