import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { VerdictScene } from "../plan";
import { COLORS, EASE, FONT } from "../theme";
import { Rise } from "../motion";
import { useLayout } from "../layout";

/** Two "eyes" light up: green = it held, red = it broke, split = one of each. */
export const Verdict: React.FC<{ scene: VerdictScene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { u, content } = useLayout();
  const p = interpolate(frame / fps, [0.2, 0.7], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE.pop });
  const left = scene.tone === "red" ? COLORS.red : COLORS.green;
  const right = scene.tone === "green" ? COLORS.green : COLORS.red;
  const eye = (c: string) => (
    <div
      style={{
        width: 150 * u,
        height: 150 * u,
        borderRadius: 999,
        background: c,
        transform: `scale(${0.4 + 0.6 * p})`,
        opacity: p,
        boxShadow: `0 0 ${90 * u * p}px ${c}`,
      }}
    />
  );
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <div
        style={{
          position: "absolute",
          top: content.top,
          left: content.left,
          right: content.right,
          height: content.height,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 50 * u,
          textAlign: "center",
        }}
      >
        <div style={{ display: "flex", gap: 90 * u }}>
          {eye(left)}
          {eye(right)}
        </div>
        <Rise at={0.7}>
          <div style={{ color: COLORS.text, fontSize: 78 * u, fontWeight: 700, lineHeight: 1.1 }}>{scene.title}</div>
        </Rise>
        {scene.reason ? (
          <Rise at={1.0}>
            <div style={{ color: COLORS.textDim, fontSize: 40 * u, fontWeight: 500, lineHeight: 1.25 }}>{scene.reason}</div>
          </Rise>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
