import React from "react";
import { AbsoluteFill } from "remotion";
import { StatScene } from "../plan";
import { COLORS, FONT, SERIF, toneColor } from "../theme";
import { Rise, useCount } from "../motion";
import { useLayout } from "../layout";

export const Stat: React.FC<{ scene: StatScene; locale: string }> = ({ scene, locale }) => {
  const { u, content, vertical } = useLayout();
  const v = useCount(scene.value, 0.15);
  const d = scene.decimals ?? 0;
  const shown = v.toLocaleString(locale, { minimumFractionDigits: d, maximumFractionDigits: d });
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
          alignItems: vertical ? "flex-start" : "center",
          gap: 14 * u,
        }}
      >
        <div style={{ fontFamily: SERIF, color: toneColor(scene.tone), fontSize: (vertical ? 200 : 220) * u, fontWeight: 800, lineHeight: 1, fontVariantNumeric: "tabular-nums", textShadow: "0 10px 40px rgba(0,0,0,0.8)" }}>
          {scene.prefix ?? ""}
          {shown}
          {scene.suffix ?? ""}
        </div>
        <Rise at={0.5}>
          <div style={{ color: COLORS.text, fontSize: 52 * u, fontWeight: 700, lineHeight: 1.15, textShadow: "0 6px 24px rgba(0,0,0,0.85)", textAlign: vertical ? "left" : "center" }}>{scene.label}</div>
        </Rise>
        {scene.source ? (
          <Rise at={0.8}>
            <div style={{ color: COLORS.textDim, fontSize: 28 * u, fontWeight: 500, textShadow: "0 4px 16px rgba(0,0,0,0.85)" }}>{scene.source}</div>
          </Rise>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
