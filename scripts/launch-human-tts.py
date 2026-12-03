#!/usr/bin/env python3
"""
VoxLoom Ultra-Human Studio Sidecar (Optional GPU/CPU Launcher)

Runs state-of-the-art, truly lifelike open-weight speech models locally with
native Turkish + 23-language support, natural breaths, emotion control, and
zero-shot voice cloning, exposing a clean HTTP endpoint for `voxloom`:

  # 1. Chatterbox Multilingual (MIT, Turkish + 23 langs, 5s voice cloning, emotion)
  pip install fastapi uvicorn soundfile chatterbox-tts
  python scripts/launch-human-tts.py --engine chatterbox --port 8004
  npx voxloom serve --chatterbox-url http://127.0.0.1:8004 --port 8880

  # 2. Qwen3-TTS (Apache-2.0, native Turkish + 10 langs, style prompts, 3s cloning)
  pip install fastapi uvicorn soundfile qwen-tts
  python scripts/launch-human-tts.py --engine qwen3 --port 8005
  npx voxloom serve --qwen-url http://127.0.0.1:8005 --port 8880
"""

from __future__ import annotations

import argparse
import io
import os
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel
import soundfile as sf
import uvicorn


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


def create_chatterbox_app(device: str) -> FastAPI:
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS  # type: ignore

    app = FastAPI(title="VoxLoom Chatterbox Multilingual Sidecar")
    model = ChatterboxMultilingualTTS.from_pretrained(device=device)

    @app.post("/tts")
    def synthesize(req: ChatterboxRequest) -> Response:
        try:
            kwargs = {
                "language_id": req.language_id,
                "exaggeration": req.exaggeration,
                "cfg_weight": req.cfg_weight,
            }
            if req.reference_audio_filename and os.path.exists(req.reference_audio_filename):
                kwargs["audio_prompt_path"] = req.reference_audio_filename
            wav = model.generate(req.text, **kwargs)
            buf = io.BytesIO()
            sf.write(buf, wav.squeeze(0).cpu().numpy(), model.sr, format="WAV")
            return Response(content=buf.getvalue(), media_type="audio/wav")
        except Exception as exc:
            raise HTTPException(status_code=500, detail=str(exc)) from exc

    return app


def create_qwen3_app(device: str, model_id: str) -> FastAPI:
    import torch  # type: ignore
    from qwen_tts import Qwen3TTSModel  # type: ignore

    app = FastAPI(title="VoxLoom Qwen3-TTS Sidecar")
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

    @app.post("/v1/audio/speech")
    def synthesize(req: QwenRequest) -> Response:
        try:
            language = lang_map.get(req.language.lower().split("-")[0], "Auto")
            if req.reference_audio and os.path.exists(req.reference_audio):
                wavs, sr = model.generate_voice_clone(
                    text=req.input,
                    language=language,
                    ref_audio=req.reference_audio,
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

    return app


def main() -> None:
    parser = argparse.ArgumentParser(description="Launch an ultra-human open-weight TTS sidecar for VoxLoom.")
    parser.add_argument("--engine", choices=["chatterbox", "qwen3"], default="chatterbox")
    parser.add_argument("--device", default="cuda")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8004)
    parser.add_argument("--model", default="Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice")
    args = parser.parse_args()

    app = (
        create_chatterbox_app(args.device)
        if args.engine == "chatterbox"
        else create_qwen3_app(args.device, args.model)
    )
    uvicorn.run(app, host=args.host, port=args.port)


if __name__ == "__main__":
    main()
