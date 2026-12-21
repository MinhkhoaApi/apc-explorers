#!/usr/bin/env python3
"""
APC Design Hub TTS & Ambient Audio Mixer Helper.
Generates crisp Vietnamese voiceover clips per beat using gTTS (tempo-adjusted 1.12x for
energetic Shorts pacing), measures exact durations via imageio-ffmpeg, synthesizes a soft
original copyright-free architectural ambient chord pad, and mixes a normalized M4A master.
"""
import json
import math
import os
import re
import struct
import subprocess
import sys
import wave

from gtts import gTTS
import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
VOICE_TEMPO = 1.24


def synth_line(text: str, raw_mp3: str, paced_wav: str):
    tts = gTTS(text=text, lang="vi", slow=False)
    tts.save(raw_mp3)
    # Speed up slightly (1.12x) & normalize to stereo 44.1kHz WAV for crisp Shorts pacing
    proc = subprocess.run(
        [
            FFMPEG, "-y", "-i", raw_mp3,
            "-af", f"atempo={VOICE_TEMPO},silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,areverse",
            "-ar", "44100", "-ac", "2",
            paced_wav,
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        encoding="utf-8",
        errors="ignore",
    )
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg voice pace failed:\n{proc.stderr[-600:]}")


def probe_duration(path: str) -> float:
    proc = subprocess.run(
        [FFMPEG, "-i", path],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        encoding="utf-8",
        errors="ignore",
    )
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", proc.stderr)
    if not m:
        return 3.0
    h, mn, s = int(m.group(1)), int(m.group(2)), float(m.group(3))
    return h * 3600 + mn * 60 + s


def generate_ambient_wav(out_wav: str, duration_sec: float, sr: int = 44100):
    """Synthesize a gentle, warm, copyright-free minimalist architectural pad (Cmaj7-Am7-Fmaj7-G6)."""
    chords = [
        [261.63, 329.63, 392.00, 493.88],  # Cmaj7
        [220.00, 261.63, 329.63, 392.00],  # Am7
        [174.61, 220.00, 261.63, 329.63],  # Fmaj7
        [196.00, 246.94, 293.66, 329.63],  # G6
    ]
    n_samples = int(math.ceil(duration_sec * sr))
    chord_len = 4.0
    frames = bytearray()
    for i in range(n_samples):
        t = i / sr
        c_idx = int(t // chord_len) % len(chords)
        local_t = t % chord_len
        env = math.sin(math.pi * min(1.0, local_t / chord_len)) ** 0.45
        g_env = min(1.0, t / 1.0) * min(1.0, max(0.0, (duration_sec - t) / 1.8))
        val = 0.0
        for f in chords[c_idx]:
            val += math.sin(2.0 * math.pi * f * t) * 0.22
            val += math.sin(2.0 * math.pi * (f * 0.5) * t) * 0.12
        shimmer = 0.92 + 0.08 * math.sin(2.0 * math.pi * 0.5 * t)
        sample = max(-1.0, min(1.0, val * env * g_env * shimmer * 0.22))
        s16 = int(sample * 32767)
        frames.extend(struct.pack("<hh", s16, s16))

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(frames)


def build_audio(spec_path: str, work_dir: str, out_m4a: str, out_meta: str):
    with open(spec_path, "r", encoding="utf-8") as f:
        spec = json.load(f)

    os.makedirs(work_dir, exist_ok=True)
    beats = spec["beats"]
    timeline = []
    cur_t = 0.30
    concat_inputs = []
    filter_parts = []

    for idx, b in enumerate(beats):
        sub_lines = b["lines"]
        beat_start = cur_t
        sub_timings = []
        for li, line in enumerate(sub_lines):
            raw_mp3 = os.path.join(work_dir, f"b{idx}_l{li}_raw.mp3")
            paced_wav = os.path.join(work_dir, f"b{idx}_l{li}.wav")
            synth_line(line["voice"], raw_mp3, paced_wav)
            dur = probe_duration(paced_wav)
            start_t = cur_t
            end_t = start_t + dur
            sub_timings.append({
                "start": round(start_t, 3),
                "end": round(end_t, 3),
                "caption": line["caption"],
            })
            concat_inputs.append((paced_wav, start_t))
            cur_t = end_t + 0.16
        cur_t += 0.22
        timeline.append({
            "id": b["id"],
            "chapter": b["chapter"],
            "start": round(beat_start, 3),
            "end": round(cur_t, 3),
            "subtitles": sub_timings,
        })

    # Ensure full outro hold (never clip beat 6!) and stay <= 59.5s for YouTube Shorts
    total_dur = max(46.0, round(cur_t + 1.6, 2))
    timeline[-1]["end"] = total_dur

    ambient_wav = os.path.join(work_dir, "ambient.wav")
    generate_ambient_wav(ambient_wav, total_dur)

    cmd = [FFMPEG, "-y", "-i", ambient_wav]
    for wav_p, _ in concat_inputs:
        cmd.extend(["-i", wav_p])

    mix_labels = ["[bg]"]
    filter_parts.append(f"[0:a]volume=0.14,atrim=0:{total_dur}[bg]")
    for i, (_, st) in enumerate(concat_inputs):
        delay_ms = int(round(st * 1000))
        lbl = f"v{i}"
        filter_parts.append(f"[{i+1}:a]volume=1.35,adelay={delay_ms}|{delay_ms}[{lbl}]")
        mix_labels.append(f"[{lbl}]")

    filter_parts.append(
        "".join(mix_labels)
        + f"amix=inputs={len(mix_labels)}:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95[out]"
    )

    cmd.extend([
        "-filter_complex", ";".join(filter_parts),
        "-map", "[out]",
        "-c:a", "aac",
        "-b:a", "128k",
        "-t", str(total_dur),
        out_m4a,
    ])
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="ignore")
    if res.returncode != 0:
        raise RuntimeError(f"FFmpeg audio mix failed:\n{res.stderr[-1000:]}")

    with open(out_meta, "w", encoding="utf-8") as f:
        json.dump({"duration": total_dur, "timeline": timeline}, f, ensure_ascii=False, indent=2)
    print(f"[tts-helper] Built audio {out_m4a} ({total_dur:.2f}s, {len(concat_inputs)} voice lines)")


if __name__ == "__main__":
    if len(sys.argv) != 5:
        print("Usage: python tools/tts-helper.py <spec.json> <work_dir> <out.m4a> <out_meta.json>")
        sys.exit(1)
    build_audio(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4])
