from __future__ import annotations

from dataclasses import dataclass
from typing import Iterator, Optional

from .client import VoxLoomClient


@dataclass
class AudioFrame:
    """Minimal PCM16 audio frame compatible with LiveKit Agents / Pipecat bridges."""

    pcm16: bytes
    sample_rate: int
    channels: int = 1


class VoxLoomLiveKitTTS:
    """
    Lightweight drop-in adapter for LiveKit Agents, Pipecat, and custom Python
    real-time voice pipelines backed by a local VoxLoom server ($0/mo).
    """

    def __init__(
        self,
        base_url: str = "http://127.0.0.1:8880",
        voice: str = "tr_fahrettin",
        lang: str = "auto",
        sample_rate: int = 24000,
        api_key: Optional[str] = None,
    ) -> None:
        self.client = VoxLoomClient(base_url=base_url, api_key=api_key)
        self.voice = voice
        self.lang = lang
        self.sample_rate = sample_rate

    def synthesize_frames(self, text: str, frame_ms: int = 20) -> Iterator[AudioFrame]:
        """Streams chunked PCM16 audio and yields fixed-duration frames (default 20 ms)."""
        bytes_per_frame = int(self.sample_rate * (frame_ms / 1000.0) * 2)
        buf = bytearray()
        for chunk in self.client.stream_chunks(text, voice=self.voice, lang=self.lang, response_format="pcm"):
            buf.extend(chunk)
            while len(buf) >= bytes_per_frame:
                frame_bytes = bytes(buf[:bytes_per_frame])
                del buf[:bytes_per_frame]
                yield AudioFrame(pcm16=frame_bytes, sample_rate=self.sample_rate, channels=1)
        if buf:
            yield AudioFrame(pcm16=bytes(buf), sample_rate=self.sample_rate, channels=1)
