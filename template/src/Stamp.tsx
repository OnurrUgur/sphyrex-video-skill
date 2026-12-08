import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Stamp as S } from "./plan";
import { COLORS, EASE, FONT, MONO } from "./theme";
import { useLayout } from "./layout";

/** A worn rubber stamp on a cream paper slip. It drops in big and lands with a small overshoot. */
export const Stamp: React.FC<{ stamp: S }> = ({ stamp }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { u, width, height } = useLayout();
  const t = frame / fps;
  if (t < stamp.at) return null;
  const p = interpolate(t, [stamp.at, stamp.at + 0.32], [0, 1], { extrapolateRight: "clamp", easing: EASE.pop });
  const ink = stamp.tone === "green" ? COLORS.green : stamp.tone === "red" ? COLORS.red : "#B8860B";
  return (
    <div
      style={{
        position: "absolute",
        left: width * (stamp.x ?? 0.55),
        top: height * (stamp.y ?? 0.6),
        transform: `translate(-50%, -50%) rotate(-5deg) scale(${1.6 - 0.6 * p})`,
        opacity: Math.min(1, p * 1.6),
        background: COLORS.paper,
        padding: `${12 * u}px ${16 * u}px`,
        borderRadius: 6 * u,
        boxShadow: `0 ${14 * u}px ${34 * u}px rgba(0,0,0,0.6)`,
      }}
    >
      <div style={{ border: `${4 * u}px solid ${ink}`, borderRadius: 6 * u, padding: `${8 * u}px ${18 * u}px`, color: ink }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 44 * u, letterSpacing: "0.06em", lineHeight: 1.05, whiteSpace: "nowrap" }}>{stamp.text}</div>
        {stamp.sub ? <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 21 * u, marginTop: 4 * u, opacity: 0.85, whiteSpace: "nowrap" }}>{stamp.sub}</div> : null}
      </div>
    </div>
  );
};
