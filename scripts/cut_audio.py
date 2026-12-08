#!/usr/bin/env python3
"""Removes time ranges from a recording (failed takes, "let me start again", notes to the editor).

Usage: python3 scripts/cut_audio.py <in> <out.wav> --remove 44.18-48.84 [--remove 12.0-13.5 ...]

Word timestamps from whisper can be a few hundred ms off, so every cut edge is moved to the middle of
the nearest pause (within 0.8 s). Each cut also gets a 30 ms crossfade so there is no click. Use the RAW transcript to find the ranges:
a retake usually shows up as a sentence said twice, often with a marker between the two attempts
("olmadı", "pardon", "baştan alıyorum", "let me redo that"). Keep the LAST attempt, remove the earlier
one together with the marker. Cut before master_audio.sh, then transcribe the cleaned file again.
"""
import re, subprocess, sys

def pauses(src):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-af", "silencedetect=n=-38dB:d=0.1", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
    en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    return list(zip(st, en))

def snap(t, ps, limit=0.8):
    best = None
    for a, b in ps:
        mid = (a + b) / 2
        d = 0 if a <= t <= b else min(abs(t - a), abs(t - b))
        if d <= limit and (best is None or d < best[0]):
            best = (d, mid)
    return best[1] if best else t

def main():
    args = sys.argv[1:]
    src, out = args[0], args[1]
    ranges = []
    for i, a in enumerate(args):
        if a == "--remove":
            s, e = args[i + 1].split("-")
            ranges.append((float(s), float(e)))
    ps = pauses(src)
    ranges = sorted((snap(s, ps), snap(e, ps)) for s, e in ranges)
    for s, e in ranges:
        print(f"cut {s:.2f}-{e:.2f} s (snapped to pauses)")
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src],
                               capture_output=True, text=True, check=True).stdout)
    keep, t = [], 0.0
    for s, e in ranges:
        if s > t:
            keep.append((t, s))
        t = max(t, e)
    if t < dur:
        keep.append((t, dur))
    if not ranges:
        sys.exit("nothing to remove: pass --remove start-end")
    parts = [f"[0:a]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS[p{i}]" for i, (a, b) in enumerate(keep)]
    chain, last = [], "p0"
    for i in range(1, len(keep)):
        nxt = f"x{i}"
        chain.append(f"[{last}][p{i}]acrossfade=d=0.03:c1=tri:c2=tri[{nxt}]")
        last = nxt
    graph = ";".join(parts + chain)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-filter_complex", graph, "-map", f"[{last}]", out], check=True)
    removed = sum(e - s for s, e in ranges)
    print(f"removed {removed:.2f} s in {len(ranges)} cut(s) -> {out}")

if __name__ == "__main__":
    main()
