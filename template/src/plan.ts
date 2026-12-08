/** The whole video is described by plan.json. Claude edits that file; the code stays the same. */

export type Tone = "green" | "red" | "neutral";
export type Transition = "cut" | "fade" | "zoom" | "slide";

export interface Word {
  w: string; // the spoken word
  s: number; // start, seconds
  e: number; // end, seconds
}

/**
 * A full-frame picture or short clip behind the scene (AI-made, never with text inside).
 * It moves slowly (Ken Burns) and gets a dark scrim so the words on top stay readable.
 */
export interface Backdrop {
  src: string; // inside public/, e.g. "media/mic.jpg" or "media/mic.mp4"
  rate?: number; // clip playback speed (default 1); stretch a short clip with 0.8
  move?: "in" | "out" | "up" | "down"; // default "in"
  scrim?: "top-bottom" | "heavy" | "light"; // default "top-bottom": dark where the text sits
}

/** A rubber stamp that hits the scene at `at` seconds: "TEMİZ" in green, "PATLADI" in red. */
export interface Stamp {
  text: string;
  sub?: string;
  tone: "green" | "red" | "yellow";
  at: number; // seconds from scene start
  x?: number; // 0..1 of the width (default 0.55)
  y?: number; // 0..1 of the height (default 0.6)
}

interface Base {
  from: number; // seconds
  to: number; // seconds
  transition?: Transition; // how this scene enters (default "cut")
  bg?: Backdrop;
  stamp?: Stamp;
  head?: Head; // a headline at the top of any scene, e.g. above a terminal or a number
}

/** The same top headline a hook scene has, for use on top of other scenes. */
export interface Head {
  lines: string[];
  at?: number[];
  highlight?: string;
  highlightAt?: number;
  kicker?: string;
  kickerTone?: "red" | "yellow" | "green";
}

/** Opening: the pain point in big words. Lines appear one by one at the given seconds. */
export interface HookScene extends Base {
  type: "hook";
  lines: string[];
  at?: number[]; // seconds from scene start, one per line
  highlight?: string; // a phrase that gets the accent box
  highlightAt?: number; // seconds from scene start when the box appears (default: when its line appears)
  kicker?: string; // small label above the lines
  kickerTone?: "red" | "yellow" | "green";
}

/** A screen recording or screenshot, with an optional zoom box on the part that matters. */
export interface ScreenScene extends Base {
  type: "screen";
  src: string; // path inside public/, e.g. "media/terminal.mp4"
  kind: "video" | "image";
  label?: string;
  startFrom?: number; // seconds to skip in the source video
  aspect?: number; // width / height of the source (default 16/9)
  focus?: { x: number; y: number; w: number; h: number; at: number }; // 0..1 of the frame, at = seconds from scene start
}

/** "First..., second..." lists. Each item enters at its own second, like the voice says it. */
export interface StepsScene extends Base {
  type: "steps";
  title?: string;
  items: string[];
  at?: number[];
}

/** One number that counts up. Use only numbers you have verified. */
export interface StatScene extends Base {
  type: "stat";
  value: number;
  label: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  tone?: Tone;
  source?: string; // shown small under the number
}

/** A still image (your own or AI-made, never with text inside) with a slow camera move. */
export interface StillScene extends Base {
  type: "still";
  src: string;
  move?: "in" | "out" | "left" | "right";
  caption?: string;
}

/** The verdict: green = it worked, red = it failed, split = half and half. */
export interface VerdictScene extends Base {
  type: "verdict";
  tone: "green" | "red" | "split";
  title: string;
  reason?: string;
}

/**
 * A terminal window that types commands and prints their output, line by line.
 * Use the real commands and real output of the session you are showing; do not invent output.
 */
export interface TerminalScene extends Base {
  type: "terminal";
  title?: string; // window title, e.g. "~/my-video"
  label?: string; // small text above the window
  lines: Array<{ text: string; kind?: "cmd" | "out" | "ok" | "err" | "dim"; at: number }>; // at = seconds from scene start
  typeSpeed?: number; // characters per second for "cmd" lines (default 45)
}

/** Many images (thumbnails, screenshots) landing one after another, with an optional counter. */
export interface GalleryScene extends Base {
  type: "gallery";
  srcs: string[];
  aspect?: number; // width / height of each image (default 16/9)
  columns?: number; // default 3 on 9:16, 6 on 16:9
  counter?: string; // e.g. "video": shows "22 video" counting up as images land
  every?: number; // seconds between images (default fits all into the first 70% of the scene)
}

export type Scene = HookScene | ScreenScene | StepsScene | StatScene | StillScene | VerdictScene | TerminalScene | GalleryScene;

export interface Plan {
  fps: number; // 30 for pure code; 24 if any AI video clip is used
  width: number;
  height: number;
  durationSec: number;
  audio?: string; // the track that plays: mastered voice, or voice + music + effects from scripts/sound.py
  voice?: string; // set by sound.py: the mastered voice it mixed from
  captions?: boolean; // word captions from words.json
  accent?: string;
  scenes: Scene[];
}
