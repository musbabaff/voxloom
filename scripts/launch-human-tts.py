#!/usr/bin/env python3
"""
VoxLoom Ultra-Human Studio Sidecar (Local GPU/CPU Launcher)

Runs state-of-the-art, truly human-realistic open-weight speech models locally
with native 48 kHz Turkish + 23-language support, natural breaths, emotion
control, and zero-shot voice cloning behind a clean HTTP endpoint for `voxloom`:

  # 1. Trendyol-TTS (VoxCPM2 48 kHz Native Turkish Studio — #1 open Turkish realism)
  pip install fastapi uvicorn soundfile voxcpm
  python scripts/launch-human-tts.py --engine trendyol --port 8007
  npx voxloom serve --trendyol-url http://127.0.0.1:8007 --port 8880

  # 2. Chatterbox Multilingual (MIT, Turkish + 23 langs, 5s voice cloning, emotion)
  pip install fastapi uvicorn soundfile chatterbox-tts
  python scripts/launch-human-tts.py --engine chatterbox --port 8004
  npx voxloom serve --chatterbox-url http://127.0.0.1:8004 --port 8880

  # 3. Qwen3-TTS (Apache-2.0, native Turkish + 10 langs, style prompts, 3s cloning)
  pip install fastapi uvicorn soundfile qwen-tts
  python scripts/launch-human-tts.py --engine qwen3 --port 8005
  npx voxloom serve --qwen-url http://127.0.0.1:8005 --port 8880
"""

from __future__ import annotations

import argparse
import base64
import io
import os
import tempfile
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel
import numpy as np
import soundfile as sf
import uvicorn


class TrendyolRequest(BaseModel):
    input: Optional[str] = None
    text: Optional[str] = None
    voice: str = "trendyol_tr"
    lang: str = "tr"
    cfg_value: float = 2.0
    inference_timesteps: int = 16
    reference_audio: Optional[str] = None
    prompt_text: Optional[str] = None


class ChatterboxRequest(BaseModel):
    text: str
    language_id: str = "tr"
    exaggeration: float = 0.55
    cfg_weight: float = 0.45
    reference_audio_filename: Optional[str] = None


class QwenRequest(BaseModel):
    input: str
    voice: str = "qwen3_turkish"
    language: str = "tr"
    instruct: Optional[str] = None
    reference_audio: Optional[str] = None


def add_cors(app: FastAPI) -> None:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-VoxLoom-Backend", "X-VoxLoom-Sample-Rate"],
    )


def decode_reference_audio(ref: Optional[str]) -> tuple[Optional[str], bool]:
    """Accept either a local file path or a base64 data URI from the browser studio."""
    if not ref:
        return None, False
    if ref.startswith("data:") and "," in ref:
        raw = base64.b64decode(ref.split(",", 1)[1])
        tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".wav")
        tmp.write(raw)
        tmp.close()
        return tmp.name, True
    return (ref, False) if os.path.exists(ref) else (None, False)


