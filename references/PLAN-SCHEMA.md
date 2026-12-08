# plan.json

```jsonc
{
  "fps": 24,                 // 24 when AI video clips are used (they are 24 fps); 30 for pure code
  "width": 1080, "height": 1920,   // 1920x1080 for YouTube
  "durationSec": 30.4,       // = last scene's "to"; at least the end of the voice
  "audio": "audio/voice.m4a",      // inside public/; sound.py points it at audio/mix.m4a and keeps the voice in "voice"
  "captions": true,          // word captions from words.json
  "accent": "#EBBA2C",       // mustard: highlight boxes, active caption word, counters
  "scenes": [ ... ]          // back to back: each "from" = previous "to", first "from" = 0
}
```

All times are seconds. `from`/`to` are absolute; `at` values are **relative to the scene start**.
Every scene can take:
- `"transition": "cut" | "fade" | "zoom" | "slide"` (how it enters, default cut)
- `"bg": {src, move?: "in"|"out"|"up"|"down", scrim?: "top-bottom"|"heavy"|"light", rate?}`: full-frame AI image or
  clip (`.jpg/.png/.mp4`) behind the scene, slowly moving, darkened where the text sits. Use one on every scene.
- `"head": {lines, at?, highlight?, highlightAt?, kicker?, kickerTone?}`: the serif headline of a hook, on top of
  a `terminal`, `screen` or `stat`. Kicker = small uppercase label in a pill (write it in capitals yourself).
- `"stamp": {text, sub?, tone: "green"|"red"|"yellow", at, x?, y?}`: a rubber stamp on a paper slip that hits at
  `at` (x, y = 0..1 of the frame). `PATLADI` red / `TUTTU` green is the house verdict.

| type | fields |
|---|---|
| `hook` | `lines: string[]`, `at?: number[]`, `highlight?: string` (gets the accent box), `highlightAt?`, `kicker?`, `kickerTone?` |
| `screen` | `src`, `kind: "video" \| "image"`, `aspect?: number` (w/h, default 16/9), `label?`, `startFrom?`, `focus?: {x, y, w, h, at}` (0..1 of the media) |
| `steps` | `items: string[]`, `at?: number[]`, `title?` |
| `stat` | `value`, `label`, `prefix?`, `suffix?`, `decimals?`, `tone?: "green" \| "red" \| "neutral"`, `source?` |
| `still` | `src`, `move?: "in" \| "out" \| "left" \| "right"`, `caption?` |
| `verdict` | `tone: "green" \| "red" \| "split"`, `title`, `reason?` |
| `terminal` | `lines: [{text, kind?: "cmd" \| "out" \| "ok" \| "err" \| "dim", at}]`, `title?`, `label?`, `typeSpeed?` (chars/s, default 45). Use real commands and real output only. |
| `gallery` | `srcs: string[]`, `aspect?` (default 16/9), `columns?`, `counter?` (e.g. `"video"` → "22 video" counting up), `every?` (s between images) |

## Syncing to the voice

`words.json` is `[{"w": "Birincisi,", "s": 10.32, "e": 11.1}, ...]`.
A `steps` scene starting at 9.0 whose first item is spoken at 10.32 gets `"at": [1.32, ...]`.
Cut scenes on sentence ends (a word ending in `.`) so the picture changes with the thought.
