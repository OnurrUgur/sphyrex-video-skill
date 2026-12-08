import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { HookScene } from "../plan";
import { COLORS, EASE, MONO, SERIF } from "../theme";
import { Rise } from "../motion";
import { useLayout } from "../layout";

/** The highlighted phrase gets a solid accent box that wipes in from the left, like a marker. */
const Marked: React.FC<{ text: string; at: number; accent: string }> = ({ text, at, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = interpolate(frame / fps, [at, at + 0.3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE.out });
  return (
    <span style={{ position: "relative", display: "inline-block", padding: "0 0.12em" }}>
      <span
        style={{
          position: "absolute",
          left: 0,
          top: "0.08em",
          bottom: "0.02em",
          width: `${p * 100}%`,
          background: accent,
          borderRadius: "0.08em",
        }}
      />
      <span style={{ position: "relative", color: p > 0.5 ? COLORS.ink : COLORS.text }}>{text}</span>
    </span>
  );
};

const paint = (line: string, highlight: string | undefined, accent: string, at: number) => {
  if (!highlight || !line.includes(highlight)) return line;
  const [a, b] = line.split(highlight);
  return (
    <>
      {a}
      <Marked text={highlight} at={at} accent={accent} />
      {b}
    </>
  );
};

/** Pain point / question in a big serif headline at the top, with an optional small kicker pill above it. */
export const Hook: React.FC<{ scene: HookScene; accent: string }> = ({ scene, accent }) => {
  const { u, content, vertical, height } = useLayout();
  const size = (vertical ? 80 : 84) * u;
  const kickerColor = scene.kickerTone === "red" ? COLORS.redBright : scene.kickerTone === "green" ? COLORS.greenBright : COLORS.yellow;
  const lineAt = (i: number) => scene.at?.[i] ?? i * 0.5;
  const hiLine = scene.lines.findIndex((l) => scene.highlight && l.includes(scene.highlight));
  const hiAt = scene.highlightAt ?? (hiLine >= 0 ? lineAt(hiLine) + 0.35 : 0);
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: vertical ? height * 0.077 : content.top,
          left: vertical ? 68 * u : content.left,
          right: vertical ? 68 * u : content.right,
          display: "flex",
          flexDirection: "column",
          gap: 10 * u,
        }}
      >
        {scene.kicker ? (
          <Rise at={0} dist={16}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10 * u,
                padding: `${8 * u}px ${18 * u}px`,
                borderRadius: 999,
                background: "rgba(18, 18, 22, 0.84)",
                border: `${1.5 * u}px solid ${kickerColor}66`,
                marginBottom: 10 * u,
              }}
            >
              <div style={{ width: 10 * u, height: 10 * u, borderRadius: 99, background: kickerColor }} />
              <span style={{ fontFamily: MONO, fontSize: 22 * u, fontWeight: 700, letterSpacing: "0.08em", color: kickerColor }}>
                {scene.kicker}
              </span>
            </div>
          </Rise>
        ) : null}
        {scene.lines.map((line, i) => (
          <Rise key={i} at={lineAt(i)} dist={30}>
            <div
              style={{
                fontFamily: SERIF,
                color: COLORS.text,
                fontSize: size,
                fontWeight: 700,
                lineHeight: 1.08,
                textShadow: "0 8px 32px rgba(0,0,0,0.85)",
              }}
            >
              {paint(line, scene.highlight, accent, hiAt)}
            </div>
          </Rise>
        ))}
      </div>
    </AbsoluteFill>
  );
};
