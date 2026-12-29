"""Xuất HTML thành MP4 1080x1920, giữ giọng đọc gốc và trộn SFX; hoặc xuất riêng lớp phủ trong suốt.
Cài:      pip install playwright numpy && playwright install chromium   (cần có ffmpeg)
Bản đủ:   python tools/render-fire-lift-v2.py elevator-pilot-vi.mp4 elevator/video/fire-lift-vi.mp4
Lớp phủ:  python tools/render-fire-lift-v2.py elevator-pilot-vi.mp4 lop_phu.mov --overlay     (ProRes 4444, nền trong suốt, không tiếng)
Đặt cùng thư mục với fire-lift-v2.html
"""
import argparse, pathlib, subprocess, tempfile, wave
import numpy as np
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument("goc"); ap.add_argument("ra"); ap.add_argument("--fps", type=int, default=24); ap.add_argument("--overlay", action="store_true")
a = ap.parse_args()
here = pathlib.Path(__file__).resolve().parent
SR, DUR = 44100, 22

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
def siren(d=1.6): t = T(d); return np.sin(2*np.pi*(760*t - 260/(2*np.pi*1.4)*np.cos(2*np.pi*1.4*t))) * np.minimum(1, t*4) * np.minimum(1, (d-t)*3) * .4
def air(d=2.2): t = T(d); return smooth(rng.normal(size=t.size), 22) * np.minimum(1, t*2) * np.minimum(1, (d-t)*3) * 1.6
def hum(d=1.0): t = T(d); return (np.sin(2*np.pi*70*t) + .5*np.sin(2*np.pi*140*t)) * np.minimum(1, t*8) * np.minimum(1, (d-t)*5) * .6
CUES = [(0, thud(), .5), (0, siren(1.7), .22), (.35, whoosh(.7), .25), (1.42, whoosh(.5), .25),
        (2.44, fire(2.0), .3), (2.74, popp(420), .3), (3.49, thud(), .85), (4.32, whoosh(.45), .5),
        (4.9, air(2.6), .3), (4.95, popp(620), .25), (5.85, popp(), .3),
        (7.64, whoosh(.3), .3), (8.36, buzz(.3), .25), (8.5, hum(), .35), (8.75, popp(700), .25),
        (9.12, fire(2.4), .24), (9.37, thud(), .4), (9.82, popp(), .25), (10.5, thud(), .6), (10.6, ding(), .2),
        (11.8, whoosh(.3), .3), (12.1, hum(.95), .3), (13.0, ding(), .22), (13.8, spray(1.1), .3),
        (14.9, whoosh(.3), .3), (15.45, thud(), .75), (15.55, ding(), .22), (16.2, whoosh(.45), .4),
        (17.47, click(), .8), (17.57, ding(), .28), (17.95, popp(), .2), (18.95, popp(620), .2), (20.34, popp(760), .3)]
mix = np.zeros(int(DUR * SR) + SR)
for at, s, v in CUES:
    i = int(at * SR); mix[i:i+s.size] += s * v
mix = np.clip(mix[:int(DUR*SR)] * .4, -1, 1)  # .4 = âm lượng chung của SFX

def frames(ff, tag, **shot):
    with sync_playwright() as pw:
        b = pw.chromium.launch(); pg = b.new_page(viewport={"width": 1080, "height": 1920})
        pg.goto((here / "fire-lift-v2.html").as_uri() + tag); pg.evaluate("document.fonts.ready.then(()=>1)")
        for i in range(int(DUR * a.fps)):
            pg.evaluate(f"render({i / a.fps})"); ff.stdin.write(pg.screenshot(**shot))
        b.close()
    ff.stdin.close(); ff.wait()

if a.overlay:
    ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-c:v", "png", "-r", str(a.fps), "-i", "-",
        "-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le", "-alpha_bits", "8", "-qscale:v", "16", a.ra], stdin=subprocess.PIPE)
    frames(ff, "#overlay-render", type="png", omit_background=True)
    print("Xong lớp phủ:", a.ra); raise SystemExit(ff.returncode)

with tempfile.TemporaryDirectory() as d:
    sfx = f"{d}/sfx.wav"
    with wave.open(sfx, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype("<i2").tobytes())
    ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", str(a.fps), "-i", "-",
        "-i", a.goc, "-i", sfx, "-filter_complex", "[1:a]aresample=44100,aformat=channel_layouts=stereo,apad[v];[2:a]aformat=channel_layouts=stereo[x];[v][x]amix=inputs=2:duration=shortest:normalize=0,alimiter=limit=0.95[a]",
        "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-c:a", "aac", "-b:a", "192k",
        "-t", str(DUR), "-movflags", "+faststart", a.ra], stdin=subprocess.PIPE)
    frames(ff, "#render", type="jpeg", quality=93)
print("Xong:", a.ra)
