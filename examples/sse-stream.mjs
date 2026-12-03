import { writeFileSync } from "node:fs";

/**
 * VoxLoom real-time SSE streaming example (zero external dependencies).
 * Start server first: `npx voxloom serve --port 8880`
 */
async function main() {
  const res = await fetch("http://127.0.0.1:8880/v1/audio/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      input:
        "Merhaba! [breath] Saat 14:30'da sistem %100 yerel olarak canlı yayına başladı. [pause 300ms] Her cümle biter bitmez akışla gelir.",
      lang: "tr",
      voice: "tr_fahrettin",
      profile: "warm",
    }),
  });

  if (!res.ok || !res.body) {
    throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let chunkIdx = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split("\n\n");
    buffer = frames.pop() ?? "";

    for (const frame of frames) {
      const dataLine = frame.split("\n").find((l) => l.startsWith("data: "));
      if (!dataLine) continue;
      const payload = JSON.parse(dataLine.slice(6)) as {
        done?: boolean;
        text?: string;
        startSec?: number;
        endSec?: number;
        audioBase64?: string;
      };
      if (payload.done) {
        console.log("Stream finished.");
      } else if (payload.audioBase64) {
        chunkIdx++;
        const wav = Buffer.from(payload.audioBase64, "base64");
        writeFileSync(`stream-chunk-${chunkIdx}.wav`, wav);
        console.log(`Chunk #${chunkIdx} [${payload.startSec}s -> ${payload.endSec}s]: ${payload.text}`);
      }
    }
  }
}

void main();
