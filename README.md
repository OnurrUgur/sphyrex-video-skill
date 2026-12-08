# Sphyrex Video Skill

[Türkçe](README.tr.md)

Turn your own voice recording into a finished Shorts/Reels (9:16) or YouTube (16:9) video, with Claude Code
writing the scenes. This is the pipeline behind the [Sphyrex](https://www.youtube.com/@sphyrex) channel,
cut down to the parts anyone can run.

![demo](assets/demo-preview.gif)

**The video is one JSON file.** Claude listens to your voice (as word timestamps), writes `plan.json`,
and the Remotion template draws it. Then a checker looks at every frame and the loudness before anything is called done.

## What it does

1. **Masters your voice:** failed takes cut out, long pauses cut to 0.25 s, -14 LUFS.
2. **Transcribes locally**, word by word, with whisper.cpp. Your audio never leaves your machine.
3. **Writes the scenes** in sync with the words: a serif headline with a marker box on the key phrase, a
   terminal typing real commands, screen recording with zoom, numbered steps, a counting number, image grids,
   rubber stamps (`TUTTU` / `PATLADI`), a green/red verdict, word-by-word captions. Every scene sits on a
   full-frame AI image or clip (your own, made without text) that slowly moves.
4. **Sound design:** a music bed that ducks under your voice and small effects on transitions, stamps and typing,
   all synthesised in code. Then renders with Remotion.
5. **Checks** for broken, frozen (>1.5 s) and black frames, and for loudness outside -16..-12 LUFS. Exit code 2 = do not publish.

## Requirements

Node 20+, ffmpeg, Python 3 with numpy, [whisper.cpp](https://github.com/ggml-org/whisper.cpp) (`whisper-cli`) and a model
such as `ggml-large-v3-turbo.bin`.

## Install

```bash
git clone https://github.com/OnurrUgur/sphyrex-video-skill ~/.claude/skills/sphyrex-video-skill
```

(Codex CLI: `~/.codex/skills/`, Antigravity: `~/.agents/skills/`.)

Then tell Claude: *"Make a Short from voice.wav"*.

## Try the bundled demo

```bash
cd ~/.claude/skills/sphyrex-video-skill/template
npm install && npm run render
python3 ../scripts/check.py out/video.mp4
```

The demo voice is macOS text-to-speech, only so the example runs without a recording. The skill is meant for your own voice.

## Layout

```
SKILL.md            instructions and rules for the agent
template/           Remotion project: plan.json + words.json -> video
scripts/            cut_audio.py, master_audio.sh, transcribe.sh, words.py, sound.py, validate_plan.py, check.py, contact_sheet.sh
references/         plan.json schema, how to write the opening lines
tests/              python3 -m unittest discover -s tests -v
```

## Licence

MIT for this repository. [Remotion](https://www.remotion.dev/license) is free for individuals and companies of up to
three people; larger companies need a Remotion licence. The Sora and Fraunces fonts are under the SIL Open Font License.
The example backdrops in `template/public/media/bg/` were made by Sphyrex with Google Flow for the demo; use your own for your videos.
