#!/usr/bin/env python3
"""
One-command deployer for the VoxLoom 2B Human TTS Hugging Face Space.

Usage:
  pip install huggingface_hub
  huggingface-cli login
  python scripts/deploy-hf-space.py --repo <hf-user>/voxloom-2b-tts --engine trendyol
"""

from __future__ import annotations

import argparse
from pathlib import Path


def main() -> None:
    parser = argparse.ArgumentParser(description="Deploy VoxLoom 2B Human TTS Space to Hugging Face.")
    parser.add_argument("--repo", required=True, help="Target Space ID, e.g. musbabaff/voxloom-2b-tts")
    parser.add_argument("--engine", choices=["trendyol", "chatterbox", "qwen3"], default="trendyol")
    parser.add_argument("--hardware", default="t4-small", help="HF Space hardware tier (e.g. t4-small, l4x1, cpu-upgrade)")
    parser.add_argument("--private", action="store_true", help="Create Space as private")
    args = parser.parse_args()

    from huggingface_hub import HfApi  # type: ignore

    space_dir = Path(__file__).resolve().parent.parent / "huggingface-space"
    api = HfApi()
    api.create_repo(
        repo_id=args.repo,
        repo_type="space",
        space_sdk="docker",
        private=args.private,
        exist_ok=True,
    )
    api.add_space_variable(repo_id=args.repo, key="VOXLOOM_ENGINE", value=args.engine)
    api.upload_folder(
        folder_path=str(space_dir),
        repo_id=args.repo,
        repo_type="space",
        commit_message=f"deploy: VoxLoom v1.1.0 2B Human TTS ({args.engine})",
    )
    if args.hardware and args.hardware != "cpu-basic":
        try:
            api.request_space_hardware(repo_id=args.repo, hardware=args.hardware)
        except Exception as exc:
            print(f"Note: set Space hardware '{args.hardware}' manually in HF Space Settings ({exc}).")

    slug = args.repo.replace("/", "-").replace("_", "-").lower()
    print(f"\nDeployed Space: https://huggingface.co/spaces/{args.repo}")
    print(f"Studio Bridge URL: https://{slug}.hf.space")
    print("Paste that URL into https://musbabaff.github.io/voxloom/studio.html -> HD 2B Neural Bridge!")


if __name__ == "__main__":
    main()
