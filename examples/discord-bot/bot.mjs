/**
 * VoxLoom 5-Minute Discord Voice Bot (Local Open-Weight TTS, $0/mo)
 *
 * Usage:
 *   1. npx voxloom serve --port 8880
 *   2. npm install discord.js @discordjs/voice
 *   3. DISCORD_TOKEN=... node bot.mjs
 *
 * Commands in Discord:
 *   !say Merhaba! Saat 14:30 itibarıyla VoxLoom Discord kanalında canlı konuşuyor.
 *   !say-en Hello from local open-weight VoxLoom!
 */
import { Readable } from "node:stream";
import { Client, GatewayIntentBits } from "discord.js";
import {
  AudioPlayerStatus,
  createAudioPlayer,
  createAudioResource,
  joinVoiceChannel,
} from "@discordjs/voice";

const TOKEN = process.env.DISCORD_TOKEN;
const VOXLOOM_URL = (process.env.VOXLOOM_URL || "http://127.0.0.1:8880").replace(/\/+$/, "");

if (!TOKEN) {
  console.error("Set DISCORD_TOKEN environment variable before starting.");
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
  ],
});

const player = createAudioPlayer();

client.on("ready", () => {
  console.log(`VoxLoom Discord Bot logged in as ${client.user.tag} -> ${VOXLOOM_URL}`);
});

client.on("messageCreate", async (msg) => {
  if (msg.author.bot) return;
  const isTr = msg.content.startsWith("!say ");
  const isEn = msg.content.startsWith("!say-en ");
  if (!isTr && !isEn) return;

  const text = msg.content.slice(isTr ? 5 : 8).trim();
  const channel = msg.member?.voice?.channel;
  if (!channel) {
    await msg.reply("Join a voice channel first, then run `!say <text>`.");
    return;
  }

  try {
    const res = await fetch(`${VOXLOOM_URL}/v1/audio/speech`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        input: text,
        voice: isTr ? "tr_fahrettin" : "af_heart",
        lang: isTr ? "tr" : "en",
        profile: "warm",
        auto_prosody: true,
        response_format: "wav",
      }),
    });
    if (!res.ok) throw new Error(`VoxLoom HTTP ${res.status}`);
    const wavBuf = Buffer.from(await res.arrayBuffer());

    const conn = joinVoiceChannel({
      channelId: channel.id,
      guildId: channel.guild.id,
      adapterCreator: channel.guild.voiceAdapterCreator,
    });
    conn.subscribe(player);
    player.play(createAudioResource(Readable.from(wavBuf)));
    await new Promise((r) => player.once(AudioPlayerStatus.Idle, r));
  } catch (err) {
    await msg.reply(`Speech error: ${err instanceof Error ? err.message : String(err)}`);
  }
});

void client.login(TOKEN);
