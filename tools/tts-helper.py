#!/usr/bin/env python3
"""
APC Design Hub Trilingual Neural TTS & Ambient Audio Mixer Helper (VI / EN / ZH).

Default male presenter voices by language (--lang):
  - vi (Southern Vietnamese Male — Nam Miền Nam):
      engine=vieneu (local ONNX VieNeu-TTS v3 Turbo), voice="Minh Triết" (tempo 1.06x)
      Other Southern Male presets: "Thái Sơn", "Adam", "Đức Trí"
  - en (English Male Presenter):
      engine=edge (Microsoft Edge-TTS Neural), voice="en-US-AndrewMultilingualNeural" (tempo 1.04x)
      Other EN Male presets: "en-US-BrianMultilingualNeural", "en-US-GuyNeural"
  - zh (Mandarin Chinese Male Presenter):
      engine=edge (Microsoft Edge-TTS Neural), voice="zh-CN-YunyangNeural" (tempo 1.05x)
      Other ZH Male presets: "zh-CN-YunxiNeural", "zh-CN-YunjianNeural"

Usage:
  python tools/tts-helper.py <spec.json> <work_dir> <out.m4a> <out_meta.json> [--lang=vi|en|zh] [--engine=auto|vieneu|edge|gtts] [--voice="..."] [--tempo=1.06]
  python tools/tts-helper.py --list-voices
  python tools/tts-helper.py --sample=<out.mp3> --lang=en [--voice="en-US-AndrewMultilingualNeural"]
"""
import argparse
import asyncio
import json
import math
import os
import re
import struct
import subprocess
import sys
import tempfile
import wave

import imageio_ffmpeg

os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

LANG_DEFAULTS = {
    "vi": {
        "engine": "vieneu",
        "voice": "Minh Triết",
        "tempo": 1.06,
        "edge_voice": "vi-VN-NamMinhNeural",
        "gtts_lang": "vi",
        "sample": (
            "Lộ giới mười hai mét, xây nhà cao hai mươi hai mét thì phải lùi bao nhiêu mét "
            "để không bị trả hồ sơ xin phép? Mở ngay Design Hub, kéo thanh trượt thông số "
            "và đối chiếu QCVN 01 năm 2026 chỉ trong ba mươi giây!"
        ),
    },
    "en": {
        "engine": "edge",
        "voice": "en-US-AndrewMultilingualNeural",
        "tempo": 1.04,
        "edge_voice": "en-US-AndrewMultilingualNeural",
        "gtts_lang": "en",
        "sample": (
            "Designing a 22-meter building on a 12-meter street in Vietnam? "
            "Stop digging through static PDFs. Open Design Hub, drag the live sliders, "
            "and verify exact QCVN 01:2026 setbacks in 30 seconds!"
        ),
    },
    "zh": {
        "engine": "edge",
        "voice": "zh-CN-YunyangNeural",
        "tempo": 1.05,
        "edge_voice": "zh-CN-YunyangNeural",
        "gtts_lang": "zh-CN",
        "sample": (
            "在越南12米道路上建22米高的建筑，退线距离到底要留几米？"
            "别再翻找静态PDF了！打开 Design Hub，拖动滑块，30秒内实时核对越南 QCVN 01:2026 规范！"
        ),
    },
}

VOICE_CATALOG = {
    "vi": [
        ("Minh Triết", "vieneu", "Nam · Miền Nam · Phong cách tin tức (Mặc định — rõ ràng, chuyên nghiệp)"),
        ("Thái Sơn", "vieneu", "Nam · Miền Nam · Phong cách kể chuyện (Ấm áp, gần gũi)"),
        ("Adam", "vieneu", "Nam · Miền Nam · Giọng đọc tự nhiên (Trẻ trung, năng động)"),
        ("Đức Trí", "vieneu", "Nam · Miền Nam · Phong cách đọc truyện (Trầm ổn, dễ nghe)"),
    ],
    "en": [
        ("en-US-AndrewMultilingualNeural", "edge", "US Male · Warm multilingual presenter (Default — reads QCVN & VN place names cleanly)"),
        ("en-US-BrianMultilingualNeural", "edge", "US Male · Calm documentary/technical explainer"),
        ("en-US-GuyNeural", "edge", "US Male · Standard broadcast narration"),
    ],
    "zh": [
        ("zh-CN-YunyangNeural", "edge", "普通话男声 · 专业新闻/规范解说风格 (默认 — 沉稳清晰)"),
        ("zh-CN-YunxiNeural", "edge", "普通话男声 · 轻松自然短视频风格 (活泼亲切)"),
        ("zh-CN-YunjianNeural", "edge", "普通话男声 · 节奏感强解说风格 (干练有力)"),
    ],
}

