# VoxLoom v0.6.0 Launch & Distribution Kit

Ready-to-post copy for Hacker News, Reddit, Product Hunt, X, and LinkedIn (human-account channels).

---

## 1. Hacker News (`Show HN`)

**Title:**
`Show HN: VoxLoom – Replace ElevenLabs with 1 line of code ($0/mo, local MIT TTS + browser studio)`

**URL:**
`https://musbabaff.github.io/voxloom/`

**First Comment:**
```text
Hi HN! I built VoxLoom (MIT, zero runtime npm dependencies) to solve two frustrations with TTS:
1. Paying cloud per-character fees for ElevenLabs / OpenAI Speech APIs.
2. Open-source TTS demos still sounding metallic or robotic because raw symbols go straight to the model and chunks lack studio de-essing, room tone, and loudness mastering.

With VoxLoom v0.6.0 you can drop it in as a 1-line local replacement for both ElevenLabs (`/v1/text-to-speech/:voice_id`, `/stream`, `/with-timestamps`) and OpenAI (`/v1/audio/speech`, SSE `/v1/audio/stream`) — or open the multi-page browser studio directly with zero install:

- Live Multi-Page Browser Studio (EN / TR / AZ / DE / ES / FR):
  * Voice Studio: in-browser Turkish Piper WASM + fp32 WebGPU Kokoro, instant Dry vs. Warm/Intimate DSP, 256-D latent voice blending, 5s mic cloning booth, live voice assistant, and zero-server 9:16 vertical Shorts/Reels `.webm` video export with live oscilloscope + karaoke captions.
  * Dubbing & Podify Suite: drag-and-drop SRT video dubber with pure-TS pitch-preserving WSOLA time-stretching, NotebookLM-style article/URL -> 2-speaker stereo podcast producer, and a Blind A/B Voice Arena.
  * Voice Library & Mastering Bench: searchable 71-voice catalog + interactive 4-stage acoustic mastering bench.
- Game Dev & Coding Agent Features:
  * 15-shape Oculus/Unity/Godot/Live2D lip-sync visemes JSON (`--visemes out.visemes.json`).
  * 1-command coding-agent voice notifications (`npx voxloom hook install --target claude|cursor|shell`).
- Ultra-Human 2B GPU Backends:
  * Native connectors + 1-click Hugging Face Space template (`./huggingface-space/`) for Qwen3-TTS (Apache-2.0), Chatterbox Multilingual (MIT), and Ahenk VoxCPM2 Turkish.

Live Studio: https://musbabaff.github.io/voxloom/
GitHub: https://github.com/musbabaff/voxloom
npm: https://www.npmjs.com/package/voxloom
```

---

## 2. Reddit (`r/LocalLLaMA`, `r/opensource`, `r/typescript`, `r/gamedev`)

**Title:**
`Replace ElevenLabs with 1 line of code ($0/mo, MIT): VoxLoom v0.6.0 adds ElevenLabs drop-in API, WSOLA SRT video dubbing, NotebookLM-style stereo podify, Unity/Godot lip-sync visemes, Claude Code voice hooks & 6-language Browser Studio`

**Body:**
```markdown
Tired of robotic browser/Google TTS and monthly ElevenLabs bills, I built **VoxLoom** (`npm i voxloom`), a zero-dependency TypeScript/Node TTS engine + dark anodized multi-page browser studio:

- **Live Multi-Page Studio (zero install, 6 languages):** https://musbabaff.github.io/voxloom/
- **GitHub (MIT):** https://github.com/musbabaff/voxloom
- **npm:** https://www.npmjs.com/package/voxloom

### What's new in v0.4.0 – v0.6.0
1. **1-Line ElevenLabs & OpenAI Drop-In Server:** `POST /v1/text-to-speech/:voice_id` (+ `/stream` & `/with-timestamps`) and `POST /v1/audio/speech` (+ SSE `/v1/audio/stream`) with built-in SHA-256 disk/RAM cache.
2. **WSOLA SRT Video Dubbing (`voxloom dub` + Browser Suite):** Drop an `.srt` file, synthesize each cue in natural Turkish/English, and automatically time-stretch each cue with pitch-preserving WSOLA so it lands inside its subtitle slot.
3. **NotebookLM-Style Stereo Podcast Generator (`voxloom podify`):** Paste a URL or Markdown article -> 2-speaker Host/Guest stereo podcast with `-18 dB` music bed ducking + `.srt` captions (offline deterministic or local Ollama).
4. **Browser 9:16 Vertical Shorts/Reels `.webm` Exporter:** Render a shareable dark oscilloscope + karaoke-caption talking clip directly in Canvas + MediaRecorder (zero server cost).
5. **Unity / Unreal / Godot / Live2D Lip-Sync Visemes (`--visemes out.visemes.json`):** 15-shape Oculus viseme cues + 40 fps openness curve.
6. **Coding Agent Voice Hooks (`npx voxloom hook install --target claude|cursor|shell`):** Let Claude Code or Cursor tell you aloud when tests finish or approval is needed.
7. **1-Click Hugging Face Space 2B GPU Backend (`./huggingface-space/`):** Deploy Chatterbox Multilingual (MIT) or Qwen3-TTS (Apache-2.0) for human-parity Turkish + 23 languages and paste the Space URL into the Browser Studio.

Feedback, benchmarks, and PRs welcome!
```

---

## 3. X / LinkedIn (Türkçe & İngilizce)

**Türkçe:**
```text
ElevenLabs'e aylık yüzlerce dolar ödemeden 1 satır kodla yerel, tamamen açık kaynak (MIT) alternatife geçin: VoxLoom v0.6.0 yayında!

Neler eklendi?
- Birebir ElevenLabs (/v1/text-to-speech/:voice_id) + OpenAI API sunucusu ($0/ay)
- WSOLA zaman-senkronlu SRT Video Dublaj Stüdyosu (ses tonunu bozmadan altyazıya sığdırır)
- NotebookLM tarzı Makale/URL -> 2 Kişilik Stereo Podcast üretici (voxloom podify)
- Tarayıcıda tek tıkla 9:16 Shorts/Reels/TikTok konuşan video (.webm) çıktısı
- Unity / Godot / VTuber dudak senkronu (Viseme JSON + canlı ağız göstergesi)
- Claude Code & Cursor sesli bildirim eklentisi (npx voxloom hook install)
- 6 dil destekli (TR, EN, AZ, DE, ES, FR) yeni profesyonel karanlık stüdyo arayüzü + 1 tıkla Hugging Face Space 2B Türkçe GPU köprüsü

Canlı Stüdyo: https://musbabaff.github.io/voxloom/
GitHub: https://github.com/musbabaff/voxloom
```
