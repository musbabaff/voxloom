// VoxLoom v1.1.0 — Kyutai Pocket TTS ONNX + Mimi 24 kHz Browser Zero-Shot Voice Cloning Worker
// Runs 100% client-side in a dedicated Web Worker with zero external backend and Cache API persistence.
// Model architecture: kyutai/pocket-tts (CC-BY-4.0), INT8 ONNX export: xennonf4/pocket-tts-onnx (Apache-2.0).

const ORT_CDN = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";
const MODEL_BASE = "https://huggingface.co/xennonf4/pocket-tts-onnx/resolve/main/onnx/english_2026-04/";
const CACHE_NAME = "voxloom-pocket-onnx-v1";
const LSD_STEPS = 1;
const MAX_FRAMES = 360;

let ortLoaded = false;
let bundle = null;
let spTokenizer = null;
let bosBeforeVoice = null;
let mimiEncoder = null;
let textConditioner = null;
let flowLmMain = null;
let flowLmFlow = null;
let mimiDecoder = null;
let stTensors = [];
let customFlowState = null;

function status(msg, progress) {
  self.postMessage({ type: "status", message: msg, progress });
}

function ensureOrt() {
  if (ortLoaded) return;
  importScripts(ORT_CDN + "ort.wasm.min.js");
  ort.env.wasm.wasmPaths = ORT_CDN;
  ort.env.wasm.numThreads = 1;
  ortLoaded = true;
}

