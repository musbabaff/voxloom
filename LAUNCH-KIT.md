# VoxLoom v0.3.0 Launch & Distribution Kit

Ready-to-post copy for community platforms where human accounts are required.

---

## 1. Hacker News (`Show HN`)

**Title:**
`Show HN: VoxLoom – Open-source TTS studio with in-browser Turkish/EN ONNX, de-esser, latent blending & SRT`

**URL:**
`https://musbabaff.github.io/voxloom/`

**First Comment:**
```text
Hi HN! I built VoxLoom (MIT, zero runtime npm dependencies) because most open-source TTS demos still sound metallic or robotic—usually because of what happens before and after the neural model:

1. Raw symbols go straight to the model (dates, currencies, percentages, Turkish suffixes like "1995'te" / "14:30'da", acronyms like K8s/PostgreSQL).
2. Quantized WebGPU buzz + harsh 6-8 kHz sibilance + abrupt digital dead air between chunks.

VoxLoom v0.3.0 includes:
- Live Browser Studio (zero install): real in-browser Turkish Piper ONNX WASM + full fp32 WebGPU Kokoro-82M, instant Dry vs. Warm Studio / Intimate Podcast DSP switching, 256-float latent style-vector Voice Designer, Stereo Podcast renderer, 5s Mic Cloning Booth, and live Pronunciation Lexicon editor.
- Pure-TypeScript DSP v2: close-mic warmth EQ, split-band 5.5-8.8 kHz dynamic de-esser, 2.4:1 RMS vocal compressor, subtle vocal-booth early reflections, breath/sigh envelopes, and ITU-R BS.1770 -16 LUFS / -1.0 dBTP limiting.
- Production server & CLI: OpenAI-compatible `POST /v1/audio/speech`, low-latency SSE `POST /v1/audio/stream`, automatic SRT/VTT subtitles, SHA-256 disk/RAM cache, `voxloom podcast --stereo --bed music.wav`, `voxloom audiobook book.md`, `voxloom doctor`, Docker Compose, MCP stdio server, and an unpacked Chrome Natural Reader extension.
- First-class local GPU connectors for 2026 2B human-parity open models: Qwen3-TTS (Apache-2.0), Chatterbox Multilingual (MIT), and Ahenk VoxCPM2 Turkish.

Repo: https://github.com/musbabaff/voxloom
npm: https://www.npmjs.com/package/voxloom
```

---

## 2. Reddit (`r/LocalLLaMA`, `r/opensource`, `r/typescript`, `r/MachineLearning`)

**Title:**
`I built VoxLoom (MIT, 0 runtime deps): an open-source TTS studio & OpenAI speech API with in-browser Turkish/EN ONNX, true 256-D latent voice blending, de-esser + booth DSP, stereo podcasts, SRT subtitles, and Qwen3-TTS / Chatterbox support`

**Body:**
```markdown
Tired of robotic browser/Google TTS and per-character cloud voice billing, I built **VoxLoom** (`npm i voxloom`), a zero-dependency TypeScript/Node TTS engine + live browser studio:

- **Live Studio (no login, runs locally in browser):** https://musbabaff.github.io/voxloom/
- **GitHub (MIT):** https://github.com/musbabaff/voxloom
- **npm:** https://www.npmjs.com/package/voxloom

### What's inside v0.3.0
- **Live Browser Workbench:**
  - **Audition Desk:** Real in-browser Turkish ONNX (Piper WASM) + fp32 WebGPU Kokoro-82M, dual Waveform / 32-band FFT Spectrum scope, live karaoke chunk sync, one-click `.SRT` export, and instant Dry vs. Mastered DSP profile comparison.
  - **256-D Latent Voice Designer:** Fetches real `510x256` Float32 Kokoro voice tensors and interpolates in latent style space (single-pass decode, zero chorus phasing).
  - **Stereo Podcast Studio:** Multi-speaker equal-power stereo panning (Host left / Guest right) + 2ch WAV + SRT export.
  - **5s Mic Cloning Booth** & **Pronunciation Lexicon Studio**.
- **2026 SOTA Local GPU Connectors:** Drop-in support + 1-command launcher (`scripts/launch-human-tts.py`) for **Qwen3-TTS** (Apache-2.0), **Chatterbox Multilingual** (MIT), and **Ahenk VoxCPM2** (2B Turkish).
- **CLI & Ecosystem:** `voxloom doctor`, `voxloom podcast --stereo --bed music.wav`, `voxloom audiobook book.md`, SSE `/v1/audio/stream`, SHA-256 audio cache, Docker Compose, MCP server for Claude Desktop/Cursor, and an unpacked Chrome Natural Reader extension.

Feedback and PRs welcome!
```

---

## 3. Product Hunt / X / LinkedIn (Türkçe & İngilizce Kısa Tanıtım)

**Türkçe (X / LinkedIn):**
```text
Google TTS ve robotik tarayıcı seslerinden bıkanlar için tamamen açık kaynak (MIT) VoxLoom v0.3.0 yayında!

- Tarayıcıda sıfır kurulumla gerçek Türkçe Sinir Ağı ONNX + fp32 WebGPU Kokoro
- 256-D Latent Ses Tasarımcısı, Stereo Podcast Stüdyosu, 5 sn Mikrofon Ses Klonlama ve Telaffuz Sözlüğü
- Saf TypeScript Stüdyo DSP: Dinamik De-Esser, kabin ambıyansı, -16 LUFS mastering + otomatik SRT/VTT altyazı
- Yerel GPU'da Qwen3-TTS, Chatterbox Multilingual ve Ahenk 2B Türkçe desteği + OpenAI uyumlu API + Chrome eklentisi

Canlı Stüdyo: https://musbabaff.github.io/voxloom/
GitHub: https://github.com/musbabaff/voxloom
npm: npx voxloom doctor
```
