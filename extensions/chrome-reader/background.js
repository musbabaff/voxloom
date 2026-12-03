chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "voxloom-read-selection",
    title: "Read aloud with VoxLoom Neural Voice",
    contexts: ["selection"],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "voxloom-read-selection" || !info.selectionText || !tab?.id) return;
  const { serverUrl = "http://127.0.0.1:8880", voice = "auto", profile = "warm" } =
    await chrome.storage.local.get(["serverUrl", "voice", "profile"]);

  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: async (text, url, selectedVoice, selectedProfile) => {
      try {
        const res = await fetch(`${url}/v1/audio/speech`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            input: text,
            voice: selectedVoice === "auto" ? undefined : selectedVoice,
            profile: selectedProfile,
            response_format: "wav",
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        const audio = new Audio(URL.createObjectURL(blob));
        await audio.play();
      } catch (err) {
        alert(
          `VoxLoom local server unreachable at ${url}.\nStart it with: npx voxloom serve --port 8880\n(${err.message})`,
        );
      }
    },
    args: [info.selectionText, serverUrl, voice, profile],
  });
});