DEFAULT_TEMPO_BY_ENGINE = {
    "vieneu": 1.06,
    "edge": 1.04,
    "gtts": 1.18,
}

_VIENEU_INSTANCE = None


def get_vieneu():
    global _VIENEU_INSTANCE
    if _VIENEU_INSTANCE is None:
        from vieneu import Vieneu
        _VIENEU_INSTANCE = Vieneu()
    return _VIENEU_INSTANCE


def pace_to_wav(raw_audio: str, paced_wav: str, tempo: float):
    """Normalize voice clip to 44.1kHz stereo WAV with subtle tempo & clean edge trimming."""
    tempo_filter = f"atempo={tempo:.3f}," if abs(tempo - 1.0) > 0.005 else ""
    af = (
        f"{tempo_filter}"
        "highpass=f=75,"
        "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-42dB,"
        "areverse,"
        "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-42dB,"
        "areverse,"
        "loudnorm=I=-16:TP=-1.5:LRA=9"
    )
    proc = subprocess.run(
        [FFMPEG, "-y", "-i", raw_audio, "-af", af, "-ar", "44100", "-ac", "2", paced_wav],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        encoding="utf-8",
        errors="ignore",
    )
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg voice pace failed:\n{proc.stderr[-600:]}")


def resolve_config(lang: str, engine: str, voice: str, tempo: float | None):
    lg = (lang or "vi").strip().lower()
    if lg not in LANG_DEFAULTS:
        lg = "vi"
    cfg = LANG_DEFAULTS[lg]

    eng = (engine or "auto").strip().lower()
    if eng == "auto":
        eng = os.environ.get(f"APC_TTS_ENGINE_{lg.upper()}", "").strip().lower() or cfg["engine"]
    # VieNeu-TTS is Vietnamese-specialized; automatically use edge-tts for EN/ZH if user passed auto/vieneu
    if eng == "vieneu" and lg != "vi":
        eng = "edge"

    if eng == "vieneu":
        try:
            import vieneu  # noqa: F401
        except Exception as exc:
            print(f"[tts-helper] WARNING: vieneu unavailable ({exc}); falling back to edge-tts", file=sys.stderr)
            eng = "edge"
    if eng == "edge":
        try:
            import edge_tts  # noqa: F401
        except Exception:
            eng = "gtts"

    eff_voice = (voice or "").strip() or os.environ.get(f"APC_TTS_VOICE_{lg.upper()}", "").strip() or cfg["voice"]
    if eng == "edge" and "-" not in eff_voice:
        eff_voice = cfg["edge_voice"]

    if tempo is not None:
        eff_tempo = tempo
    else:
        env_t = os.environ.get("APC_TTS_TEMPO", "").strip()
        eff_tempo = float(env_t) if env_t else (cfg["tempo"] if eng == cfg["engine"] else DEFAULT_TEMPO_BY_ENGINE.get(eng, 1.06))

    return lg, eng, eff_voice, eff_tempo


def synth_line(text: str, raw_base: str, paced_wav: str, lang: str, engine: str, voice: str, tempo: float):
    if engine == "vieneu":
        tts = get_vieneu()
        v_obj = tts.get_preset_voice(voice)
        raw_wav = raw_base + ".wav"
        audio = tts.infer(
            text=text,
            voice=v_obj,
            temperature=0.65,
            top_k=25,
            top_p=0.92,
            repetition_penalty=1.18,
            silence_p=0.14,
            denoise=True,
        )
        tts.save(audio, raw_wav)
        pace_to_wav(raw_wav, paced_wav, tempo)
        return

    if engine == "edge":
        import edge_tts
        import random
        import time

        raw_mp3 = raw_base + ".mp3"
        last_err = None
        for attempt in range(7):
            try:
                if attempt > 0:
                    time.sleep(min(8.0, 1.1 * attempt + random.uniform(0.2, 0.9)))
                asyncio.run(edge_tts.Communicate(text, voice).save(raw_mp3))
                if os.path.exists(raw_mp3) and os.path.getsize(raw_mp3) > 256:
                    pace_to_wav(raw_mp3, paced_wav, tempo)
                    return
                raise RuntimeError("edge-tts produced empty output")
            except Exception as exc:
                last_err = exc
        print(f"[tts-helper] WARNING: edge-tts failed after retries ({last_err}); falling back to gTTS", file=sys.stderr)
        engine = "gtts"

    if engine == "gtts":
        from gtts import gTTS

        gtts_lang = LANG_DEFAULTS.get(lang, LANG_DEFAULTS["vi"])["gtts_lang"]
        raw_mp3 = raw_base + ".mp3"
        gTTS(text=text, lang=gtts_lang, slow=False).save(raw_mp3)
        pace_to_wav(raw_mp3, paced_wav, tempo)
        return

    raise ValueError(f"Unsupported TTS engine: {engine}")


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


