import { execFile } from "node:child_process";
import { arch, platform } from "node:os";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface EndpointCheck {
  readonly name: string;
  readonly url: string;
  readonly reachable: boolean;
  readonly detail: string;
}

export interface DoctorReport {
  readonly nodeVersion: string;
  readonly platform: string;
  readonly arch: string;
  readonly gpu: { readonly detected: boolean; readonly name: string; readonly provider: "cuda" | "metal" | "none" };
  readonly python: { readonly available: boolean; readonly version: string };
  readonly piperCli: { readonly available: boolean; readonly detail: string };
  readonly endpoints: readonly EndpointCheck[];
  readonly recommendations: readonly string[];
}

async function execQuiet(cmd: string, args: readonly string[], timeoutMs = 1500): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync(cmd, [...args], { timeout: timeoutMs, windowsHide: true });
    return stdout.trim();
  } catch {
    return null;
  }
}

async function probeHttp(name: string, url: string, timeoutMs = 450): Promise<EndpointCheck> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { method: "GET", signal: controller.signal });
    return {
      name,
      url,
      reachable: res.status < 500,
      detail: `HTTP ${res.status}`,
    };
  } catch {
    return { name, url, reachable: false, detail: "offline" };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Diagnoses the local runtime environment (Node, GPU, Python, Piper, and local
 * ultra-human TTS sidecars) and returns actionable setup commands.
 */
export async function runDoctor(): Promise<DoctorReport> {
  const plat = platform();
  const cpuArch = arch();

  // 1. GPU detection (NVIDIA CUDA or Apple Silicon Metal)
  let gpu: DoctorReport["gpu"] = { detected: false, name: "CPU only", provider: "none" };
  const nvidia = await execQuiet("nvidia-smi", ["--query-gpu=name,memory.total", "--format=csv,noheader"]);
  if (nvidia) {
    gpu = { detected: true, name: nvidia.split("\n")[0]?.trim() ?? "NVIDIA GPU", provider: "cuda" };
  } else if (plat === "darwin" && cpuArch === "arm64") {
    gpu = { detected: true, name: "Apple Silicon (Metal/MPS)", provider: "metal" };
  }

  // 2. Python detection
  const pyOut =
    (await execQuiet("python3", ["--version"])) ??
    (await execQuiet("python", ["--version"]));
  const python = { available: Boolean(pyOut), version: pyOut ?? "not found" };

  // 3. Piper CLI detection
  const piperOut = await execQuiet(process.env["PIPER_BIN"] ?? "piper", ["--help"]);
  const piperCli = { available: piperOut !== null, detail: piperOut !== null ? "installed" : "not found" };

  // 4. Probe local endpoints in parallel
  const endpoints = await Promise.all([
    probeHttp("VoxLoom Server", process.env["VOXLOOM_SERVER_URL"] ?? "http://127.0.0.1:8880/health"),
    probeHttp("Chatterbox Multilingual (MIT)", process.env["VOXLOOM_CHATTERBOX_URL"] ?? "http://127.0.0.1:8004/health"),
    probeHttp("Qwen3-TTS (Apache-2.0)", process.env["VOXLOOM_QWEN_URL"] ?? "http://127.0.0.1:8005/health"),
    probeHttp("Ahenk Turkish 2B", process.env["VOXLOOM_AHENK_URL"] ?? "http://127.0.0.1:8006/health"),
  ]);

  // 5. Tailored recommendations
  const recommendations: string[] = [];
  if (gpu.detected && python.available && !endpoints[1]?.reachable && !endpoints[2]?.reachable) {
    recommendations.push(
      "GPU detected! Launch ultra-human native Turkish + 23-lang Chatterbox locally: pip install fastapi uvicorn soundfile chatterbox-tts && python scripts/launch-human-tts.py --engine chatterbox --port 8004",
    );
  }
  if (!endpoints[0]?.reachable) {
    recommendations.push("Start OpenAI-compatible local server: npx voxloom serve --port 8880");
  }
  if (!gpu.detected) {
    recommendations.push("No dedicated GPU detected — use Kokoro-82M (npm i kokoro-js) or Piper ONNX CPU voices, or try the live Browser WebGPU/WASM Studio at https://musbabaff.github.io/voxloom/");
  }

  return {
    nodeVersion: process.version,
    platform: plat,
    arch: cpuArch,
    gpu,
    python,
    piperCli,
    endpoints,
    recommendations,
  };
}
