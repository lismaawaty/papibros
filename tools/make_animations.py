"""Buat spritesheet animasi dari PNG karakter tunggal.

Tiap karakter mendapat 56 frame (idle 12, move 16, attack 12, hurt 6, special 10).
Frame dibuat dengan transformasi halus (bob, squash/stretch, lunge, rotasi) plus
overlay slash/merah/glow supaya tidak kaku walaupun sumbernya satu PNG.

Jalankan: python tools/make_animations.py
"""

import math
import os

from PIL import Image, ImageDraw, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "frontend", "public", "assets")
OUT = os.path.join(ROOT, "frontend", "public", "assets", "anim")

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

ACTIONS = {"idle": 12, "move": 16, "attack": 12, "hurt": 6, "special": 10}
SIZE = 128


def frame_for(base, action, i, total):
    t = i / total
    phase = t * math.tau
    sx = 1 + 0.035 * math.sin(phase)
    sy = 1 - 0.045 * math.sin(phase)
    dx = 0
    dy = int(round(2.5 * math.sin(phase)))
    angle = 0

    if action == "move":
        dx = int(round(4 * math.sin(phase * 2)))
        dy = int(round(3.5 * math.sin(phase * 2)))
        angle = 2.5 * math.sin(phase * 2)
    elif action == "attack":
        lunge = math.sin(math.pi * t)
        dx = int(round(11 * lunge))
        dy = int(round(-3 * lunge))
        angle = -5 * lunge
    elif action == "hurt":
        dx = 5 if i % 2 == 0 else -5
        dy = 2
        angle = 4 if i % 2 == 0 else -4
    elif action == "special":
        dx = int(round(6 * math.sin(phase)))
        dy = int(round(-5 * math.sin(phase)))
        angle = 3 * math.sin(phase)

    w = max(8, int(SIZE * sx))
    h = max(8, int(SIZE * sy))
    scaled = base.resize((w, h), Image.Resampling.BICUBIC)
    frame = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    frame.paste(scaled, ((SIZE - w) // 2 + dx, SIZE - h + dy))
    if angle:
        frame = frame.rotate(angle, resample=Image.Resampling.BICUBIC, expand=False, fillcolor=(0, 0, 0, 0))

    mask = frame.getchannel("A")
    if action == "hurt":
        tint = Image.new("RGBA", (SIZE, SIZE), (255, 60, 60, 0))
        tint.putalpha(mask.point(lambda a: int(a * 0.32)))
        frame = Image.alpha_composite(frame, tint)
    elif action == "special":
        glow = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
        d = ImageDraw.Draw(glow)
        r = int(30 + 18 * (0.5 + 0.5 * math.sin(phase)))
        cx, cy = 64, 76
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 90, 60, 70))
        glow.putalpha(Image.composite(glow.getchannel("A"), mask, mask))
        frame = Image.alpha_composite(frame, glow)
    elif action == "attack":
        slash = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
        d = ImageDraw.Draw(slash)
        lift = int(20 + 16 * math.sin(math.pi * t))
        d.line((86, 96 - lift, 116, 58 - lift), fill=(255, 255, 235, 190), width=4)
        d.line((92, 100 - lift, 120, 66 - lift), fill=(255, 240, 180, 110), width=2)
        frame = Image.alpha_composite(frame, slash)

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
        char_dir = os.path.join(OUT, char)
        os.makedirs(char_dir, exist_ok=True)
        for action, count in ACTIONS.items():
            sheet = Image.new("RGBA", (SIZE * count, SIZE), (0, 0, 0, 0))
            for i in range(count):
                sheet.paste(frame_for(base, action, i, count), (i * SIZE, 0))
            sheet.save(os.path.join(char_dir, f"{action}.png"), optimize=True)
            total_frames += count
        print(f"{char}: {sum(ACTIONS.values())} frame")
    print(f"total frame: {total_frames}")


if __name__ == "__main__":
    main()
