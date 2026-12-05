# VoxLoom Discord Voice Bot

Speak natural Turkish, English, or 35+ language studio-mastered TTS into any Discord voice channel with `$0/mo` cloud fees.

```bash
# 1. Start VoxLoom server locally
npx voxloom serve --port 8880

# 2. Install Discord voice packages & launch
npm install discord.js @discordjs/voice
DISCORD_TOKEN=your_bot_token node bot.mjs
```

Use `!say <Turkish text>` or `!say-en <English text>` while connected to any voice channel.
