# Training Your Own Custom `VoxLoom-TR-v1` (48 kHz Turkish Model)

To achieve permanent **ElevenLabs v3 parity** with your own signature Turkish voice, VoxLoom ships a complete, reproducible **48 kHz `openbmb/VoxCPM2` LoRA fine-tuning pipeline** derived from the verified `Trendyol/Trendyol-TTS` recipe (`r=64`, `alpha=64`, `out_sample_rate=48000`, `2,000` steps on a single 24 GB GPU such as RTX 3090/4090 or A10G/L4).

## Step 1 — Prepare 48 kHz Turkish Speech Manifests
```bash
pip install datasets soundfile numpy
# Option A: Open Hugging Face Turkish TTS dataset
python training/prepare_tr_dataset.py --dataset AlicanKiraz0/TR-Voice-TTS --out data --max-clips 4000

# Option B: Your own studio microphone recordings (folder containing wavs + metadata.csv `clip01.wav|Merhaba...`)
python training/prepare_tr_dataset.py --local-dir ./my_voice_clips --out data
```

## Step 2 — Train `VoxLoom-TR-v1` LoRA & Publish to Hugging Face
```bash
pip install voxcpm torch torchaudio soundfile huggingface_hub pyyaml
huggingface-cli login
python training/train_voxloom_tr.py --config training/voxloom_tr_lora.yaml --push-repo <your-user>/voxloom-tr-v1
```

## Step 3 — Serve Your Model Everywhere (CLI, OpenAI API, ElevenLabs API & Web Studio)
```bash
python scripts/launch-human-tts.py --engine trendyol --model <your-user>/voxloom-tr-v1 --port 8007
npx voxloom serve --trendyol-url http://127.0.0.1:8007 --port 8880
```
Or deploy it to a free Hugging Face Space in 1 command:
```bash
python scripts/deploy-hf-space.py --repo <your-user>/voxloom-2b-tts --engine trendyol
```