def build_audio(spec_path: str, work_dir: str, out_m4a: str, out_meta: str, lang: str, engine: str, voice: str, tempo: float | None):
    lg, eng, eff_voice, eff_tempo = resolve_config(lang, engine, voice, tempo)

    with open(spec_path, "r", encoding="utf-8") as f:
        spec = json.load(f)

    os.makedirs(work_dir, exist_ok=True)
    beats = spec["beats"]
    timeline = []
    cur_t = 0.30
    concat_inputs = []
    filter_parts = []

    print(f"[tts-helper] Synthesizing {len(beats)} beats (lang={lg}, engine={eng}, voice='{eff_voice}', tempo={eff_tempo:.2f}x)")
    for idx, b in enumerate(beats):
        sub_lines = b["lines"]
        beat_start = cur_t
        sub_timings = []
        for li, line in enumerate(sub_lines):
            raw_base = os.path.join(work_dir, f"b{idx}_l{li}_raw")
            paced_wav = os.path.join(work_dir, f"b{idx}_l{li}.wav")
            synth_line(line["voice"], raw_base, paced_wav, lg, eng, eff_voice, eff_tempo)
            dur = probe_duration(paced_wav)
            start_t = cur_t
            end_t = start_t + dur
            sub_timings.append({
                "start": round(start_t, 3),
                "end": round(end_t, 3),
                "caption": line["caption"],
            })
            concat_inputs.append((paced_wav, start_t))
            cur_t = end_t + 0.18
        cur_t += 0.26
        timeline.append({
            "id": b["id"],
            "chapter": b["chapter"],
            "start": round(beat_start, 3),
            "end": round(cur_t, 3),
            "subtitles": sub_timings,
        })

    # Ensure full outro hold (never clip beat 6!) and respect max_dur (e.g. 58.0s for YouTube Shorts)
    total_dur = max(22.0, round(cur_t + 0.8, 2))
    if total_dur > 58.5:
        scale = 57.5 / total_dur
        print(f"[tts-helper] Compressing timeline slightly ({total_dur:.2f}s -> 57.50s) to fit Shorts <= 60s")
        # Re-pace each clip proportionally so voice stays crisp and synced with subtitles
        new_inputs = []
        new_t = 0.25
        for idx_b, b_meta in enumerate(timeline):
            b_start = new_t
            for sub in b_meta["subtitles"]:
                # Find matching wav
                old_wav, _ = concat_inputs.pop(0)
                sped_wav = old_wav.replace(".wav", "_fit.wav")
                spd = min(1.35, 1.0 / scale)
                subprocess.run(
                    [FFMPEG, "-y", "-i", old_wav, "-af", f"atempo={spd:.4f}", "-ar", "44100", "-ac", "2", sped_wav],
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True,
                )
                nd = probe_duration(sped_wav)
                sub["start"] = round(new_t, 3)
                sub["end"] = round(new_t + nd, 3)
                new_inputs.append((sped_wav, new_t))
                new_t = new_t + nd + 0.14
            new_t += 0.20
            b_meta["start"] = round(b_start, 3)
            b_meta["end"] = round(new_t, 3)
        concat_inputs = new_inputs
        total_dur = min(58.5, round(new_t + 1.2, 2))
    timeline[-1]["end"] = total_dur

    ambient_wav = os.path.join(work_dir, "ambient.wav")
    generate_ambient_wav(ambient_wav, total_dur)

    cmd = [FFMPEG, "-y", "-i", ambient_wav]
    for wav_p, _ in concat_inputs:
        cmd.extend(["-i", wav_p])

    mix_labels = ["[bg]"]
    # Voice normalized to -16 LUFS; ambient pad sits ~22 dB below voice (-38 LUFS)
    filter_parts.append(f"[0:a]volume=0.10,atrim=0:{total_dur}[bg]")
    for i, (_, st) in enumerate(concat_inputs):
        delay_ms = int(round(st * 1000))
        lbl = f"v{i}"
        filter_parts.append(f"[{i+1}:a]volume=1.00,adelay={delay_ms}|{delay_ms}[{lbl}]")
        mix_labels.append(f"[{lbl}]")

    filter_parts.append(
        "".join(mix_labels)
        + f"amix=inputs={len(mix_labels)}:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95[out]"
    )

    cmd.extend([
        "-filter_complex", ";".join(filter_parts),
        "-map", "[out]",
        "-c:a", "aac",
        "-b:a", "96k",
        "-t", str(total_dur),
        out_m4a,
    ])
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="ignore")
    if res.returncode != 0:
        raise RuntimeError(f"FFmpeg audio mix failed:\n{res.stderr[-1000:]}")

    with open(out_meta, "w", encoding="utf-8") as f:
        json.dump(
            {
                "duration": total_dur,
                "lang": lg,
                "engine": eng,
                "voice": eff_voice,
                "tempo": eff_tempo,
                "timeline": timeline,
            },
            f,
            ensure_ascii=False,
            indent=2,
        )
    print(f"[tts-helper] Built audio {out_m4a} ({total_dur:.2f}s, {len(concat_inputs)} lines, lang={lg}, engine={eng}, voice='{eff_voice}')")


