# VoxLoom Python SDK (`voxloom`)

Zero-dependency Python 3.10+ client and LiveKit Agents TTS adapter for a local or remote **VoxLoom** speech server (`npx voxloom serve --port 8880`).

## Install

```bash
pip install -e ./sdk/python
```

## Quick Start

```python
from voxloom import VoxLoomClient

client = VoxLoomClient("http://127.0.0.1:8880")

# 1. Speak Turkish or English (-16 LUFS mastered WAV or 8 kHz mu-law telephony)
audio = client.speak(
    "Merhaba! Saat 14:30'da ₺1.250 rapor %85 hızlandı.",
    voice="tr_fahrettin",
    profile="warm",
    environment="radio",
    auto_prosody=True,
)
with open("studio.wav", "wb") as f:
    f.write(audio)

# 2. ElevenLabs 1-line compatible synthesis with timestamps & visemes
el = client.elevenlabs_tts("21m00Tcm4TlvDq8ikWAM", "Hello from Python!", with_timestamps=True)
print("Visemes:", len(el["visemes"]["cues"]))

# 3. NotebookLM-style Article -> Stereo Podcast
podcast_wav = client.podify(text="# AI Audio 2026\nOpen-weight TTS beats robotic cloud speech.", stereo=True)

# 4. Studio Voice Isolator
clean_wav = client.isolate(open("noisy_mic.wav", "rb").read())
```
