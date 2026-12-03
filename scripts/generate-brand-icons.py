#!/usr/bin/env python3
"""Draw the Futbol Social mark as PNGs. No third-party image library."""

import struct
import zlib
from pathlib import Path

INK = (10, 15, 26, 255)
SKY = (126, 200, 227, 255)
BEIGE = (239, 230, 216, 255)


def png(width: int, height: int, pixels: bytes) -> bytes:
    def chunk(tag: bytes, data: bytes) -> bytes:
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    raw = b"".join(b"\x00" + pixels[y * width * 4 : (y + 1) * width * 4] for y in range(height))
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )


def draw(size: int, padded: bool) -> bytes:
    pixels = bytearray(size * size * 4)
    cx = cy = (size - 1) / 2
    outer = size * (0.34 if padded else 0.42)
    inner = outer * 0.42

    def set_px(x: int, y: int, color: tuple[int, int, int, int]) -> None:
        if 0 <= x < size and 0 <= y < size:
            i = (y * size + x) * 4
            pixels[i : i + 4] = bytes(color)

    for y in range(size):
        for x in range(size):
            set_px(x, y, INK)
            dx = x - cx
            dy = y - cy
            dist = (dx * dx + dy * dy) ** 0.5
            if dist <= outer:
                set_px(x, y, SKY)
            if dist <= inner:
                set_px(x, y, INK)
            # Two seams so the mark reads as a ball, not a dot.
            if abs(dy) < max(1, size * 0.012) and dist <= outer:
                set_px(x, y, BEIGE)
            if abs(dx * 0.55 + dy) < max(1, size * 0.012) and inner < dist <= outer:
                set_px(x, y, BEIGE)
    return png(size, size, bytes(pixels))


def main() -> None:
    root = Path(__file__).resolve().parents[1]
    public = root / "public" / "icons"
    store = root / "docs" / "store" / "assets"
    public.mkdir(parents=True, exist_ok=True)
    store.mkdir(parents=True, exist_ok=True)
    android_res = root / "android" / "app" / "src" / "main" / "res"
    densities = {
        "mipmap-mdpi": 48,
        "mipmap-hdpi": 72,
        "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144,
        "mipmap-xxxhdpi": 192,
    }
    outputs = {
        public / "icon-192.png": draw(192, False),
        public / "icon-512.png": draw(512, False),
        public / "icon-maskable-512.png": draw(512, True),
        public / "apple-touch-icon.png": draw(180, False),
        root / "public" / "apple-touch-icon.png": draw(180, False),
        store / "icon-1024.png": draw(1024, False),
        root / "ios" / "App" / "App" / "Assets.xcassets" / "AppIcon.appiconset" / "AppIcon-512@2x.png": draw(1024, False),
    }
    for folder, size in densities.items():
        icon = draw(size, False)
        outputs[android_res / folder / "ic_launcher.png"] = icon
        outputs[android_res / folder / "ic_launcher_round.png"] = icon
        outputs[android_res / folder / "ic_launcher_foreground.png"] = draw(size, True)
    for path, data in outputs.items():
        path.write_bytes(data)
        print(path, len(data))


if __name__ == "__main__":
    main()
