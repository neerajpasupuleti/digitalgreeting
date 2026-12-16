from PIL import Image, ImageDraw
import os, random, wave, struct, math

base = r"D:\birthday"
os.makedirs(os.path.join(base, "images"), exist_ok=True)
os.makedirs(os.path.join(base, "media"), exist_ok=True)
os.makedirs(os.path.join(base, "assets"), exist_ok=True)

msgs = [
    "Our first memory",
    "That day we laughed",
    "My favorite smile",
    "A moment to keep",
    "You + Me",
    "More memories ahead",
]
for i, m in enumerate(msgs, 1):
    img = Image.new("RGB", (900, 1200), (255, 230, 238))
    d = ImageDraw.Draw(img)
    for y in range(1200):
        r = 255 - int(y * 0.02)
        g = 225 - int(y * 0.03)
        b = 235 - int(y * 0.01)
        d.line([(0, y), (900, y)], fill=(max(180, r), max(180, g), max(200, b)))
    random.seed(i)
    for _ in range(18):
        x = random.randint(0, 900)
        y = random.randint(0, 1200)
        rad = random.randint(30, 180)
        col = (255, random.randint(200, 245), random.randint(210, 245))
        d.ellipse([x - rad, y - rad, x + rad, y + rad], outline=col, width=3)
    d.rectangle([70, 70, 830, 1130], outline=(212, 175, 55), width=6)
    d.text((450, 500), f"Photo {i}", fill=(140, 60, 90), anchor="mm")
    d.text((450, 590), m, fill=(120, 50, 80), anchor="mm")
    d.text((450, 670), "Replace with your photo", fill=(150, 90, 110), anchor="mm")
    img.save(os.path.join(base, "images", f"photo{i}.jpg"), quality=92)

# OG image - no spoiler
img = Image.new("RGB", (1200, 630), (40, 20, 30))
d = ImageDraw.Draw(img)
for y in range(630):
    r = 40 + int(y * 0.08)
    g = 20 + int(y * 0.03)
    b = 35 + int(y * 0.07)
    d.line([(0, y), (1200, y)], fill=(min(120, r), min(60, g), min(90, b)))
for _ in range(80):
    x = random.randint(0, 1200)
    y = random.randint(0, 630)
    s = random.randint(1, 3)
    d.ellipse([x - s, y - s, x + s, y + s], fill=(255, 240, 245))
d.text((600, 250), "A little something for you", fill=(255, 220, 230), anchor="mm")
d.text((600, 335), "💌", fill=(255, 210, 220), anchor="mm")
d.rectangle([330, 390, 870, 470], outline=(212, 175, 55), width=3)
d.text((600, 430), "Tap to open when you're ready", fill=(255, 235, 240), anchor="mm")
img.save(os.path.join(base, "assets", "og-image.png"))

# favicon png
fav = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
d = ImageDraw.Draw(fav)
d.ellipse([14, 24, 114, 114], fill=(255, 170, 190, 255))
d.rectangle([30, 18, 98, 40], fill=(255, 245, 230, 255))
d.rectangle([61, 2, 67, 24], fill=(255, 120, 150, 255))
d.ellipse([58, -2, 70, 10], fill=(255, 210, 80, 255))
fav.save(os.path.join(base, "assets", "favicon.png"))


def write_wav(path, duration=2.0, volume=0.2, kind="tone"):
    sr = 22050
    n = int(sr * duration)
    with wave.open(path, "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        for i in range(n):
            t = i / sr
            if kind == "heartbeat":
                p = t % 1.0
                env = math.exp(-p * 6) if p < 0.2 else (math.exp(-(p - 0.3) * 8) * 0.6 if 0.3 < p < 0.5 else 0)
                val = math.sin(2 * math.pi * 60 * t) * env
            elif kind == "ambient":
                val = 0.4 * math.sin(2 * math.pi * 220 * t) + 0.25 * math.sin(2 * math.pi * 277.18 * t) + 0.2 * math.sin(2 * math.pi * 329.63 * t)
                val *= 0.5 + 0.5 * math.sin(2 * math.pi * 0.1 * t)
                val *= 0.3
            elif kind == "sparkle":
                env = max(0, 1 - t / duration)
                val = math.sin(2 * math.pi * (800 + 600 * t) * t) * env
            elif kind == "reveal":
                env = max(0, 1 - t / duration)
                val = (math.sin(2 * math.pi * 523 * t) + math.sin(2 * math.pi * 659 * t) + math.sin(2 * math.pi * 784 * t)) * 0.33 * env
            elif kind == "birthday":
                notes = [523, 523, 587, 523, 698, 659, 523, 523, 587, 523, 784, 698, 523, 523, 1046, 880, 698, 659, 587]
                idx = min(int(t / 0.32), len(notes) - 1)
                env = max(0, 1 - ((t % 0.32) / 0.32)) * 0.8
                val = math.sin(2 * math.pi * notes[idx] * t) * env
            else:
                val = math.sin(2 * math.pi * 440 * t)
            sample = int(max(-1, min(1, val * volume)) * 32767)
            w.writeframes(struct.pack("<h", sample))


write_wav(os.path.join(base, "media", "ambient.wav"), duration=8.0, kind="ambient", volume=0.35)
write_wav(os.path.join(base, "media", "heartbeat.wav"), duration=2.0, kind="heartbeat", volume=0.6)
write_wav(os.path.join(base, "media", "reveal.wav"), duration=2.5, kind="reveal", volume=0.4)
write_wav(os.path.join(base, "media", "sparkle.wav"), duration=0.8, kind="sparkle", volume=0.3)
write_wav(os.path.join(base, "media", "birthday.wav"), duration=6.5, kind="birthday", volume=0.35)
write_wav(os.path.join(base, "media", "message.wav"), duration=3.0, kind="ambient", volume=0.2)
print("ok")
