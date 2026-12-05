import json
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer

from voxloom import VoxLoomClient, VoxLoomLiveKitTTS


class _MockVoxLoomHandler(BaseHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:  # noqa: A002
        return

    def do_GET(self) -> None:
        if self.path == "/health":
            body = json.dumps({"status": "ok", "version": "1.0.0"}).encode("utf-8")
        elif self.path.startswith("/v1/recipes"):
            body = json.dumps({"total": 15, "recipes": []}).encode("utf-8")
        else:
            body = json.dumps({"voices": [{"id": "tr_fahrettin"}]}).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self) -> None:
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length)
        payload = json.loads(raw.decode("utf-8"))
        if "with-timestamps" in self.path:
            out = json.dumps({"audio_base64": "UklGRg==", "visemes": {"cues": [{"viseme": "aa"}]}}).encode("utf-8")
            ctype = "application/json"
        elif payload.get("response_format") == "pcm":
            out = b"\x00\x01" * 1024
            ctype = "audio/pcm"
        else:
            out = b"RIFF" + b"\x00" * 44
            ctype = "audio/wav"
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(out)))
        self.end_headers()
        self.wfile.write(out)


class TestVoxLoomPythonSdk(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.server = HTTPServer(("127.0.0.1", 0), _MockVoxLoomHandler)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.shutdown()
        cls.server.server_close()

    def test_client_and_livekit_plugin(self) -> None:
        url = f"http://127.0.0.1:{self.port}"
        client = VoxLoomClient(url)
        self.assertEqual(client.health()["status"], "ok")
        self.assertEqual(client.recipes()["total"], 15)

        wav = client.speak("Merhaba!", voice="tr_fahrettin", auto_prosody=True, environment="radio")
        self.assertTrue(wav.startswith(b"RIFF"))

        el = client.elevenlabs_tts("21m00Tcm4TlvDq8ikWAM", "Hello", with_timestamps=True)
        self.assertEqual(len(el["visemes"]["cues"]), 1)

        clean = client.isolate(wav)
        self.assertTrue(clean.startswith(b"RIFF"))

        lk = VoxLoomLiveKitTTS(base_url=url, voice="tr_fahrettin", sample_rate=24000)
        frames = list(lk.synthesize_frames("Test streaming frames", frame_ms=20))
        self.assertGreaterEqual(len(frames), 2)
        self.assertEqual(frames[0].sample_rate, 24000)


if __name__ == "__main__":
    unittest.main()
