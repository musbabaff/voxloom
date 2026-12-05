# VoxLoom Telegram Voice Note Bot (Zero Dependencies)

Zero-dependency Node 20+ Telegram bot that turns `/speak <text>` into studio-mastered Turkish, English, or multilingual voice messages locally.

```bash
# 1. Start local VoxLoom server
npx voxloom serve --port 8880

# 2. Launch Telegram bot (zero npm install needed!)
TELEGRAM_BOT_TOKEN=123456:ABC... node bot.mjs

# Optional: send native Ogg/Opus voice bubbles when ffmpeg is installed
VOXLOOM_TG_FORMAT=opus TELEGRAM_BOT_TOKEN=123456:ABC... node bot.mjs
```
