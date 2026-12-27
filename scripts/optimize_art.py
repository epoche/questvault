#!/usr/bin/env python3
"""
QuestVault Art Asset Optimization Pipeline.

Converts high-resolution generated room dioramas / pack art into crisp Retina-ready
WebP assets under `public/art/` while enforcing strict size and dimension budgets.
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path
from PIL import Image, ImageFilter

ROOM_TARGET_SIZE = (1600, 900)
ROOM_MAX_BYTES = 240 * 1024  # Strict < 240 kB budget per 16:9 Retina WebP diorama


def optimize_room_image(src: Path, dst: Path, max_bytes: int = ROOM_MAX_BYTES) -> int:
    dst.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src) as raw:
        img = raw.convert("RGB")
        # Center-crop to exact 16:9 aspect ratio before high-quality Lanczos resize
        w, h = img.size
        target_ratio = ROOM_TARGET_SIZE[0] / ROOM_TARGET_SIZE[1]
        cur_ratio = w / h
        if abs(cur_ratio - target_ratio) > 0.005:
            if cur_ratio > target_ratio:
                new_w = int(round(h * target_ratio))
                left = (w - new_w) // 2
                img = img.crop((left, 0, left + new_w, h))
            else:
                new_h = int(round(w / target_ratio))
                top = (h - new_h) // 2
                img = img.crop((0, top, w, top + new_h))

        img = img.resize(ROOM_TARGET_SIZE, Image.Resampling.LANCZOS)
        # Subtle micro-sharpening to keep gouache ink lines razor-sharp on iPad Retina
        img = img.filter(ImageFilter.UnsharpMask(radius=0.8, percent=45, threshold=2))

        for quality in (84, 80, 76, 72, 68):
            img.save(dst, format="WEBP", quality=quality, method=6)
            size = dst.stat().st_size
            if size <= max_bytes:
                print(f"OK  {dst.name}: {ROOM_TARGET_SIZE[0]}x{ROOM_TARGET_SIZE[1]} q={quality} -> {size / 1024:.1f} kB")
                return size

        size = dst.stat().st_size
        print(
            f"WARN {dst.name}: exceeded {max_bytes / 1024:.0f} kB budget ({size / 1024:.1f} kB)",
            file=sys.stderr,
        )
        return size


def main() -> int:
    parser = argparse.ArgumentParser(description="Optimize QuestVault WebP art assets")
    parser.add_argument("--src", required=True, help="Source image path")
    parser.add_argument("--dst", required=True, help="Destination .webp path")
    parser.add_argument("--max-kb", type=int, default=240, help="Max file size in kB")
    args = parser.parse_args()

    src = Path(args.src)
    dst = Path(args.dst)
    if not src.is_file():
        print(f"ERROR: source file not found: {src}", file=sys.stderr)
        return 1

    size = optimize_room_image(src, dst, max_bytes=args.max_kb * 1024)
    return 0 if size <= args.max_kb * 1024 else 1


if __name__ == "__main__":
    raise SystemExit(main())
