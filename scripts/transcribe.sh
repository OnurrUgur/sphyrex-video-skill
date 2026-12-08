#!/usr/bin/env bash
# Voice -> word timestamps (template/words.json) with local whisper.cpp. Nothing leaves the machine.
# Usage: scripts/transcribe.sh <voice-audio> <whisper-model.bin> [language=tr] [out=template/words.json]
# Brand names whisper mishears go in template/fixes.json, e.g. {"cloud": "Claude"}.
set -euo pipefail
IN="$1"; MODEL="$2"; LANG_CODE="${3:-tr}"; OUT="${4:-template/words.json}"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
ffmpeg -v error -y -i "$IN" -ar 16000 -ac 1 "$TMP/voice.wav"
whisper-cli -m "$MODEL" -f "$TMP/voice.wav" -l "$LANG_CODE" -oj -ml 1 -sow -of "$TMP/whisper" >/dev/null 2>&1
FIX="$(dirname "$OUT")/fixes.json"
if [ -f "$FIX" ]; then python3 "$(dirname "$0")/words.py" "$TMP/whisper.json" "$OUT" --fix "$FIX"; else python3 "$(dirname "$0")/words.py" "$TMP/whisper.json" "$OUT"; fi
