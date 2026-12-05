from __future__ import annotations

import base64
import json
from typing import Any, Dict, Iterator, Optional
from urllib import error, parse, request


class VoxLoomError(RuntimeError):
    """Raised when a VoxLoom HTTP API request fails."""


class VoxLoomClient:
    """Zero-dependency Python client for the VoxLoom OpenAI + ElevenLabs speech server."""

    def __init__(
        self,
        base_url: str = "http://127.0.0.1:8880",
        api_key: Optional[str] = None,
        timeout: float = 60.0,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.timeout = timeout

    def _headers(self, extra: Optional[Dict[str, str]] = None) -> Dict[str, str]:
        headers = {"Content-Type": "application/json", "User-Agent": "voxloom-python/1.0.0"}
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"
            headers["xi-api-key"] = self.api_key
        if extra:
            headers.update(extra)
        return headers

    def _post_raw(self, path: str, payload: Dict[str, Any]) -> bytes:
        data = json.dumps(payload).encode("utf-8")
        req = request.Request(f"{self.base_url}{path}", data=data, headers=self._headers(), method="POST")
        try:
            with request.urlopen(req, timeout=self.timeout) as resp:
                return resp.read()
        except error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")[:300]
            raise VoxLoomError(f"VoxLoom HTTP {exc.code} on {path}: {detail}") from exc
        except error.URLError as exc:
            raise VoxLoomError(f"Failed to connect to VoxLoom at {self.base_url}: {exc.reason}") from exc

    def _get_json(self, path: str) -> Any:
        req = request.Request(f"{self.base_url}{path}", headers=self._headers(), method="GET")
        try:
            with request.urlopen(req, timeout=self.timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")[:300]
            raise VoxLoomError(f"VoxLoom HTTP {exc.code} on {path}: {detail}") from exc

    def health(self) -> Dict[str, Any]:
        return self._get_json("/health")

    def voices(self, lang: Optional[str] = None) -> Dict[str, Any]:
        qs = f"?lang={parse.quote(lang)}" if lang else ""
        return self._get_json(f"/v1/voices{qs}")

    def recipes(self) -> Dict[str, Any]:
        return self._get_json("/v1/recipes")

    def speak(
        self,
        text: str,
        *,
        voice: Optional[str] = None,
        lang: str = "auto",
        speed: float = 1.0,
        response_format: str = "wav",
        profile: str = "warm",
        environment: Optional[str] = None,
        auto_prosody: bool = False,
        instruct: Optional[str] = None,
    ) -> bytes:
        payload: Dict[str, Any] = {
            "input": text,
            "lang": lang,
            "speed": speed,
            "response_format": response_format,
            "profile": profile,
            "auto_prosody": auto_prosody,
        }
        if voice:
            payload["voice"] = voice
        if environment:
            payload["environment"] = environment
        if instruct:
            payload["instruct"] = instruct
        return self._post_raw("/v1/audio/speech", payload)

    def stream_chunks(
        self,
        text: str,
        *,
        voice: Optional[str] = None,
        lang: str = "auto",
        response_format: str = "pcm",
        chunk_size: int = 4096,
    ) -> Iterator[bytes]:
        payload: Dict[str, Any] = {
            "input": text,
            "lang": lang,
            "response_format": response_format,
            "stream": True,
        }
        if voice:
            payload["voice"] = voice
        data = json.dumps(payload).encode("utf-8")
        req = request.Request(
            f"{self.base_url}/v1/audio/speech",
            data=data,
            headers=self._headers(),
            method="POST",
        )
        with request.urlopen(req, timeout=self.timeout) as resp:
            while True:
                block = resp.read(chunk_size)
                if not block:
                    break
                yield block

    def elevenlabs_tts(
        self,
        voice_id: str,
        text: str,
        *,
        with_timestamps: bool = False,
        output_format: str = "wav",
    ) -> Any:
        suffix = "/with-timestamps" if with_timestamps else ""
        path = f"/v1/text-to-speech/{parse.quote(voice_id)}{suffix}?output_format={parse.quote(output_format)}"
        raw = self._post_raw(path, {"text": text, "model_id": "eleven_multilingual_v2"})
        return json.loads(raw.decode("utf-8")) if with_timestamps else raw

    def dub(self, srt: str, *, voice: str = "tr_fahrettin", max_speedup: float = 1.45) -> bytes:
        return self._post_raw("/v1/dub", {"srt": srt, "voice": voice, "maxSpeedup": max_speedup})

    def podify(self, *, text: Optional[str] = None, url: Optional[str] = None, stereo: bool = True) -> bytes:
        payload: Dict[str, Any] = {"stereo": stereo}
        if url:
            payload["url"] = url
        elif text:
            payload["text"] = text
        return self._post_raw("/v1/podify", payload)

    def isolate(self, wav_bytes: bytes, *, noise_reduction_db: float = -28.0, profile: str = "warm") -> bytes:
        return self._post_raw(
            "/v1/audio/isolate",
            {
                "audioBase64": base64.b64encode(wav_bytes).decode("ascii"),
                "noiseReductionDb": noise_reduction_db,
                "profile": profile,
            },
        )

    def sfx(self, name: str = "whoosh", *, duration_sec: Optional[float] = None) -> bytes:
        payload: Dict[str, Any] = {"name": name}
        if duration_sec is not None:
            payload["durationSec"] = duration_sec
        return self._post_raw("/v1/audio/sfx", payload)
