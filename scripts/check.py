#!/usr/bin/env python3
"""Checks a finished video before anyone sees it. Exit code 0 = clean, 2 = do not publish.

Usage: python3 scripts/check.py out/video.mp4

1. Broken frames: a single frame that differs from both neighbours while the neighbours match
   (headless Chrome sometimes draws one bad frame).
2. Frozen picture longer than 1.5 s (reads as a stuck video).
3. Black frames longer than 0.3 s.
4. Loudness: must be -16..-12 LUFS (target -14). A quiet upload cannot be fixed after publishing.
"""
import json, re, subprocess, sys

def run(args):
    return subprocess.run(args, capture_output=True, text=True)

def fps_of(path):
    out = run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=avg_frame_rate", "-of", "json", path]).stdout
    num, den = json.loads(out)["streams"][0]["avg_frame_rate"].split("/")
    return float(num) / float(den or 1)

def broken_frames(path, fps):
    try:
        import numpy as np
    except ImportError:
        sys.exit("check.py needs numpy for the frame check: python3 -m pip install numpy (or run it with a Python that has numpy)")
    W, H = 192, 108
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={W}:{H},format=gray", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
    fr = []
    while True:
        b = p.stdout.read(W * H)
        if len(b) < W * H:
            break
        fr.append(np.frombuffer(b, np.uint8).astype(np.int16))
    d = lambda a, b: float(np.abs(fr[a] - fr[b]).mean())
    bad = []
    for i in range(1, len(fr) - 1):
        a, b, c = d(i - 1, i), d(i, i + 1), d(i - 1, i + 1)
        if a > 6 and b > 6 and c < a * 0.35 and c < b * 0.35:
            bad.append(f"frame {i} ({i / fps:.2f} s)")
    return bad, len(fr)

def detect(path, filt, key):
    err = run(["ffmpeg", "-hide_banner", "-i", path, "-vf", filt, "-an", "-f", "null", "-"]).stderr
    return re.findall(key, err)

def loudness(path):
    err = run(["ffmpeg", "-hide_banner", "-i", path, "-af", "loudnorm=print_format=summary", "-vn", "-f", "null", "-"]).stderr
    m = re.search(r"Input Integrated:\s+(-?[\d.]+|-inf)", err)
    t = re.search(r"Input True Peak:\s+(-?[\d.]+|-inf|\+inf)", err)
    if not m:
        return None, None
    return (float(m.group(1)) if m.group(1) != "-inf" else -99.0), (t.group(1) if t else "?")

def main():
    path = sys.argv[1]
    fps = fps_of(path)
    problems = []
    bad, n = broken_frames(path, fps)
    problems += [f"BROKEN {b}" for b in bad]
    # A freeze that runs to the last frame has a start but no duration line, so pair them by hand.
    err = run(["ffmpeg", "-hide_banner", "-i", path, "-vf", "freezedetect=n=0.001:d=1.5", "-an", "-f", "null", "-"]).stderr
    starts = [float(x) for x in re.findall(r"freeze_start: ([\d.]+)", err)]
    durs = [float(x) for x in re.findall(r"freeze_duration: ([\d.]+)", err)]
    for i, start in enumerate(starts):
        problems.append(f"FROZEN {durs[i]:.2f} s from {start:.2f} s" if i < len(durs) else f"FROZEN from {start:.2f} s to the end")
    for start, end in detect(path, "blackdetect=d=0.3:pix_th=0.05", r"black_start:([\d.]+) black_end:([\d.]+)"):
        problems.append(f"BLACK {start}-{end} s")
    lufs, tp = loudness(path)
    if lufs is None:
        problems.append("AUDIO missing or unmeasurable")
    elif not -16 <= lufs <= -12:
        problems.append(f"AUDIO {lufs:.1f} LUFS (target -14, allowed -16..-12)")
    print(f"{n} frames @ {fps:.2f} fps, audio {lufs if lufs is not None else '-'} LUFS, peak {tp} dBTP")
    for p in problems:
        print(p)
    print("CLEAN" if not problems else f"{len(problems)} PROBLEM(S): fix and render again")
    sys.exit(0 if not problems else 2)

if __name__ == "__main__":
    main()
