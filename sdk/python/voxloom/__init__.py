"""Official zero-dependency Python SDK for VoxLoom open-weight multilingual TTS."""

from .client import VoxLoomClient, VoxLoomError
from .livekit_plugin import VoxLoomLiveKitTTS

__version__ = "1.0.0"
__all__ = ["VoxLoomClient", "VoxLoomError", "VoxLoomLiveKitTTS", "__version__"]
