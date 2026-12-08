#!/usr/bin/env bash
# One frame every 2 seconds, 20 frames per sheet (4x5), so a whole video can be looked over at a glance.
# Usage: scripts/contact_sheet.sh out/video.mp4 out/sheets   -> out/sheets/sheet_01.jpg, sheet_02.jpg ...
set -euo pipefail
mkdir -p "$2"
ffmpeg -v error -y -i "$1" -vf "fps=1/2,scale=270:-1,tile=4x5:padding=6:color=0x0D0D0F" "$2/sheet_%02d.jpg"
ls "$2"/sheet_*.jpg