def build_sample(out_path: str, text: str, lang: str, engine: str, voice: str, tempo: float | None):
    lg, eng, eff_voice, eff_tempo = resolve_config(lang, engine, voice, tempo)
    sample_text = (text or "").strip() or LANG_DEFAULTS[lg]["sample"]

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="apc-tts-sample-") as wd:
        raw_base = os.path.join(wd, "sample_raw")
        paced_wav = os.path.join(wd, "sample_paced.wav")
        synth_line(sample_text, raw_base, paced_wav, lg, eng, eff_voice, eff_tempo)
        dur = round(probe_duration(paced_wav) + 0.8, 2)
        ambient_wav = os.path.join(wd, "ambient.wav")
        generate_ambient_wav(ambient_wav, dur)

        ext = os.path.splitext(out_path)[1].lower()
        codec_args = ["-c:a", "libmp3lame", "-b:a", "160k"] if ext == ".mp3" else ["-c:a", "aac", "-b:a", "128k"]
        if ext == ".wav":
            codec_args = ["-c:a", "pcm_s16le"]

        cmd = [
            FFMPEG, "-y",
            "-i", ambient_wav,
            "-i", paced_wav,
            "-filter_complex",
            f"[0:a]volume=0.12,atrim=0:{dur}[bg];[1:a]volume=1.12,adelay=200|200[v0];[bg][v0]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95[out]",
            "-map", "[out]",
            *codec_args,
            "-t", str(dur),
            out_path,
        ]
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="ignore")
        if res.returncode != 0:
            raise RuntimeError(f"FFmpeg sample mix failed:\n{res.stderr[-800:]}")
        print(f"[tts-helper] Sample saved -> {out_path} ({dur:.2f}s, lang={lg}, engine={eng}, voice='{eff_voice}', tempo={eff_tempo:.2f}x)")


def main():
    parser = argparse.ArgumentParser(description="APC Design Hub Trilingual Neural TTS Helper (VI Southern Male / EN / ZH)")
    parser.add_argument("positional", nargs="*", help="<spec.json> <work_dir> <out.m4a> <out_meta.json>")
    parser.add_argument("--lang", default="vi", choices=["vi", "en", "zh"])
    parser.add_argument("--engine", default="auto", choices=["auto", "vieneu", "edge", "gtts"])
    parser.add_argument("--voice", default="")
    parser.add_argument("--tempo", type=float, default=None)
    parser.add_argument("--list-voices", action="store_true")
    parser.add_argument("--sample", default="", help="Output path (.mp3/.m4a/.wav) for a voice audition clip")
    parser.add_argument("--text", default="")
    args = parser.parse_args()

    if args.list_voices:
        for lg, title in [
            ("vi", "VI — Tiếng Việt (Nam Miền Nam · VieNeu-TTS v3 Turbo Local ONNX)"),
            ("en", "EN — English (Male Presenter · Edge-TTS Neural)"),
            ("zh", "ZH — 中文普通话 (男声主播 · Edge-TTS Neural)"),
        ]:
            print(f"\n=== {title} ===")
            for v_name, v_eng, v_desc in VOICE_CATALOG[lg]:
                print(f"  - {v_name} [{v_eng}]: {v_desc}")
        return

    if args.sample:
        build_sample(args.sample, args.text, args.lang, args.engine, args.voice, args.tempo)
        return

    if len(args.positional) != 4:
        parser.print_help()
        sys.exit(1)

    build_audio(
        args.positional[0], args.positional[1], args.positional[2], args.positional[3],
        args.lang, args.engine, args.voice, args.tempo,
    )


if __name__ == "__main__":
    main()
