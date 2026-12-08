---
name: sphyrex-video-skill
description: Turn your own voice recording into a finished 9:16 Shorts/Reels or 16:9 YouTube video with Remotion. Pauses are trimmed, the voice is transcribed locally word by word (whisper.cpp), Claude writes the scenes into one plan.json synced to those words (hook, screen recording with zoom, steps, counting number, still image, green/red verdict, word captions), renders, then checks every frame (broken, frozen, black) and loudness (-14 LUFS) before calling it done. Use when the user asks to make, edit or render a video, Short, Reel or YouTube video from a voice recording or script.
license: MIT
metadata:
  author: Sphyrex
  homepage: https://github.com/OnurrUgur/sphyrex-video-skill
  version: "0.1.0"
---

# Sphyrex Video Skill

This is the pipeline the Sphyrex channel uses for its videos, cut down to the parts anyone can run.
The idea: **the video is one JSON file**. You never animate by hand; you write `plan.json`, the template draws it.

## When this skill is used

The user has (or will record) their own voice and wants a video out of it. If they only have a script,
ask them to record it: this skill is built around a real voice. Do not generate a synthetic voice unless asked.

## Pipeline

Run from the skill folder (`SKILL_DIR`). Work in a copy of the template, never in the skill itself.

```bash
cp -R "$SKILL_DIR/template" ./my-video && cd my-video && npm install
```

0. **Cut failed takes.** People re-read a sentence when they stumble. Transcribe the raw recording once
   (`transcribe.sh`), find sentences said twice or markers like "olmadı", "pardon", "baştan alıyorum",
   keep the last attempt and remove the earlier one with the marker:
   ```bash
   python3 "$SKILL_DIR/scripts/cut_audio.py" voice-raw.wav voice.wav --remove 44.18-48.84
   ```
   Never cut a sentence the user said only once, even if it is not in the script: ask them instead.
1. **Master the voice first** (cuts pauses longer than 0.45 s down to 0.25 s, -14 LUFS):
   ```bash
   "$SKILL_DIR/scripts/master_audio.sh" voice.wav public/audio/voice.m4a
   ```
2. **Transcribe locally to word timestamps** (needs `whisper-cli` and a model, e.g. `ggml-large-v3-turbo.bin`):
   ```bash
   "$SKILL_DIR/scripts/transcribe.sh" public/audio/voice.m4a <model.bin> tr words.json
   ```
   To find a model, look for `ggml-*.bin` under `~/.cache/whisper-cpp/` or the whisper.cpp `models/` folder; if there is none, ask the user before downloading one (large-v3-turbo is about 1.6 GB).
   Read `words.json`. Fix brand names whisper heard wrong by adding them to `fixes.json` and running again.
3. **Make the pictures.** Every scene gets a full-frame backdrop (`bg`): one AI image per thought, plus 2-3 short
   AI clips for the opening and the strongest moments. Look in the user's own image library first. Ask the user how
   they make images (their image tool, account and pace rules); generate only with their go-ahead. Images and clips
   are 9:16 (or 16:9), dark, cinematic, **with no text, letters or logos inside**; the words come from the template.
   Put them in `public/media/bg/`.
4. **Write `plan.json`** (schema: `references/PLAN-SCHEMA.md`). Every scene boundary and every `at` comes from
   `words.json`: a list item appears when the voice says it, the number counts when the voice says the number,
   a highlight box or a stamp hits on the word it stands for.
5. **Sound design** (music bed that ducks under the voice + effects on transitions, stamps, highlights, typing;
   all synthesised, no samples), -14 LUFS. Run it after every plan edit, it reads the timings from plan.json:
   ```bash
   python3 "$SKILL_DIR/scripts/sound.py" . [--music your-track.mp3] [--no-bed]
   ```
6. **Validate, render, check:**
   ```bash
   python3 "$SKILL_DIR/scripts/validate_plan.py" .
   npm run render
   python3 "$SKILL_DIR/scripts/check.py" out/video.mp4
   "$SKILL_DIR/scripts/contact_sheet.sh" out/video.mp4 out/sheets
   ```
7. **Look at every contact sheet image yourself** before saying the video is ready. Check: text cut off,
   captions covering content, empty frames, a scene that says something the voice does not.

## Rules (each one comes from a real mistake)

1. **The first sentence is the viewer's pain, the second is the promise.** Not "today I'll show you X".
   See `references/HOOKS.md`. Frame 0 already shows words; something moves within 0.3 s.
2. **Never invent a number.** A `stat` scene only shows a number the user gave you or you verified, with its `source`.
3. **No frozen picture over 1.5 s.** Scenes drift slowly by default; `check.py` fails on longer freezes.
4. **Loudness -14 LUFS (-16..-12).** A quiet upload cannot be fixed after publishing. `check.py` fails otherwise.
5. **9:16 layout.** The headline sits at the top, a card (terminal, screen) in the lower middle, the caption strip
   under it; the platform's buttons cover the right edge and the bottom. Headline lines max 20 characters, list items max 28.
6. **Lists use one pattern** ("first…, second…, third…") and each item enters when it is spoken.
   A list stays on screen at least 2.5 s.
7. **AI images and clips never contain text.** Put words in the template, not in the generated image.
   If any AI video clip is used, render at its frame rate (usually 24 fps) or motion stutters.
8. **One look.** Dark charcoal, warm ivory text, serif headlines, one mustard accent box per line; red only for
   "failed", green only for "worked" (stamps: `PATLADI` / `TUTTU`). No neon, no glossy gradients, no empty dark
   scene without a backdrop.
9. **One render process at a time.** Two parallel Remotion renders fill 16 GB of memory and stall.
10. **"Done" means checked.** `check.py` prints CLEAN and the contact sheets were looked at.

## Scene types

| type | use it for |
|---|---|
| `hook` | the opening pain point, 2-3 big serif lines, one highlighted phrase |
| `screen` | a screen recording or screenshot, with a `focus` zoom box on what matters |
| `steps` | numbered "first / second / third" lists |
| `stat` | one verified number that counts up |
| `still` | an image with a slow camera move |
| `verdict` | the end: green = it worked, red = it failed, split = half |
| `terminal` | a terminal window typing the real commands of a session and their real output |
| `gallery` | many images landing one by one (thumbnails, screenshots), with a counter |

Every scene also takes `bg` (backdrop image/clip), `head` (a serif headline on top of a terminal, screen or number)
and `stamp` (a rubber stamp that hits on a word). Add new scene types in `template/src/scenes/` and register them in `src/Video.tsx` and `src/plan.ts`.

## Remotion licence

Remotion is free for individuals and companies of up to three people; larger companies need a licence
from remotion.dev. Tell the user if their situation is unclear.