def create_trendyol_app(model_id: str) -> FastAPI:
    from voxcpm.core import VoxCPM  # type: ignore

    app = FastAPI(title="VoxLoom Trendyol-TTS 48kHz VoxCPM2 Sidecar")
    add_cors(app)
    model = VoxCPM.from_pretrained(
        hf_model_id=model_id,
        load_denoiser=False,
        optimize=True,
    )
    sr = int(getattr(getattr(model, "tts_model", None), "sample_rate", 48000))

    @app.get("/health")
    def health() -> dict[str, object]:
        return {"status": "ok", "engine": "trendyol", "model": model_id, "sample_rate": sr}

    @app.post("/v1/audio/speech")
    @app.post("/tts")
    def synthesize(req: TrendyolRequest) -> Response:
        text = (req.input or req.text or "").strip()
        if not text:
            raise HTTPException(status_code=400, detail="Text is required.")
        ref_path, is_tmp = decode_reference_audio(req.reference_audio)
        try:
            kwargs: dict[str, object] = {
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
            audio = model.generate(**kwargs)
            samples = np.asarray(audio, dtype=np.float32).squeeze()
            buf = io.BytesIO()
            sf.write(buf, samples, sr, format="WAV", subtype="PCM_16")
            return Response(
                content=buf.getvalue(),
                media_type="audio/wav",
                headers={"X-VoxLoom-Backend": "trendyol", "X-VoxLoom-Sample-Rate": str(sr)},
            )
        except Exception as exc:
            raise HTTPException(status_code=500, detail=str(exc)) from exc
        finally:
            if is_tmp and ref_path:
                try:
                    os.unlink(ref_path)
                except OSError:
                    pass

    return app


def create_chatterbox_app(device: str) -> FastAPI:
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS  # type: ignore

    app = FastAPI(title="VoxLoom Chatterbox Multilingual Sidecar")
    add_cors(app)
    model = ChatterboxMultilingualTTS.from_pretrained(device=device)

    @app.get("/health")
    def health() -> dict[str, object]:
        return {"status": "ok", "engine": "chatterbox", "sample_rate": int(getattr(model, "sr", 24000))}

    @app.post("/tts")
    def synthesize(req: ChatterboxRequest) -> Response:
        ref_path, is_tmp = decode_reference_audio(req.reference_audio_filename)
        try:
            kwargs = {
                "language_id": req.language_id,
                "exaggeration": req.exaggeration,
                "cfg_weight": req.cfg_weight,
            }
            if ref_path:
                kwargs["audio_prompt_path"] = ref_path
            wav = model.generate(req.text, **kwargs)
            buf = io.BytesIO()
            sf.write(buf, wav.squeeze(0).cpu().numpy(), model.sr, format="WAV")
            return Response(content=buf.getvalue(), media_type="audio/wav")
        except Exception as exc:
            raise HTTPException(status_code=500, detail=str(exc)) from exc
        finally:
            if is_tmp and ref_path:
                try:
                    os.unlink(ref_path)
                except OSError:
                    pass

    return app


def create_qwen3_app(device: str, model_id: str) -> FastAPI:
    import torch  # type: ignore
    from qwen_tts import Qwen3TTSModel  # type: ignore

    app = FastAPI(title="VoxLoom Qwen3-TTS Sidecar")
    add_cors(app)
    dtype = torch.bfloat16 if device != "cpu" else torch.float32
    model = Qwen3TTSModel.from_pretrained(model_id, device_map=device, dtype=dtype)

    lang_map = {
        "tr": "Turkish",
        "en": "English",
        "de": "German",
        "fr": "French",
        "es": "Spanish",
        "it": "Italian",
        "pt": "Portuguese",
        "ja": "Japanese",
        "zh": "Chinese",
        "ko": "Korean",
        "ru": "Russian",
    }

    @app.get("/health")
    def health() -> dict[str, object]:
        return {"status": "ok", "engine": "qwen3", "model": model_id}

    @app.post("/v1/audio/speech")
    def synthesize(req: QwenRequest) -> Response:
        ref_path, is_tmp = decode_reference_audio(req.reference_audio)
        try:
            language = lang_map.get(req.language.lower().split("-")[0], "Auto")
            if ref_path:
                wavs, sr = model.generate_voice_clone(
                    text=req.input,
                    language=language,
                    ref_audio=ref_path,
                )
            else:
                wavs, sr = model.generate_custom_voice(
                    text=req.input,
                    language=language,
                    speaker="Vivian",
                    instruct=req.instruct or "Speak warmly and naturally with realistic human cadence.",
                )
            buf = io.BytesIO()
            sf.write(buf, wavs[0], sr, format="WAV")
            return Response(content=buf.getvalue(), media_type="audio/wav")
        except Exception as exc:
            raise HTTPException(status_code=500, detail=str(exc)) from exc
        finally:
            if is_tmp and ref_path:
                try:
                    os.unlink(ref_path)
                except OSError:
                    pass

    return app


def main() -> None:
    parser = argparse.ArgumentParser(description="Launch an ultra-human open-weight TTS sidecar for VoxLoom.")
    parser.add_argument("--engine", choices=["trendyol", "chatterbox", "qwen3"], default="trendyol")
    parser.add_argument("--device", default="cuda")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8007)
    parser.add_argument("--model", default="")
    args = parser.parse_args()

    if args.engine == "trendyol":
        app = create_trendyol_app(args.model or "Trendyol/Trendyol-TTS")
    elif args.engine == "chatterbox":
        app = create_chatterbox_app(args.device)
    else:
        app = create_qwen3_app(args.device, args.model or "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice")
    uvicorn.run(app, host=args.host, port=args.port)


if __name__ == "__main__":
    main()
