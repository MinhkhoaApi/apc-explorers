"""Xuất HTML thành MP4 1080x1920, giữ giọng đọc gốc và trộn SFX.
Cài:   pip install playwright numpy && playwright install chromium   (cần có ffmpeg)
Chạy:  python tools/render-parking-v2.py parking-pilot-vi.mp4 tools/pilot-sections/parking-v2-vi.mp4 [--fps 24]
Đặt cùng thư mục với parking-v2.html
"""
import argparse, pathlib, subprocess, tempfile, wave
import numpy as np
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument("goc"); ap.add_argument("ra"); ap.add_argument("--fps", type=int, default=24)
a = ap.parse_args()
here = pathlib.Path(__file__).resolve().parent
SR, DUR = 44100, 23.2

# ---------- SFX tổng hợp ----------
rng = np.random.default_rng(1)
T = lambda d: np.arange(int(d * SR)) / SR
def smooth(x, n): return np.convolve(x, np.ones(n) / n, "same")
def whoosh(d=.4): t = T(d); n = smooth(rng.normal(size=t.size), 14); return n * np.sin(np.pi * t / d) ** 2 * 1.6
def popp(f=520): t = T(.12); return np.sin(2*np.pi*(f*t + 1800*t*t)) * np.exp(-t*34)
def thud(): t = T(.35); return np.sin(2*np.pi*(95*t - 60*t*t)) * np.exp(-t*13) * 1.5
def click(): t = T(.05); return rng.normal(size=t.size) * np.exp(-t*160) * .8
def buzz(d=.55): t = T(d); return np.sign(np.sin(2*np.pi*100*t)) * (.5 + .5*rng.random(t.size)) * np.exp(-t*3) * .5
def beep(n=3):
    t = T(.09); b = np.sin(2*np.pi*1900*t) * np.sin(np.pi*t/.09); return np.concatenate([np.r_[b, np.zeros(int(.09*SR))] for _ in range(n)]) * .6
def spray(d=1.7): t = T(d); n = np.diff(rng.normal(size=t.size+1)); return smooth(n, 3) * np.minimum(1, t*6) * np.minimum(1, (d-t)*3) * .5
def fire(d=2.1): t = T(d); return (smooth(rng.normal(size=t.size), 60)*3 + (rng.random(t.size) > .9994)*rng.normal(size=t.size)*2) * np.minimum(1, t*5) * np.minimum(1, (d-t)*4)
def ding(): t = T(.9); return (np.sin(2*np.pi*1047*t) + .6*np.sin(2*np.pi*1568*t)) * np.exp(-t*5) * .6
CUES = [(.0, thud(), .5), (.55, popp(), .3), (1.45, popp(420), .3), (2.38, whoosh(), .35), (2.42, fire(), .28),
        (4.42, whoosh(.45), .5), (4.95, popp(620), .25), (5.45, thud(), .3), (5.92, popp(), .3), (6.74, whoosh(.6), .25), (7.5, popp(700), .3),
        (8.24, whoosh(.3), .35), (8.36, buzz(), .22), (8.86, click(), .7), (9.05, ding(), .16),
        (9.8, beep(), .22), (10.72, spray(), .3), (12.46, whoosh(.45), .45), (12.75, ding(), .2),
        (15.76, whoosh(.3), .25), (16.1, whoosh(.95), .3), (17.12, thud(), .75), (18.12, whoosh(.45), .4),
        (19.17, click(), .8), (19.27, ding(), .28), (19.45, popp(), .2), (20.55, popp(620), .2), (21.7, popp(760), .3)]
mix = np.zeros(int(DUR * SR) + SR)
for at, s, v in CUES:
    i = int(at * SR); mix[i:i+s.size] += s * v
mix = np.clip(mix[:int(DUR*SR)] * .4, -1, 1)  # .4 = âm lượng chung của SFX

with tempfile.TemporaryDirectory() as d:
    sfx = f"{d}/sfx.wav"
    with wave.open(sfx, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype("<i2").tobytes())
    ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", str(a.fps), "-i", "-",
        "-i", a.goc, "-i", sfx, "-filter_complex", "[1:a]aresample=44100,aformat=channel_layouts=stereo,apad[v];[2:a]aformat=channel_layouts=stereo[x];[v][x]amix=inputs=2:duration=shortest:normalize=0,alimiter=limit=0.95[a]",
        "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-c:a", "aac", "-b:a", "192k",
        "-t", str(DUR), "-movflags", "+faststart", a.ra], stdin=subprocess.PIPE)
    with sync_playwright() as pw:
        b = pw.chromium.launch(); pg = b.new_page(viewport={"width": 1080, "height": 1920})
        pg.goto((here / "parking-v2.html").as_uri() + "#render"); pg.evaluate("document.fonts.ready.then(()=>1)")
        for i in range(int(DUR * a.fps)):
            pg.evaluate(f"render({i / a.fps})")
            ff.stdin.write(pg.screenshot(type="jpeg", quality=93))
        b.close()
    ff.stdin.close(); ff.wait()
print("Xong:", a.ra)
