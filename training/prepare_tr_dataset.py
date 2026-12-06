#!/usr/bin/env python3
"""
Prepare clean 48 kHz Turkish speech manifests (`train.jsonl` / `val.jsonl`) for
training your own custom `VoxLoom-TR-v1` LoRA model on `openbmb/VoxCPM2`.

Supports open Hugging Face Turkish speech datasets (e.g. `AlicanKiraz0/TR-Voice-TTS`,
`mozilla-foundation/common_voice_17_0` Turkish, or your own studio recordings folder).

Usage:
  pip install datasets soundfile librosa numpy
  python training/prepare_tr_dataset.py --dataset AlicanKiraz0/TR-Voice-TTS --out data --max-clips 4000
  # Or from a local folder of WAVs + metadata.csv (filename|transcript):
  python training/prepare_tr_dataset.py --local-dir ./my_studio_clips --out data
"""

from __future__ import annotations

import argparse
import csv
import json
import random
from pathlib import Path
from typing import Iterable

import numpy as np
import soundfile as sf


def trim_and_normalize(samples: np.ndarray, sr: int, target_sr: int = 48000) -> tuple[np.ndarray, float]:
    """Convert to mono float32, trim edge silence, peak-normalize to -1 dBFS, and resample."""
    if samples.ndim > 1:
        samples = samples.mean(axis=1)
    samples = samples.astype(np.float32)

    # Energy-based silence trim
    abs_s = np.abs(samples)
    peak = float(abs_s.max()) if len(abs_s) else 0.0
    if peak < 1e-4:
        return np.zeros(0, dtype=np.float32), 0.0
    thresh = peak * 0.015
    nz = np.where(abs_s > thresh)[0]
    if len(nz) > 0:
        pad = int(0.06 * sr)
        lo = max(0, int(nz[0]) - pad)
        hi = min(len(samples), int(nz[-1]) + pad)
        samples = samples[lo:hi]

    if sr != target_sr and len(samples) > 1:
        # Linear/polyphase resample fallback without requiring scipy
        new_len = max(1, int(round(len(samples) * (target_sr / sr))))
        x_old = np.linspace(0.0, 1.0, len(samples), endpoint=False)
        x_new = np.linspace(0.0, 1.0, new_len, endpoint=False)
        samples = np.interp(x_new, x_old, samples).astype(np.float32)

    peak = float(np.abs(samples).max()) if len(samples) else 0.0
    if peak > 1e-6:
        samples = samples * (0.89 / peak)  # -1.0 dBFS ceiling
    duration = len(samples) / float(target_sr)
    return samples, duration


def write_manifests(records: list[dict[str, object]], out_dir: Path, val_ratio: float = 0.05) -> None:
    rng = random.Random(42)
    rng.shuffle(records)
    val_count = max(1, int(len(records) * val_ratio)) if len(records) > 5 else 0
    val_rows = records[:val_count]
    train_rows = records[val_count:] if val_count else records

    man_dir = out_dir / "manifests"
    man_dir.mkdir(parents=True, exist_ok=True)
    for name, rows in (("train.jsonl", train_rows), ("val.jsonl", val_rows)):
        with (man_dir / name).open("w", encoding="utf-8") as fh:
            for row in rows:
                fh.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(f"Wrote {len(train_rows)} train + {len(val_rows)} val clips to {man_dir}")


def iter_local_clips(local_dir: Path) -> Iterable[tuple[np.ndarray, int, str]]:
    meta = local_dir / "metadata.csv"
    if not meta.exists():
        raise FileNotFoundError(f"Expected {meta} with 'filename|transcript' rows.")
    with meta.open("r", encoding="utf-8") as fh:
        reader = csv.reader(fh, delimiter="|")
        for row in reader:
            if len(row) < 2:
                continue
            wav_path = local_dir / row[0].strip()
            text = row[1].strip()
            if not wav_path.exists() or not text:
                continue
            audio, sr = sf.read(wav_path)
            yield np.asarray(audio), int(sr), text


def main() -> None:
    parser = argparse.ArgumentParser(description="Build 48 kHz Turkish manifests for VoxLoom-TR-v1 LoRA training.")
    parser.add_argument("--dataset", default="", help="Hugging Face dataset ID (e.g. AlicanKiraz0/TR-Voice-TTS)")
    parser.add_argument("--split", default="train")
    parser.add_argument("--local-dir", default="", help="Local WAV folder with metadata.csv (file.wav|text)")
    parser.add_argument("--out", default="data", help="Output directory")
    parser.add_argument("--max-clips", type=int, default=4000)
    parser.add_argument("--min-sec", type=float, default=1.2)
    parser.add_argument("--max-sec", type=float, default=14.0)
    args = parser.parse_args()

    out_dir = Path(args.out).resolve()
    wav_dir = out_dir / "wav48k"
    wav_dir.mkdir(parents=True, exist_ok=True)
    records: list[dict[str, object]] = []

    if args.local_dir:
        source = iter_local_clips(Path(args.local_dir))
    elif args.dataset:
        from datasets import load_dataset  # type: ignore

        ds = load_dataset(args.dataset, split=args.split, streaming=True)

        def hf_iter() -> Iterable[tuple[np.ndarray, int, str]]:
            for row in ds:
                text = (row.get("text") or row.get("sentence") or row.get("transcript") or "").strip()
                audio_obj = row.get("audio")
                if not text or not audio_obj:
                    continue
                yield np.asarray(audio_obj["array"]), int(audio_obj["sampling_rate"]), text

        source = hf_iter()
    else:
        raise SystemExit("Pass either --dataset <hf-id> or --local-dir <path>.")

    for idx, (samples, sr, text) in enumerate(source):
        if len(records) >= args.max_clips:
            break
        cleaned, dur = trim_and_normalize(samples, sr, 48000)
        if dur < args.min_sec or dur > args.max_sec:
            continue
        wav_file = wav_dir / f"tr_{idx:06d}.wav"
        sf.write(wav_file, cleaned, 48000, subtype="PCM_16")
        records.append({
            "audio": str(wav_file),
            "text": text,
            "duration": round(dur, 3),
            "lang": "tr",
        })

    write_manifests(records, out_dir)


if __name__ == "__main__":
    main()
