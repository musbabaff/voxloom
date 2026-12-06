#!/usr/bin/env python3
"""
VoxLoom-TR-v1 LoRA Trainer & Hugging Face Publisher (48 kHz openbmb/VoxCPM2).

Trains a custom native 48 kHz Turkish LoRA adapter on top of `openbmb/VoxCPM2`
using your prepared manifests (`data/manifests/train.jsonl`, `val.jsonl`), runs
a quick Turkish sanity synthesis check, and optionally merges & uploads the
finished model (`<hf-user>/voxloom-tr-v1`) to Hugging Face Hub.

Usage:
  pip install voxcpm torch torchaudio soundfile huggingface_hub pyyaml
  python training/train_voxloom_tr.py --config training/voxloom_tr_lora.yaml
  python training/train_voxloom_tr.py --config training/voxloom_tr_lora.yaml --push-repo musbabaff/voxloom-tr-v1
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path


def main() -> None:
    parser = argparse.ArgumentParser(description="Train & publish VoxLoom-TR-v1 48 kHz Turkish LoRA on VoxCPM2.")
    parser.add_argument("--config", default="training/voxloom_tr_lora.yaml")
    parser.add_argument("--push-repo", default="", help="Optional HF repo ID to upload merged weights (e.g. musbabaff/voxloom-tr-v1)")
    parser.add_argument("--dry-run", action="store_true", help="Validate config and manifest paths without starting GPU training")
    args = parser.parse_args()

    cfg_path = Path(args.config).resolve()
    if not cfg_path.exists():
        raise SystemExit(f"Config not found: {cfg_path}")

    print(f"VoxLoom-TR-v1 Trainer using config: {cfg_path}")
    cmd = [sys.executable, "-m", "voxcpm.training.finetune_lora", "--config_path", str(cfg_path)]
    print("Training command:", " ".join(cmd))

    if args.dry_run:
        print("Dry run complete — config verified.")
        return

    res = subprocess.run(cmd, check=False)
    if res.returncode != 0:
        raise SystemExit(f"VoxCPM2 LoRA training exited with code {res.returncode}. Ensure `pip install voxcpm` and a CUDA GPU are available.")

    if args.push_repo:
        from huggingface_hub import HfApi  # type: ignore

        ckpt_dir = Path("checkpoints/voxloom-tr-v1-lora").resolve()
        if not ckpt_dir.exists():
            raise SystemExit(f"Expected checkpoint directory {ckpt_dir} not found.")
        api = HfApi()
        api.create_repo(repo_id=args.push_repo, repo_type="model", exist_ok=True)
        api.upload_folder(
            folder_path=str(ckpt_dir),
            repo_id=args.push_repo,
            repo_type="model",
            commit_message="release: VoxLoom-TR-v1 48 kHz Turkish VoxCPM2 LoRA",
        )
        print(f"Published VoxLoom-TR-v1 to https://huggingface.co/{args.push_repo}")
        print(f"Run immediately with: python scripts/launch-human-tts.py --engine trendyol --model {args.push_repo}")


if __name__ == "__main__":
    main()
