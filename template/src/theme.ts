import { Easing } from "remotion";

/**
 * Sphyrex look: deep charcoal, warm ivory text, one mustard accent, red only for "failed",
 * patina green only for "worked". No neon, no glossy gradients.
 */
export const COLORS = {
  bg: "#121215",
  card: "rgba(17, 17, 22, 0.86)",
  line: "rgba(243, 239, 230, 0.16)",
  text: "#F3EFE6",
  textDim: "#ABA59A",
  paper: "#EFEAE0",
  ink: "#1A191D",
  yellow: "#EBBA2C",
  red: "#D94336",
  redBright: "#F87171",
  green: "#2F8F6B",
  greenBright: "#34D399",
};

export const FONT = "Sora, Helvetica, Arial, sans-serif";
export const SERIF = "Fraunces, Georgia, 'Times New Roman', serif";
export const MONO = "Menlo, 'SF Mono', Consolas, monospace";

export const EASE = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  pop: Easing.bezier(0.34, 1.56, 0.64, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
};

export const toneColor = (t?: "green" | "red" | "neutral") =>
  t === "green" ? COLORS.greenBright : t === "red" ? COLORS.redBright : COLORS.text;
