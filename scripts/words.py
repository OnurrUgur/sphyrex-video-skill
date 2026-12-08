#!/usr/bin/env python3
"""whisper.cpp JSON (-oj -ml 1 -sow) -> [{"w": word, "s": start_sec, "e": end_sec}, ...]

Usage: python3 scripts/words.py whisper.json template/words.json [--fix fixes.json]

Whisper writes brand names by ear ("cloud" for "Claude"). Put corrections in a JSON map
({"cloud": "Claude"}) and pass it with --fix; matching ignores case and keeps punctuation.
"""
import json, re, sys

def load_words(path):
    data = json.load(open(path, encoding="utf-8"))
    words = []
    for seg in data.get("transcription", []):
        text = seg.get("text", "")
        s = seg["offsets"]["from"] / 1000
        e = seg["offsets"]["to"] / 1000
        if not text.strip() or re.fullmatch(r"\s*\[.*\]\s*", text):
            continue
        if words and not text.startswith(" "):  # a word whisper split in two
            words[-1]["w"] += text.strip()
            words[-1]["e"] = e
        else:
            words.append({"w": text.strip(), "s": round(s, 3), "e": round(e, 3)})
    return words

def apply_fixes(words, fixes):
    low = {k.lower(): v for k, v in fixes.items()}
    for w in words:
        m = re.match(r"^(\W*)(.*?)(\W*)$", w["w"])
        core = m.group(2)
        if core.lower() in low:
            w["w"] = m.group(1) + low[core.lower()] + m.group(3)
    return words

def main():
    args = sys.argv[1:]
    fixes = {}
    if "--fix" in args:
        i = args.index("--fix")
        fixes = json.load(open(args[i + 1], encoding="utf-8"))
        del args[i : i + 2]
    src, out = args
    words = apply_fixes(load_words(src), fixes)
    json.dump(words, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(words)} words, {words[-1]['e'] if words else 0:.2f} s -> {out}")

if __name__ == "__main__":
    main()
