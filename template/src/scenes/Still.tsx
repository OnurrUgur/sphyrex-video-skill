import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { StillScene } from "../plan";
import { COLORS, FONT } from "../theme";
import { Rise } from "../motion";
import { useLayout } from "../layout";

export const Still: React.FC<{ scene: StillScene; durationInFrames: number }> = ({ scene, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { u, content, width } = useLayout();
  const t = interpolate(frame, [0, durationInFrames], [0, 1], { extrapolateRight: "clamp" });
  const move = scene.move ?? "in";
  const scale = move === "out" ? 1.12 - 0.1 * t : 1.02 + 0.1 * t;
  const x = move === "left" ? -t * width * 0.04 : move === "right" ? t * width * 0.04 : 0;
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <AbsoluteFill style={{ transform: `translateX(${x}px) scale(${scale})` }}>
        <Img src={staticFile(scene.src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </AbsoluteFill>
      {scene.caption ? (
        <div style={{ position: "absolute", top: content.top, left: content.left, right: content.right }}>
          <Rise at={0.3}>
            <span style={{ color: COLORS.text, fontSize: 46 * u, fontWeight: 700, padding: `${10 * u}px ${18 * u}px`, borderRadius: 12 * u }}>
              {scene.caption}
            </span>
          </Rise>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
