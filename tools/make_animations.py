"""Buat spritesheet animasi dari satu PNG karakter.

Tiap karakter mendapat 56 frame (idle 12, move 16, attack 12, hurt 6,
special 10) yang disusun dalam grid 8 kolom. Gerakan memakai geser piksel
integer + squash ringan supaya palet pixel art tetap tajam dan file kecil.

Jalankan: python tools/make_animations.py
"""

import math
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "frontend", "public", "assets")
OUT = os.path.join(SRC, "anim")

CHARS = {
    "hero": "hero.png",
    "boss_goblin": "goblin bos.png",
    "boss_skeleton": "skeleton bos.png",
    "boss_zombie": "zombie bos.png",
    "boss_slime": "bos slime.png",
    "boss_naga": "bos naga.png",
    "minion_goblin": "minion goblin.png",
    "minion_skeleton": "minion skeleton.png",
    "minion_zombie": "zombie minion.png",
    "minion_slime": "minion slime.png",
}

ACTIONS = [("idle", 12), ("move", 16), ("attack", 12), ("hurt", 6), ("special", 10)]
SIZE = 128
COLS = 8


def frame_for(base, action, i, total):
    t = i / total
    phase = t * math.tau
    dx = 0
    dy = 0
    sx = 1.0
    sy = 1.0

    if action == "idle":
        dy = int(round(1.5 * math.sin(phase)))
        sx = 1 + 0.02 * math.sin(phase)
        sy = 1 - 0.02 * math.sin(phase)
    elif action == "move":
        dx = int(round(3 * math.sin(phase * 2)))
        dy = int(round(2.5 * math.sin(phase * 2)))
        sx = 1 + 0.02 * math.sin(phase * 2)
        sy = 1 - 0.02 * math.sin(phase * 2)
    elif action == "attack":
        lunge = math.sin(math.pi * t)
        dx = int(round(12 * lunge))
        dy = -int(round(4 * lunge))
        sx = 1 - 0.03 * lunge
        sy = 1 + 0.05 * lunge
    elif action == "hurt":
        dx = 4 if i % 2 == 0 else -4
        dy = 2
    elif action == "special":
        dx = int(round(4 * math.sin(phase)))
        dy = -int(round(5 * math.sin(phase)))

    w = max(8, int(round(SIZE * sx)))
    h = max(8, int(round(SIZE * sy)))
    scaled = base.resize((w, h), Image.Resampling.NEAREST)

    frame = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))

    # Aura ditaruh di belakang badan supaya tidak mencampur warna karakter.
    if action == "special":
        d = ImageDraw.Draw(frame)
        r = int(38 + 14 * (0.5 + 0.5 * math.sin(phase)))
        cx, cy = 64, 82
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 90, 50, 44))
        d.ellipse((cx - r + 6, cy - r + 6, cx + r - 6, cy + r - 6), outline=(255, 165, 80, 110), width=2)

    frame.paste(scaled, ((SIZE - w) // 2 + dx, SIZE - h + dy), scaled)

    if action == "attack":
        d = ImageDraw.Draw(frame)
        lift = int(20 + 16 * math.sin(math.pi * t))
        d.line((86, 96 - lift, 116, 58 - lift), fill=(255, 255, 235, 255), width=4)
        d.line((92, 100 - lift, 120, 66 - lift), fill=(255, 240, 180, 180), width=2)

    return frame


def main():
    os.makedirs(OUT, exist_ok=True)
    total_frames = 0
    for char, filename in CHARS.items():
        src = os.path.join(SRC, filename)
        if not os.path.exists(src):
            print(f"lewati {char}: {filename} tidak ada")
            continue
        base = Image.open(src).convert("RGBA")
        frames = []
        for action, count in ACTIONS:
            for i in range(count):
                frames.append(frame_for(base, action, i, count))

        rows = math.ceil(len(frames) / COLS)
        sheet = Image.new("RGBA", (COLS * SIZE, rows * SIZE), (0, 0, 0, 0))
        for index, frame in enumerate(frames):
            sheet.paste(frame, ((index % COLS) * SIZE, (index // COLS) * SIZE))

        out = os.path.join(OUT, f"{char}.webp")
        sheet.save(out, "WEBP", lossless=True, method=6)
        size_kb = os.path.getsize(out) / 1024
        print(f"{char}: {len(frames)} frame, {size_kb:.0f} KB")
        total_frames += len(frames)
    print(f"total frame: {total_frames}")


if __name__ == "__main__":
    main()
