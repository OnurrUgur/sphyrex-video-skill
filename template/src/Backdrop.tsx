import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Backdrop as B } from "./plan";
import { COLORS } from "./theme";

const SCRIM = {
  "top-bottom":
    "linear-gradient(180deg, rgba(10,10,13,0.74) 0%, rgba(10,10,13,0.18) 38%, rgba(10,10,13,0.22) 62%, rgba(10,10,13,0.86) 100%)",
  heavy: "linear-gradient(180deg, rgba(10,10,13,0.80) 0%, rgba(10,10,13,0.55) 48%, rgba(10,10,13,0.88) 100%)",
  light: "linear-gradient(180deg, rgba(10,10,13,0.60) 0%, rgba(10,10,13,0.10) 42%, rgba(10,10,13,0.72) 100%)",
};

/** Full-frame image or clip with a slow camera move, under every other layer of the scene. */
export const Backdrop: React.FC<{ bg: B; durationInFrames: number }> = ({ bg, durationInFrames }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 1], { extrapolateRight: "clamp" });
  const move = bg.move ?? "in";
  const scale = move === "out" ? 1.1 - 0.07 * p : 1.02 + 0.07 * p;
  const y = move === "up" ? -14 * p : move === "down" ? 14 * p : -8 * p;
  const style: React.CSSProperties = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    transform: `scale(${move === "up" || move === "down" ? 1.08 : scale}) translateY(${y}px)`,
  };
  const isVideo = /\.(mp4|mov|webm)$/i.test(bg.src);
  return (
    <AbsoluteFill style={{ background: COLORS.bg, overflow: "hidden" }}>
      {isVideo ? (
        <OffthreadVideo src={staticFile(bg.src)} playbackRate={bg.rate ?? 1} muted style={style} />
      ) : (
        <Img src={staticFile(bg.src)} style={style} />
      )}
      <AbsoluteFill style={{ background: SCRIM[bg.scrim ?? "top-bottom"] }} />
    </AbsoluteFill>
  );
};
