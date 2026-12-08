# AGENTS.md — sphyrex-video-skill

Works with Claude Code (`~/.claude/skills/`), OpenAI Codex CLI (`~/.codex/skills/`) and Google Antigravity (`~/.agents/skills/`).

1. Read `SKILL.md` first. Its rules are non-negotiable.
2. The video is `template/plan.json` (+ `words.json`). Change the plan, not the components, unless a new scene type is needed.
3. Never invent numbers; never ask an image or video model to draw text.
4. Before saying a render is done:
   ```bash
   python3 scripts/validate_plan.py <project>
   python3 scripts/check.py <project>/out/video.mp4
   scripts/contact_sheet.sh <project>/out/video.mp4 <project>/out/sheets
   python3 -m unittest discover -s tests -v
   ```
   and look at every contact sheet image.