async function fetchCachedBytes(filename, label) {
  const url = MODEL_BASE + filename;
  let cache = null;
  try {
    if (typeof caches !== "undefined") cache = await caches.open(CACHE_NAME);
  } catch {}
  if (cache) {
    const hit = await cache.match(url);
    if (hit) return new Uint8Array(await hit.arrayBuffer());
  }
  status(`Downloading ${label}...`, 0);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${filename}`);
  const total = Number(res.headers.get("content-length")) || 0;
  let bytes;
  if (res.body && total > 0) {
    const reader = res.body.getReader();
    const chunks = [];
    let got = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      status(`Downloading ${label} (${Math.min(100, Math.round((got / total) * 100))}%)...`, got / total);
    }
    bytes = new Uint8Array(got);
    let off = 0;
    for (const c of chunks) { bytes.set(c, off); off += c.length; }
  } else {
    bytes = new Uint8Array(await res.arrayBuffer());
  }
  if (cache) {
    try { await cache.put(url, new Response(bytes, { headers: { "Content-Type": "application/octet-stream" } })); } catch {}
  }
  return bytes;
}

// ---- Zero-Dependency SentencePiece Unigram Protobuf Parser & Viterbi Tokenizer ----
function parseSentencePieceModel(buf) {
  function readVarint(b, p) {
    let v = 0, s = 0;
    while (p < b.length) {
      const x = b[p++];
      v |= (x & 0x7f) << s;
      if (!(x & 0x80)) break;
      s += 7;
    }
    return [v >>> 0, p];
  }
  const dec = new TextDecoder();
  const enc = new TextEncoder();
  const pieceMap = new Map();
  const byteMap = new Map();
  const idToPiece = [];
  let maxLen = 1;
  let p = 0;
  while (p < buf.length) {
    const [tag, p1] = readVarint(buf, p); p = p1;
    const fn = tag >>> 3, wt = tag & 7;
    if (wt === 2) {
      const [len, p2] = readVarint(buf, p); p = p2;
      const sub = buf.subarray(p, p + len); p += len;
      if (fn === 1) {
        let sp = 0, piece = "", score = 0, type = 1;
        while (sp < sub.length) {
          const [st, sp1] = readVarint(sub, sp); sp = sp1;
          const sfn = st >>> 3, swt = st & 7;
          if (swt === 2) {
            const [sl, sp2] = readVarint(sub, sp); sp = sp2;
            if (sfn === 1) piece = dec.decode(sub.subarray(sp, sp + sl));
            sp += sl;
          } else if (swt === 5) {
            if (sfn === 2) score = new DataView(sub.buffer, sub.byteOffset + sp, 4).getFloat32(0, true);
            sp += 4;
          } else if (swt === 0) {
            const [sv, sp2] = readVarint(sub, sp); sp = sp2;
            if (sfn === 3) type = sv;
          } else if (swt === 1) {
            sp += 8;
          }
        }
        const id = idToPiece.length;
        idToPiece.push(piece);
        if (type === 1 && piece.length > 0) {
          pieceMap.set(piece, { id, score });
          if (piece.length > maxLen) maxLen = piece.length;
        } else if (type === 6) {
          const m = piece.match(/^<0x([0-9A-Fa-f]{2})>$/);
          if (m) byteMap.set(parseInt(m[1], 16), id);
        }
      }
    } else if (wt === 0) {
      const [, p2] = readVarint(buf, p); p = p2;
    } else if (wt === 1) { p += 8; } else if (wt === 5) { p += 4; }
  }

  return {
    encodeIds(text) {
      const norm = "\u2581" + text.trim().replace(/\s+/g, "\u2581");
      const n = norm.length;
      const bestScore = new Float64Array(n + 1).fill(-Infinity);
      const bestPrev = new Int32Array(n + 1).fill(-1);
      const bestIds = new Array(n + 1).fill(null);
      bestScore[0] = 0;

      for (let i = 0; i < n; i++) {
        if (!Number.isFinite(bestScore[i])) continue;
        let matched = false;
        const limit = Math.min(n, i + maxLen);
        for (let j = i + 1; j <= limit; j++) {
          const hit = pieceMap.get(norm.slice(i, j));
          if (hit) {
            matched = true;
            const sc = bestScore[i] + hit.score;
            if (sc > bestScore[j]) {
              bestScore[j] = sc;
              bestPrev[j] = i;
              bestIds[j] = [hit.id];
            }
          }
        }
        if (!matched) {
          const cp = norm.codePointAt(i);
          const chLen = cp > 0xffff ? 2 : 1;
          const utf8 = enc.encode(norm.slice(i, i + chLen));
          const fallback = [];
          for (const b of utf8) fallback.push(byteMap.get(b) ?? 0);
          const sc = bestScore[i] - 25 * utf8.length;
          if (sc > bestScore[i + chLen]) {
            bestScore[i + chLen] = sc;
            bestPrev[i + chLen] = i;
            bestIds[i + chLen] = fallback;
          }
        }
      }

      const out = [];
      let cur = n;
      while (cur > 0 && bestPrev[cur] >= 0) {
        const chunk = bestIds[cur];
        if (chunk) for (let k = chunk.length - 1; k >= 0; k--) out.push(chunk[k]);
        cur = bestPrev[cur];
      }
      out.reverse();
      return out;
    },
  };
}

function parseNpyFloat32(bytes) {
  const major = bytes[6];
  const hlen = major === 1
    ? (bytes[8] | (bytes[9] << 8))
    : new DataView(bytes.buffer, bytes.byteOffset + 8, 4).getUint32(0, true);
  const headerStart = major === 1 ? 10 : 12;
  const header = new TextDecoder().decode(bytes.subarray(headerStart, headerStart + hlen));
  const m = header.match(/shape':\s*\(([^)]+)\)/);
  const shape = m ? m[1].split(",").map((s) => s.trim()).filter(Boolean).map(Number) : [1, 1, 1024];
  const dataOffset = headerStart + hlen;
  const aligned = bytes.slice(dataOffset);
  return { data: new Float32Array(aligned.buffer), shape };
}

function makeFilledArray(shape, dtype, fill) {
  const size = shape.reduce((a, b) => a * b, 1);
  if (dtype === "int64") return new BigInt64Array(size);
  if (dtype === "bool") return new Uint8Array(size);
  const arr = new Float32Array(size);
  if (fill === "nan") arr.fill(NaN);
  else if (fill === "ones") arr.fill(1);
  return arr;
}

function initState(manifest) {
  const state = {};
  for (const e of manifest) {
    state[e.input_name] = new ort.Tensor(e.dtype, makeFilledArray(e.shape, e.dtype, e.fill), e.shape);
  }
  return state;
}

function updateState(state, result, manifest) {
  for (const e of manifest) {
    state[e.input_name] = result[e.output_name];
  }
}

async function ensureModelsLoaded() {
  if (flowLmMain) return;
  ensureOrt();

  status("Loading Pocket TTS manifest & tokenizer...", 0.05);
  const bundleBytes = await fetchCachedBytes("bundle.json", "Pocket TTS manifest");
  bundle = JSON.parse(new TextDecoder().decode(bundleBytes));
  const tokBytes = await fetchCachedBytes(bundle.tokenizer_file || "tokenizer.model", "SentencePiece tokenizer");
  spTokenizer = parseSentencePieceModel(tokBytes);
  if (bundle.insert_bos_before_voice && bundle.bos_before_voice_file) {
    bosBeforeVoice = parseNpyFloat32(await fetchCachedBytes(bundle.bos_before_voice_file, "BOS conditioning"));
  }

  const opts = { executionProviders: ["wasm"] };
  mimiEncoder = await ort.InferenceSession.create(
    await fetchCachedBytes("mimi_encoder_int8.onnx", "Mimi Voice Encoder (20 MB, cached)"), opts,
  );
  textConditioner = await ort.InferenceSession.create(
    await fetchCachedBytes("text_conditioner_int8.onnx", "Text Conditioner (16 MB, cached)"), opts,
  );
  flowLmFlow = await ort.InferenceSession.create(
    await fetchCachedBytes("flow_lm_flow_int8.onnx", "Flow Head (9.7 MB, cached)"), opts,
  );
  mimiDecoder = await ort.InferenceSession.create(
    await fetchCachedBytes("mimi_decoder_int8.onnx", "Mimi 24kHz Decoder (22 MB, cached)"), opts,
  );
  flowLmMain = await ort.InferenceSession.create(
    await fetchCachedBytes("flow_lm_main_int8.onnx", "Pocket Flow LM (74 MB, cached)"), opts,
  );

  stTensors = [];
  const dt = 1.0 / LSD_STEPS;
  for (let i = 0; i < LSD_STEPS; i++) {
    const s = i / LSD_STEPS;
    stTensors.push({
      s: new ort.Tensor("float32", new Float32Array([s]), [1, 1]),
      t: new ort.Tensor("float32", new Float32Array([s + dt]), [1, 1]),
    });
  }
  status("Kyutai Pocket TTS + Mimi 24kHz ready in browser.", 1);
}

async function encodeReferenceVoice(pcm24k) {
  await ensureModelsLoaded();
  status("Encoding your 5s reference voice with Mimi neural encoder...", 0.5);
  const maxSamples = 24000 * 10;
  const trimmed = pcm24k.length > maxSamples ? pcm24k.subarray(0, maxSamples) : pcm24k;
  const input = new ort.Tensor("float32", trimmed, [1, 1, trimmed.length]);
  const out = await mimiEncoder.run({ audio: input });
  const emb = out[mimiEncoder.outputNames[0]];
  let dims = emb.dims.slice();
  let data = new Float32Array(emb.data);
  while (dims.length > 3 && dims[0] === 1) dims = dims.slice(1);
  if (dims.length < 3) dims = [1, dims[0], dims[1]];

  if (bundle.insert_bos_before_voice && bosBeforeVoice) {
    const combined = new Float32Array(bosBeforeVoice.data.length + data.length);
    combined.set(bosBeforeVoice.data, 0);
    combined.set(data, bosBeforeVoice.data.length);
    data = combined;
    dims = [1, dims[1] + bosBeforeVoice.shape[1], dims[2]];
  }

  const flowState = initState(bundle.flow_lm_state_manifest);
  const emptySeq = new ort.Tensor("float32", new Float32Array(0), [1, 0, bundle.latent_dim || 32]);
  const voiceTensor = new ort.Tensor("float32", data, dims);
  const condRes = await flowLmMain.run({
    sequence: emptySeq,
    text_embeddings: voiceTensor,
    ...flowState,
  });
  updateState(flowState, condRes, bundle.flow_lm_state_manifest);
  customFlowState = flowState;
  status("Reference voice fingerprint locked in memory.", 1);
}

async function synthesizeCloned(text) {
  await ensureModelsLoaded();
  if (!customFlowState) throw new Error("Record or upload a 3-10s reference voice clip first.");

  const latentDim = bundle.latent_dim || 32;
  const condDim = bundle.conditioning_dim || 1024;
  const sampleRate = bundle.sample_rate || 24000;
  const maxTok = bundle.max_token_per_chunk || 48;

  let prompt = String(text || "").trim().replace(/\s+/g, " ");
  if (prompt && /[0-9A-Za-zÀ-ÿ]$/.test(prompt)) prompt += ".";
  const sentences = (prompt.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [prompt]).map((s) => s.trim()).filter(Boolean);
  const chunks = [];
  let acc = "";
  for (const s of sentences) {
    const combined = acc ? `${acc} ${s}` : s;
    if (acc && spTokenizer.encodeIds(combined).length > maxTok) {
      chunks.push(acc);
      acc = s;
    } else {
      acc = combined;
    }
  }
  if (acc) chunks.push(acc);

  const emptySeq = new ort.Tensor("float32", new Float32Array(0), [1, 0, latentDim]);
  const emptyTextEmb = new ort.Tensor("float32", new Float32Array(0), [1, 0, condDim]);
  const allPcm = [];

  for (let cIdx = 0; cIdx < chunks.length; cIdx++) {
    status(`Synthesizing cloned voice (${cIdx + 1}/${chunks.length}) via Flow-Matching + Mimi...`, cIdx / chunks.length);
    const flowState = { ...customFlowState };
    const mimiState = initState(bundle.mimi_state_manifest);

    let cText = chunks[cIdx];
    if (bundle.pad_with_spaces_for_short_inputs && cText.split(/\s+/).length < 5) cText = "        " + cText;
    const ids = spTokenizer.encodeIds(cText);
    const textInput = new ort.Tensor("int64", BigInt64Array.from(ids.map(BigInt)), [1, ids.length]);
    let textEmb = (await textConditioner.run({ token_ids: textInput }))[textConditioner.outputNames[0]];
    if (textEmb.dims.length === 2) {
      textEmb = new ort.Tensor("float32", new Float32Array(textEmb.data), [1, textEmb.dims[0], textEmb.dims[1]]);
    }

    const condRes = await flowLmMain.run({
      sequence: emptySeq,
      text_embeddings: textEmb,
      ...flowState,
    });
    updateState(flowState, condRes, bundle.flow_lm_state_manifest);

    const chunkLatents = [];
    let decoded = 0;
    let currentLatent = new ort.Tensor("float32", new Float32Array(latentDim).fill(NaN), [1, 1, latentDim]);
    let eosStep = null;
    const framesAfterEos = Number(bundle.model_recommended_frames_after_eos ?? 2);
    const std = Math.sqrt(0.7);

    for (let step = 0; step < MAX_FRAMES; step++) {
      const ar = await flowLmMain.run({
        sequence: currentLatent,
        text_embeddings: emptyTextEmb,
        ...flowState,
      });
      const eosLogit = ar.eos_logit.data[0];
      if (eosLogit > -4.0 && eosStep === null) eosStep = step;
      const shouldStop = eosStep !== null && step >= eosStep + framesAfterEos;

      const latent = new Float32Array(latentDim);
      for (let i = 0; i < latentDim; i++) {
        let u = 0, v = 0;
        while (u === 0) u = Math.random();
        while (v === 0) v = Math.random();
        latent[i] = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * std;
      }

      const dt = 1.0 / LSD_STEPS;
      for (let k = 0; k < LSD_STEPS; k++) {
        const fl = await flowLmFlow.run({
          c: ar.conditioning,
          s: stTensors[k].s,
          t: stTensors[k].t,
          x: new ort.Tensor("float32", latent, [1, latentDim]),
        });
        const dir = fl.flow_dir.data;
        for (let i = 0; i < latentDim; i++) latent[i] += dir[i] * dt;
      }

      chunkLatents.push(new Float32Array(latent));
      currentLatent = new ort.Tensor("float32", latent, [1, 1, latentDim]);
      updateState(flowState, ar, bundle.flow_lm_state_manifest);

      const pending = chunkLatents.length - decoded;
      if (shouldStop || pending >= 8) {
        const flat = new Float32Array(pending * latentDim);
        for (let f = 0; f < pending; f++) flat.set(chunkLatents[decoded + f], f * latentDim);
        const decRes = await mimiDecoder.run({
          latent: new ort.Tensor("float32", flat, [1, pending, latentDim]),
          ...mimiState,
        });
        updateState(mimiState, decRes, bundle.mimi_state_manifest);
        decoded += pending;
        const audio = new Float32Array(decRes[mimiDecoder.outputNames[0]].data);
        allPcm.push(audio);
      }
      if (shouldStop) break;
    }

    if (cIdx < chunks.length - 1) {
      allPcm.push(new Float32Array(Math.round(0.2 * sampleRate)));
    }
  }

  const total = allPcm.reduce((s, a) => s + a.length, 0);
  const merged = new Float32Array(total);
  let off = 0;
  for (const a of allPcm) { merged.set(a, off); off += a.length; }
  return { pcm: merged, sampleRate };
}

self.onmessage = async (ev) => {
  const { id, type, audio, text } = ev.data || {};
  try {
    if (type === "encode_voice") {
      await encodeReferenceVoice(audio);
      self.postMessage({ id, type: "encoded" });
    } else if (type === "clone_speak") {
      if (audio) await encodeReferenceVoice(audio);
      const res = await synthesizeCloned(text);
      self.postMessage({ id, type: "done", pcm: res.pcm, sampleRate: res.sampleRate }, [res.pcm.buffer]);
    }
  } catch (err) {
    self.postMessage({ id, type: "error", message: String(err?.message || err) });
  }
};
