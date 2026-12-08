import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE } from "./theme";
import { Transition } from "./plan";

/** Rises and fades a child in at `at` seconds (relative to the scene). */
export const Rise: React.FC<{ at: number; children: React.ReactNode; dist?: number; style?: React.CSSProperties }> = ({
  at,
  children,
  dist = 40,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = interpolate(frame / fps, [at, at + 0.45], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE.out,
  });
  return <div style={{ ...style, opacity: p, transform: `translateY(${(1 - p) * dist}px)` }}>{children}</div>;
};

/**
 * Keeps every scene slowly moving. A frame that stays frozen for more than ~1.5 s reads as a broken video,
 * so even a text card drifts a little.
 */
export const Drift: React.FC<{ durationInFrames: number; children: React.ReactNode; amount?: number }> = ({
  durationInFrames,
  children,
  amount = 0.035,
}) => {
  const frame = useCurrentFrame();
  const s = interpolate(frame, [0, durationInFrames], [1, 1 + amount], { extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ transform: `scale(${s})` }}>{children}</AbsoluteFill>;
};

export const Enter: React.FC<{ kind?: Transition; children: React.ReactNode }> = ({ kind = "cut", children }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const dur = Math.round(0.35 * fps);
  if (kind === "cut" || frame >= dur) return <AbsoluteFill>{children}</AbsoluteFill>;
  const p = interpolate(frame, [0, dur], [0, 1], { extrapolateRight: "clamp", easing: EASE.out });
  const style: React.CSSProperties =
    kind === "fade"
      ? { opacity: p }
      : kind === "zoom"
        ? { opacity: Math.min(1, p * 2), transform: `scale(${0.94 + 0.06 * p})` }
        : { transform: `translateX(${(1 - p) * width * 0.25}px)`, opacity: Math.min(1, p * 2) };
  return <AbsoluteFill style={style}>{children}</AbsoluteFill>;
};

/** Counts from 0 to `to` over `dur` seconds starting at `at`. */
export const useCount = (to: number, at: number, dur = 0.9) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = interpolate(frame / fps, [at, at + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE.out,
  });
  return to * p;
};
