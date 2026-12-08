#!/usr/bin/env python3
"""Checks template/plan.json before a render, so a 10-minute render does not fail at minute 9.

Usage: python3 scripts/validate_plan.py [template]

- scenes cover 0..durationSec with no gap and no overlap (a gap is a black hole in the video)
- every "at" lies inside its scene; steps/hook have one "at" per line
- media files exist in public/ (scene media, backdrops "bg")
- stamps and headlines ("head") land inside their scene; AI clips need fps 24
- 9:16 text fits: hook lines <= 20 characters, step items <= 28
- captions on -> words.json exists and ends before durationSec
"""
import json, os, sys

def main():
    root = sys.argv[1] if len(sys.argv) > 1 else "template"
    plan = json.load(open(os.path.join(root, "plan.json"), encoding="utf-8"))
    errs, warns = [], []
    vertical = plan["height"] > plan["width"]
    scenes = sorted(plan["scenes"], key=lambda s: s["from"])
    t = 0.0
    for i, s in enumerate(scenes, 1):
        name = f"scene {i} ({s['type']})"
        if abs(s["from"] - t) > 1e-6:
            errs.append(f"{name}: starts at {s['from']} but previous ends at {t} (gap or overlap)")
        if s["to"] <= s["from"]:
            errs.append(f"{name}: 'to' must be after 'from'")
        length = s["to"] - s["from"]
        for k in (("items",) if s["type"] == "terminal" else ("lines", "items")):
            if k in s and "at" in s and len(s["at"]) != len(s[k]):
                errs.append(f"{name}: {len(s[k])} {k} but {len(s['at'])} 'at' values")
        for a in s.get("at", []):
            if not 0 <= a < length:
                errs.append(f"{name}: at={a} is outside the scene (0..{length:.2f})")
        if "focus" in s and not 0 <= s["focus"]["at"] < length:
            errs.append(f"{name}: focus.at outside the scene")
        bg = s.get("bg")
        for src in ([s["src"]] if "src" in s else []) + s.get("srcs", []) + ([bg["src"]] if bg else []):
            if not os.path.exists(os.path.join(root, "public", src)):
                errs.append(f"{name}: missing file public/{src}")
        for ln in s.get("lines", []) if s["type"] == "terminal" else []:
            if not 0 <= ln["at"] < length:
                errs.append(f"{name}: terminal line at={ln['at']} is outside the scene (0..{length:.2f})")
        if s.get("stamp") and not 0 <= s["stamp"]["at"] < length:
            errs.append(f"{name}: stamp.at={s['stamp']['at']} is outside the scene (0..{length:.2f})")
        head = s.get("head")
        if head:
            if "at" in head and len(head["at"]) != len(head["lines"]):
                errs.append(f"{name}: head has {len(head['lines'])} lines but {len(head['at'])} 'at' values")
            for a in head.get("at", []) + ([head["highlightAt"]] if "highlightAt" in head else []):
                if not 0 <= a < length:
                    errs.append(f"{name}: head at={a} is outside the scene (0..{length:.2f})")
        if s["type"] == "hook" and "highlightAt" in s and not 0 <= s["highlightAt"] < length:
            errs.append(f"{name}: highlightAt outside the scene")
        if vertical:
            for line in (s.get("lines", []) if s["type"] == "hook" else []) + (head["lines"] if head else []):
                if len(line) > 20:
                    warns.append(f"{name}: hook line '{line}' is {len(line)} chars (max 20 on 9:16)")
            for item in s.get("items", []):
                if len(item) > 28:
                    warns.append(f"{name}: step '{item}' is {len(item)} chars (max 28 on 9:16)")
        if s["type"] == "steps" and length < 2.5:
            warns.append(f"{name}: a list needs at least 2.5 s on screen to be read")
        t = s["to"]
    if abs(t - plan["durationSec"]) > 1e-6:
        errs.append(f"scenes end at {t} but durationSec is {plan['durationSec']}")
    if plan.get("audio") and not os.path.exists(os.path.join(root, "public", plan["audio"])):
        errs.append(f"missing audio public/{plan['audio']}")
    if plan.get("captions"):
        wp = os.path.join(root, "words.json")
        if not os.path.exists(wp):
            errs.append("captions are on but words.json is missing (run scripts/transcribe.sh)")
        else:
            words = json.load(open(wp, encoding="utf-8"))
            if words and words[-1]["e"] > plan["durationSec"]:
                errs.append(f"voice runs to {words[-1]['e']} s, longer than durationSec {plan['durationSec']}")
    clips = [s["bg"]["src"] for s in scenes if s.get("bg") and s["bg"]["src"].lower().endswith((".mp4", ".mov", ".webm"))]
    if clips and plan["fps"] != 24:
        warns.append(f"AI video backdrops ({len(clips)}) are usually 24 fps; set fps 24 or they stutter")
    if any(s.get("type") == "screen" and s.get("kind") == "video" for s in scenes) and plan["fps"] not in (24, 25, 30, 60):
        warns.append("unusual fps; match the fps of your recordings or AI clips (24 for most AI video)")
    for w in warns:
        print("WARN", w)
    for e in errs:
        print("ERROR", e)
    print("PLAN OK" if not errs else f"{len(errs)} error(s)")
    sys.exit(1 if errs else 0)

if __name__ == "__main__":
    main()
