"""VoxLoom Hugging Face Space 2B Human TTS Server (Trendyol-TTS 48kHz / Chatterbox Multilingual / Qwen3-TTS)."""
import base64
import io
import os
import tempfile
from typing import Optional

import numpy as np
import soundfile as sf
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel

ENGINE = os.environ.get("VOXLOOM_ENGINE", "trendyol").lower()
MODEL_ID = os.environ.get("VOXLOOM_MODEL_ID", "")

app = FastAPI(title="VoxLoom 2B Human TTS Space", version="1.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-VoxLoom-Backend", "X-VoxLoom-Voice", "X-VoxLoom-Lang", "X-VoxLoom-Sample-Rate"],
)

_model = None


def get_model():
    global _model
    if _model is not None:
        return _model
    import torch

    device = "cuda" if torch.cuda.is_available() else "cpu"
    if ENGINE == "trendyol":
        from voxcpm.core import VoxCPM

        _model = VoxCPM.from_pretrained(
            hf_model_id=MODEL_ID or "Trendyol/Trendyol-TTS",
            load_denoiser=False,
            optimize=True,
        )
    elif ENGINE == "qwen3":
        from qwen_tts import Qwen3TTSModel

        _model = Qwen3TTSModel.from_pretrained(
            MODEL_ID or "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice",
            device_map=device,
        )
    else:
        from chatterbox.mtl_tts import ChatterboxMultilingualTTS

        _model = ChatterboxMultilingualTTS.from_pretrained(device=device)
    return _model


class SpeechRequest(BaseModel):
    input: Optional[str] = None
    text: Optional[str] = None
    voice: Optional[str] = "trendyol_tr"
    lang: Optional[str] = "tr"
    exaggeration: float = 0.55
    cfg_weight: float = 0.5
    cfg_value: float = 2.0
    inference_timesteps: int = 16
    instruct: Optional[str] = None
    reference_audio: Optional[str] = None
    prompt_text: Optional[str] = None


def decode_ref_audio(ref: Optional[str]) -> Optional[str]:
    if not ref:
        return None
    if ref.startswith("data:") and "," in ref:
        raw = base64.b64decode(ref.split(",", 1)[1])
        tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".wav")
        tmp.write(raw)
        tmp.close()
        return tmp.name
    return ref if os.path.exists(ref) else None


@app.get("/")
@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "voxloom-hf-space",
        "engine": ENGINE,
        "version": "1.1.0",
        "voices": 82,
        "sample_rate": 48000 if ENGINE == "trendyol" else 24000,
    }


def _synthesize_core(req: SpeechRequest, voice_override: Optional[str] = None) -> Response:
    text = (req.input or req.text or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text is required.")
    model = get_model()
    ref_path = decode_ref_audio(req.reference_audio)
    try:
        if ENGINE == "trendyol":
            kwargs = {
                "text": text,
                "cfg_value": req.cfg_value,
                "inference_timesteps": req.inference_timesteps,
                "max_len": 4096,
                "normalize": True,
                "denoise": False,
            }
            if ref_path:
                kwargs["prompt_wav_path"] = ref_path
                if req.prompt_text:
                    kwargs["prompt_text"] = req.prompt_text
            wav = model.generate(**kwargs)
            samples = np.asarray(wav, dtype=np.float32).squeeze()
            sr = int(getattr(getattr(model, "tts_model", None), "sample_rate", 48000))
        elif ENGINE == "qwen3":
            wav, sr = model.generate_custom_voice(
                text=text,
                language=req.lang or "Turkish",
                instruct=req.instruct or "Warm natural studio narrator",
            )
            samples = np.asarray(wav, dtype=np.float32).squeeze()
        else:
            wav = model.generate(
                text,
                language_id=(req.lang or "tr")[:2].lower(),
                exaggeration=req.exaggeration,
                cfg_weight=req.cfg_weight,
                audio_prompt_path=ref_path,
            )
            samples = wav.squeeze().detach().cpu().numpy().astype(np.float32)
            sr = int(getattr(model, "sr", 24000))
    finally:
        if ref_path and req.reference_audio and req.reference_audio.startswith("data:"):
            try:
                os.unlink(ref_path)
            except OSError:
                pass

    buf = io.BytesIO()
    sf.write(buf, samples, sr, format="WAV", subtype="PCM_16")
    return Response(
        content=buf.getvalue(),
        media_type="audio/wav",
        headers={
            "X-VoxLoom-Backend": ENGINE,
            "X-VoxLoom-Voice": voice_override or req.voice or ENGINE,
            "X-VoxLoom-Lang": req.lang or "tr",
            "X-VoxLoom-Sample-Rate": str(sr),
        },
    )


@app.post("/v1/audio/speech")
@app.post("/tts")
def synthesize(req: SpeechRequest):
    return _synthesize_core(req)


@app.post("/v1/text-to-speech/{voice_id}")
def elevenlabs_compat(voice_id: str, req: SpeechRequest):
    return _synthesize_core(req, voice_override=voice_id)
