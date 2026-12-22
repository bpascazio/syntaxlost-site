#!/usr/bin/env python3
"""Raster brand images. Requires Pillow. Output is committed, so deploys do not need this."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
FONT = Path("/usr/share/fonts/truetype/liberation")


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONT / name), size)


def og() -> None:
    image = Image.new("RGB", (1200, 630), "#f4efe6")
    draw = ImageDraw.Draw(image)
    draw.rectangle((0, 0, 1199, 629), outline="#8d5a32", width=18)
    draw.rectangle((14, 14, 1185, 615), outline="#c4a06a", width=3)
    draw.text((88, 148), "SYNTAXLOST.COM", font=font("LiberationMono-Regular.ttf", 22), fill="#135c3e")
    draw.text((80, 196), "Syntax Lost", font=font("LiberationSerif-Bold.ttf", 108), fill="#1c1914")
    draw.text((86, 340), "A little AI coding therapy.", font=font("LiberationSerif-Italic.ttf", 46), fill="#135c3e")
    draw.text((88, 500), "code along    ·    look up", font=font("LiberationMono-Regular.ttf", 22), fill="#5c564c")
    image.save(PUBLIC / "og.png", optimize=True)


def icon(size: int) -> Image.Image:
    image = Image.new("RGB", (size, size), "#241c16")
    draw = ImageDraw.Draw(image)
    pad = max(2, size // 22)
    radius = size // 6
    draw.rounded_rectangle((pad, pad, size - 1 - pad, size - 1 - pad), radius=radius, outline="#c4a06a", width=max(2, size // 28))
    # greater-than
    x1, y1 = int(size * 0.26), int(size * 0.34)
    x2, y2 = int(size * 0.42), int(size * 0.50)
    x3, y3 = int(size * 0.26), int(size * 0.66)
    width = max(2, size // 16)
    draw.line((x1, y1, x2, y2), fill="#f3eee4", width=width)
    draw.line((x2, y2, x3, y3), fill="#f3eee4", width=width)
    # cursor
    draw.rectangle(
        (int(size * 0.50), int(size * 0.58), int(size * 0.74), int(size * 0.66)),
        fill="#3dbe8a",
    )
    return image


def main() -> None:
    og()
    icon(180).save(PUBLIC / "apple-touch-icon.png", optimize=True)
    icon(32).save(PUBLIC / "favicon-32.png", optimize=True)
    print("wrote og.png, apple-touch-icon.png, favicon-32.png")


if __name__ == "__main__":
    main()
