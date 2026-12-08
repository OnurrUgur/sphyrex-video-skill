#!/usr/bin/env python3
"""Sound design from plan.json: a soft music bed that ducks under the voice, plus small sound effects
on the moments the picture already marks (scene transitions, stamps, highlights, terminal commands,
images landing). Writes one track at -14 LUFS / -1.5 dBTP.

  python3 scripts/sound.py <project dir> [--music <file>] [--no-bed] [--out audio/mix.m4a]

Reads <project>/plan.json and the voice it names in "audio" (the mastered voice, see master_audio.sh),
writes <project>/public/<out> and points plan.json "audio" at it. The voice file is not changed, so you
can run this again after every plan edit. Every effect is synthesised here (no samples, no licences).
Needs numpy and ffmpeg.
"""
import json, math, os, subprocess, sys, tempfile, wave

try:
    import numpy as np
except ImportError:
    sys.exit("sound.py needs numpy: python3 -m pip install numpy (or run it with a Python that has numpy)")

SR = 48000
rng = np.random.default_rng(7)


def norm(s):
    return (s / (np.max(np.abs(s)) + 1e-6)).astype(np.float32)


def t_axis(d):
    return np.linspace(0.0, d, max(16, int(d * SR)), dtype=np.float32)


def whoosh(d=0.38):
    t = t_axis(d)
    lp = np.convolve(rng.normal(0, 1, len(t)), np.ones(45) / 45, mode="same")
    return norm(lp * np.maximum(0, np.sin(math.pi * t / d)) ** 1.6)


def thud():
    t = t_axis(0.12)
    s = 0.82 * np.sin(2 * math.pi * 108 * t * np.exp(-t * 18)) * np.exp(-t * 34) + 0.42 * rng.normal(0, 1, len(t)) * np.exp(-t * 78)
    return norm(s)


def slap():
    t = t_axis(0.065)
    ns = rng.normal(0, 1, len(t))
    s = 0.65 * np.diff(ns, prepend=0) * np.exp(-t * 68) + 0.55 * np.sin(2 * math.pi * 160 * t * np.exp(-t * 14)) * np.exp(-t * 55)
    return norm(s)


def tick():
    t = t_axis(0.028)
    ns = rng.normal(0, 1, len(t))
    return norm(0.7 * np.diff(ns, prepend=0) * np.exp(-t * 170) + 0.45 * np.sin(2 * math.pi * 1850 * t) * np.exp(-t * 140))


