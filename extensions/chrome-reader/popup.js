const serverEl = document.getElementById("server");
const voiceEl = document.getElementById("voice");
const profileEl = document.getElementById("profile");
const msgEl = document.getElementById("msg");

chrome.storage.local.get(["serverUrl", "voice", "profile"], (data) => {
  if (data.serverUrl) serverEl.value = data.serverUrl;
  if (data.voice) voiceEl.value = data.voice;
  if (data.profile) profileEl.value = data.profile;
});

document.getElementById("save").addEventListener("click", async () => {
  const serverUrl = serverEl.value.trim().replace(/\/+$/, "");
  await chrome.storage.local.set({ serverUrl, voice: voiceEl.value, profile: profileEl.value });
  msgEl.textContent = "Testing connection...";
  try {
    const res = await fetch(`${serverUrl}/health`);
    const json = await res.json();
    msgEl.textContent = `Connected: voxloom v${json.version} (${json.voices} voices ready).`;
  } catch {
    msgEl.textContent = "Saved. Start server with: npx voxloom serve --port 8880";
  }
});
