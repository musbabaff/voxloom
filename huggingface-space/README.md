---
title: VoxLoom 2B Human TTS Engine
emoji: 🎙️
colorFrom: red
colorTo: gray
sdk: docker
app_port: 7860
pinned: false
license: mit
---

# VoxLoom Live 2B Human TTS Backend (Hugging Face Space)

One-click Hugging Face Space running **ElevenLabs-parity open-weight speech engines** behind a unified **OpenAI + ElevenLabs + VoxLoom Studio** FastAPI server with CORS enabled:

| `VOXLOOM_ENGINE` | Model | Sample Rate | Strengths |
|---|---|---|---|
| `trendyol` *(default)* | `Trendyol/Trendyol-TTS` (`VoxCPM2`) | **48 kHz** | #1 most natural open-weight Turkish speech, studio cadence, zero-shot cloning |
| `chatterbox` | `ResembleAI/chatterbox-multilingual` | 24 kHz | MIT license, Turkish + 23 languages, emotion exaggeration, 5s voice cloning |
| `qwen3` | `Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice` | 24 kHz | Apache-2.0, Turkish + 10 languages, natural-language vocal acting prompts |

## One-Command Deploy to Your Own HF Space
```bash
pip install huggingface_hub
huggingface-cli login
python scripts/deploy-hf-space.py --repo <your-hf-username>/voxloom-2b-tts --engine trendyol
```

Then paste `https://<your-hf-username>-voxloom-2b-tts.hf.space` into **VoxLoom Studio → HD 2B Bridge** at `https://musbabaff.github.io/voxloom/studio.html`!
