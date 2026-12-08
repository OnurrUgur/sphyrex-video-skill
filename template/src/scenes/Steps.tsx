import React from "react";
import { AbsoluteFill } from "remotion";
import { StepsScene } from "../plan";
import { COLORS, FONT } from "../theme";
import { Rise } from "../motion";
import { useLayout } from "../layout";

export const Steps: React.FC<{ scene: StepsScene; accent: string }> = ({ scene, accent }) => {
  const { u, content, vertical } = useLayout();
  const n = scene.items.length;
  const size = (vertical ? (n > 3 ? 50 : 58) : 50) * u;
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
          justifyContent: "center",
          gap: 26 * u,
        }}
      >
        {scene.title ? (
          <Rise at={0}>
            <div style={{ color: COLORS.textDim, fontSize: 36 * u, fontWeight: 500, marginBottom: 10 * u }}>{scene.title}</div>
          </Rise>
        ) : null}
        {scene.items.map((item, i) => (
          <Rise key={i} at={scene.at?.[i] ?? 0.3 + i * 0.6}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 26 * u,
                background: COLORS.card,
                border: `${2 * u}px solid ${COLORS.line}`,
                borderRadius: 20 * u,
                padding: `${24 * u}px ${30 * u}px`,
              }}
            >
              <div
                style={{
                  flex: "0 0 auto",
                  width: 70 * u,
                  height: 70 * u,
                  borderRadius: 999,
                  background: accent,
                  color: COLORS.ink,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 38 * u,
                  fontWeight: 700,
                }}
              >
                {i + 1}
              </div>
              <div style={{ color: COLORS.text, fontSize: size, fontWeight: 700, lineHeight: 1.15, minWidth: 0, overflowWrap: "anywhere" }}>
                {item}
              </div>
            </div>
          </Rise>
        ))}
      </div>
    </AbsoluteFill>
  );
};
