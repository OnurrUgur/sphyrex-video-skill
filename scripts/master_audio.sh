#!/usr/bin/env bash
# Voice (+ optional music) -> one mastered track at -14 LUFS, true peak -1.5 dBTP.
#  1. Long pauses (>0.45 s) are cut down to 0.25 s, so the talk never drags.
#  2. Music, if given, ducks under the voice (sidechain) and sits ~18 dB lower.
#  3. Two-pass loudnorm to -14 LUFS (YouTube, Instagram and TikTok all normalise around there).
# Usage: scripts/master_audio.sh <voice> <out.m4a> [music]
# Run this BEFORE transcribe.sh: cutting pauses changes the timing.
set -euo pipefail
VOICE="$1"; OUT="$2"; MUSIC="${3:-}"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
ffmpeg -v error -y -i "$VOICE" -af "silenceremove=stop_periods=-1:stop_duration=0.45:stop_threshold=-40dB:stop_silence=0.25" -ar 48000 -ac 2 "$TMP/voice.wav"
if [ -n "$MUSIC" ]; then
  ffmpeg -v error -y -i "$TMP/voice.wav" -stream_loop -1 -i "$MUSIC" -filter_complex \
    "[1:a]volume=-18dB,aformat=channel_layouts=stereo[m];[0:a]asplit[v][sc];[m][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[d];[v][d]amix=inputs=2:duration=first:normalize=0" \
    -ar 48000 "$TMP/mix.wav"
else
  cp "$TMP/voice.wav" "$TMP/mix.wav"
fi
M=$(ffmpeg -hide_banner -i "$TMP/mix.wav" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
get() { echo "$M" | python3 -c "import json,sys; print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i "$TMP/mix.wav" -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true" -ar 48000 -c:a aac -b:a 192k "$OUT"
echo "mastered -> $OUT"
