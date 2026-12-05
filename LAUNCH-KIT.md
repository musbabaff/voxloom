# VoxLoom v1.0.0 Launch & Distribution Kit

Ready-to-post copy for Hacker News, Reddit, Product Hunt, X, and LinkedIn.

---

## 1. Hacker News (`Show HN`)

**Title:**
`Show HN: VoxLoom v1.0 – Replace ElevenLabs, Voice Isolator & Cloud Dubbing locally ($0/mo, MIT)`

**URL:**
`https://musbabaff.github.io/voxloom/`

**First Comment:**
```text
Hi HN! I just shipped VoxLoom v1.0.0 (MIT, zero runtime npm dependencies) — an open-weight multilingual TTS engine, pure-TypeScript vocal mastering/Voice Isolator stack, and multi-page browser studio designed as a drop-in local replacement for ElevenLabs and OpenAI TTS.

What's in v1.0.0:
- 1-Line Drop-In Server: OpenAI `/v1/audio/speech` (including chunked streaming & SSE) + ElevenLabs `/v1/text-to-speech/:voice_id` (`/stream`, `/with-timestamps`, and zero-dep RFC 6455 bidirectional WebSocket `/stream-input`) + pure-TS G.711 mu-law/A-law 8 kHz for Twilio/SIP.
- `voxloom pull tr_fahrettin` (`ollama pull`-style Hugging Face ONNX downloader with SHA-256 verification) + `voxloom bench` latency/RTF/LUFS benchmark suite.
- DSP v3: Pure-TS Studio Voice Isolator (85 Hz rumble filter + adaptive 15 ms noise-floor soft-knee gate + -16 LUFS mastering), 5 acoustic environments (Booth, FM Radio, Telephone, Hall, ASMR), Auto-Prosody Director, 8 procedural SFX generators, and 15 shareable Voice Recipes.
- 6-Language Spoken Normalizer (Turkish, English, Azerbaijani, German, Spanish, French) + 76 open-weight voices including connectors for Qwen3-TTS, Chatterbox Multilingual, Ahenk 2B Turkish, Orpheus-TTS 3B, Sesame CSM-1B, and F5-TTS / Fish S1.
- Multi-Page Dark/Light Browser Studio (6 UI languages): Voice Studio + Voice Isolator + Barge-In Mic VAD Voice Agent + 9:16 Shorts `.webm` exporter + WSOLA SRT single-file dubbed video exporter + 4-lane Multitrack DAW + Transparent OBS/Twitch Lip-Sync Overlay (`/overlay.html`).
- Official Zero-Dep Python SDK + LiveKit Agents TTS adapter (`sdk/python/`), Discord & Telegram voice bot templates (`examples/`), VS Code & Chrome extensions (`extensions/`), Claude/Cursor voice hooks, MCP server, and 1-click Hugging Face Space template (`huggingface-space/`).

Live Studio: https://musbabaff.github.io/voxloom/
GitHub: https://github.com/musbabaff/voxloom
npm: https://www.npmjs.com/package/voxloom
```

---

## 2. X / LinkedIn (Türkçe)

```text
VoxLoom v1.0.0 yayında! ElevenLabs, Voice Isolator, Video Dublaj ve Podcast stüdyolarına tamamen açık kaynak (MIT), sıfır bağımlılıklı yerel alternatif:

- ElevenLabs HTTP + Çift Yönlü WebSocket + OpenAI Chunked Stream + Twilio 8 kHz mu-law
- `npx voxloom pull tr_fahrettin` (ollama pull gibi tek komutla model indirme) & `voxloom bench`
- DSP v3: Tarayıcıda & CLI'da Voice Isolator (gürültü temizleyici), 5 akustik ortam (Radyo, Telefon, Salon, ASMR), Auto-Prosody, 15 paylaşılabilir ses reçetesi
- 6 dilde konuşma normalleştirici (TR, EN, AZ, DE, ES, FR) + 76 açık ses (Qwen3-TTS, Chatterbox, Orpheus 3B, Sesame CSM-1B, F5-TTS)
- Tarayıcıda Tek Parça Dublajlı Video (.webm), 4 Kanallı Multitrack DAW + SFX, Söz Kesmeli (Barge-In) Sesli Ajan, 9:16 Shorts ve Şeffaf OBS/Twitch Yayıncı Overlay (`/overlay.html`)
- Sıfır bağımlılıklı Python SDK + LiveKit eklentisi, Discord/Telegram sesli botları, VS Code & Chrome eklentileri

Canlı Stüdyo: https://musbabaff.github.io/voxloom/
GitHub: https://github.com/musbabaff/voxloom
```
