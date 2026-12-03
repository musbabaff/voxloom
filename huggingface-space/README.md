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

# VoxLoom Live 2B GPU Backend (Hugging Face Space)

One-click Hugging Face Space running **Chatterbox Multilingual (MIT, native Turkish + 23 languages + 5s voice cloning)** or **Qwen3-TTS (Apache-2.0)** behind an OpenAI + ElevenLabs + VoxLoom Studio compatible FastAPI server with CORS enabled.

## Deploy Your Own Free/ZeroGPU Endpoint
1. Click **Duplicate this Space** on Hugging Face (select a T4 / L4 / ZeroGPU hardware tier).
2. Set `VOXLOOM_ENGINE=chatterbox` (default, MIT) or `VOXLOOM_ENGINE=qwen3` (Apache-2.0).
3. Copy your Space URL (e.g. `https://<user>-voxloom-tts.hf.space`) and paste it into the **VoxLoom Studio -> Cloning & GPU Bridge** panel at `https://musbabaff.github.io/voxloom/studio.html`.