def bed(dur):
    """Dark, slow, low pad (D minor) that stays under the voice band, with a gentle pulse."""
    t = np.arange(int(dur * SR), dtype=np.float32) / SR
    chords = [(73.42, 110.0, 146.83), (58.27, 87.31, 116.54), (65.41, 98.0, 130.81), (55.0, 82.41, 110.0)]
    out = np.zeros_like(t)
    bar = 4.0
    for i, (a, b, c) in enumerate(chords * int(dur // (bar * len(chords)) + 1)):
        s0 = int(i * bar * SR)
        if s0 >= len(t):
            break
        seg = t[s0 : min(len(t), s0 + int((bar + 1.0) * SR))] - t[s0]
        env = np.minimum(1, seg / 0.9) * np.minimum(1, np.maximum(0, (bar + 1.0 - seg) / 1.0))
        v = 0.5 * np.sin(2 * math.pi * a * seg) + 0.3 * np.sin(2 * math.pi * b * seg) + 0.2 * np.sin(2 * math.pi * c * seg + 0.4 * np.sin(2 * math.pi * 0.2 * seg))
        out[s0 : s0 + len(seg)] += v * env
    pulse = 0.85 + 0.15 * np.sin(2 * math.pi * (100 / 60) * t) ** 8
    out = np.tanh(out * pulse * 1.4)
    f = int(0.8 * SR)
    out[:f] *= np.linspace(0, 1, f)
    out[-int(1.2 * SR):] *= np.linspace(1, 0, int(1.2 * SR))
    return norm(out)


def load(path, dur):
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, "a.wav")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-t", f"{dur:.3f}", "-ar", str(SR), "-ac", "1", w], check=True)
        with wave.open(w) as f:
            a = np.frombuffer(f.readframes(f.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    out = np.zeros(int(dur * SR), dtype=np.float32)
    out[: min(len(a), len(out))] = a[: len(out)]
    return out


def envelope(x, win=0.12):
    """Smoothed loudness of the voice, 0..1, used to duck the bed while someone speaks."""
    n = int(win * SR)
    e = np.sqrt(np.convolve(x * x, np.ones(n) / n, mode="same"))
    e = e / (np.max(e) + 1e-6)
    k = int(0.25 * SR)
    return np.clip(np.convolve(e, np.ones(k) / k, mode="same") * 4, 0, 1)


def events(plan):
    """(seconds, effect, gain) for every moment the plan already marks."""
    ev = []
    for sc in plan["scenes"]:
        f = sc["from"]
        if sc.get("transition") in ("slide", "zoom", "fade") and f > 0:
            ev.append((max(0, f - 0.12), "whoosh", 0.55))
        if sc.get("stamp"):
            ev.append((f + sc["stamp"]["at"], "thud", 1.0))
        head = sc if sc["type"] == "hook" else sc.get("head")
        if head and head.get("highlight"):
            lines = head["lines"]
            at = head.get("at") or [i * 0.5 for i in range(len(lines))]
            i = next((i for i, l in enumerate(lines) if head["highlight"] in l), None)
            if i is not None:
                ev.append((f + head.get("highlightAt", at[i] + 0.35), "slap", 0.7))
        if sc["type"] == "terminal":
            speed = sc.get("typeSpeed", 45)
            for l in sc["lines"]:
                if l.get("kind") == "cmd":
                    for j in range(0, min(len(l["text"]), 40), 3):
                        ev.append((f + l["at"] + j / speed, "tick", 0.25))
                elif l.get("kind") == "ok":
                    ev.append((f + l["at"], "slap", 0.5))
        if sc["type"] == "gallery":
            n = len(sc["srcs"])
            every = sc.get("every") or ((sc["to"] - f) * 0.7) / max(1, n)
            for i in range(0, n, 2):
                ev.append((f + i * every, "slap", 0.3))
        if sc["type"] == "stat":
            ev.append((f + 0.15, "whoosh", 0.4))
        if sc["type"] == "verdict":
            ev.append((f + 0.3, "thud", 1.0))
    return ev


def main():
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    root = args[0]
    music = args[args.index("--music") + 1] if "--music" in args else None
    out_rel = args[args.index("--out") + 1] if "--out" in args else "audio/mix.m4a"
    plan_path = os.path.join(root, "plan.json")
    plan = json.load(open(plan_path, encoding="utf-8"))
    voice_rel = plan.get("voice") or plan.get("audio")
    if not voice_rel:
        sys.exit('plan.json has no "audio" (the mastered voice)')
    dur = float(plan["durationSec"])
    voice = load(os.path.join(root, "public", voice_rel), dur)
    vpk = np.max(np.abs(voice)) or 0.5

    mix = voice.copy()
    if "--no-bed" not in args:
        b = load(music, dur) if music else bed(dur)
        duck = 1 - 0.75 * envelope(voice)  # bed is ~12 dB lower while the voice speaks
        mix += norm(b) * vpk * 0.16 * duck

    fx = {"whoosh": whoosh, "thud": thud, "slap": slap, "tick": tick}
    sfx = np.zeros_like(mix)
    for sec, kind, g in events(plan):
        s = fx[kind]()
        i = int(sec * SR)
        if 0 <= i < len(sfx):
            e = min(len(sfx), i + len(s))
            sfx[i:e] += s[: e - i] * g
    mix += sfx * vpk * 0.24

    pk = np.max(np.abs(mix)) or 1
    mix = (mix * (0.9 / pk) if pk > 0.9 else mix).astype(np.float32)
    out = os.path.join(root, "public", out_rel)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, "mix.wav")
        with wave.open(w, "wb") as f:
            f.setnchannels(2)  # measure loudness on the same stereo file that ships
            f.setsampwidth(2)
            f.setframerate(SR)
            pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
            f.writeframes(np.repeat(pcm, 2).tobytes())
        m = subprocess.run(["ffmpeg", "-hide_banner", "-i", w, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                           capture_output=True, text=True).stderr
        j = json.loads(m[m.rindex("{") : m.rindex("}") + 1])
        ln = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:"
              f"measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", w, "-af", ln, "-ar", str(SR), "-ac", "2", "-c:a", "aac", "-b:a", "192k", out], check=True)
    plan["voice"] = voice_rel
    plan["audio"] = out_rel
    json.dump(plan, open(plan_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(events(plan))} effects{'' if '--no-bed' in args else ' + music bed'} -> public/{out_rel}")


if __name__ == "__main__":
    main()
