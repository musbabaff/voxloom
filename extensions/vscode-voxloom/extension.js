const { execFile } = require("node:child_process");
const { writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const vscode = require("vscode");

function playWavCrossPlatform(wavPath) {
  if (process.platform === "win32") {
    execFile("powershell", [
      "-NoProfile",
      "-Command",
      `(New-Object Media.SoundPlayer '${wavPath.replace(/'/g, "''")}').PlaySync()`,
    ]);
  } else if (process.platform === "darwin") {
    execFile("afplay", [wavPath]);
  } else {
    execFile("aplay", [wavPath]);
  }
}

function activate(context) {
  const speakCmd = vscode.commands.registerCommand("voxloom.speakSelection", async () => {
    const editor = vscode.window.activeTextEditor;
    const text = editor ? editor.document.getText(editor.selection).trim() : "";
    if (!text) {
      vscode.window.showInformationMessage("Select text in the editor first, then press Ctrl+Alt+V.");
      return;
    }

    const cfg = vscode.workspace.getConfiguration("voxloom");
    const baseUrl = String(cfg.get("serverUrl") || "http://127.0.0.1:8880").replace(/\/+$/, "");
    const voice = String(cfg.get("voice") || "tr_fahrettin");
    const profile = String(cfg.get("profile") || "warm");

    await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: `VoxLoom speaking (${voice})...` },
      async () => {
        try {
          const res = await fetch(`${baseUrl}/v1/audio/speech`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ input: text, voice, profile, auto_prosody: true, response_format: "wav" }),
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const wav = Buffer.from(await res.arrayBuffer());
          const outPath = join(tmpdir(), `voxloom-vscode-${Date.now()}.wav`);
          writeFileSync(outPath, wav);
          playWavCrossPlatform(outPath);
        } catch (err) {
          vscode.window.showErrorMessage(
            `VoxLoom server unreachable at ${baseUrl}. Run "npx voxloom serve" locally. (${err instanceof Error ? err.message : String(err)})`,
          );
        }
      },
    );
  });

  const openCmd = vscode.commands.registerCommand("voxloom.openStudio", () => {
    vscode.env.openExternal(vscode.Uri.parse("https://musbabaff.github.io/voxloom/studio.html"));
  });

  context.subscriptions.push(speakCmd, openCmd);
}

function deactivate() {}

module.exports = { activate, deactivate };
