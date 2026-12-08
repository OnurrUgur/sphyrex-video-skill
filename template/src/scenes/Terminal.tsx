import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { TerminalScene } from "../plan";
import { COLORS, EASE, MONO } from "../theme";
import { useLayout } from "../layout";


const lineColor = (kind: string | undefined, accent: string) =>
  kind === "cmd" ? COLORS.text : kind === "ok" ? COLORS.greenBright : kind === "err" ? COLORS.red : kind === "dim" ? "#6E6A63" : COLORS.textDim;

/**
 * The window starts slightly tilted in 3D and settles flat, then lines type in at their own seconds.
 * The newest lines stay visible: older ones scroll up like a real terminal.
 */
export const Terminal: React.FC<{ scene: TerminalScene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { u, content, width, height, vertical } = useLayout();
  const t = frame / fps;
  const settle = interpolate(t, [0, 0.8], [0, 1], { extrapolateRight: "clamp", easing: EASE.out });
  const speed = scene.typeSpeed ?? 45;
  const fontSize = (vertical ? 30 : 26) * u;
  const lineH = fontSize * 1.45;
  const pad = 28 * u;
  const headH = 56 * u;
  const boxW = width - content.left - content.right;
  // Long commands wrap instead of being cut off; the window is only as tall as the session needs.
  const perRow = Math.max(10, Math.floor((boxW - 2 * pad) / (fontSize * 0.6)));
  const rowsOf = (l: { text: string; kind?: string }) => Math.max(1, Math.ceil((l.text.length + (l.kind === "cmd" ? 2 : 0)) / perRow));
  const maxH = vertical ? height * 0.42 : content.height;
  const needed = headH + 2 * pad + scene.lines.reduce((a, l) => a + rowsOf(l), 0) * lineH;
  const boxH = Math.min(maxH, Math.max(needed, headH + 2 * pad + 4 * lineH));
  // 9:16: the window sits in the lower middle, under the headline and above the captions.
  const boxTop = vertical ? height - 430 * u - boxH : content.top + (content.height - boxH) / 2;
  const budget = Math.floor((boxH - headH - 2 * pad) / lineH);
  const shown = scene.lines.filter((l) => t >= l.at);
  const visible: typeof shown = [];
  let used = 0;
  for (let i = shown.length - 1; i >= 0; i--) {
    used += rowsOf(shown[i]);
    if (used > budget) break;
    visible.unshift(shown[i]);
  }
  const cursorOn = Math.floor(t * 2) % 2 === 0;
  return (
    <AbsoluteFill style={{ perspective: 1600 * u }}>
      {scene.label ? (
        <div style={{ position: "absolute", top: boxTop - 44 * u, left: content.left, color: COLORS.textDim, fontSize: 22 * u, fontFamily: MONO, fontWeight: 700, letterSpacing: "0.06em" }}>
          {scene.label}
        </div>
      ) : null}
      <div
        style={{
          position: "absolute",
          top: boxTop,
          left: content.left,
          width: boxW,
          height: boxH,
          borderRadius: 20 * u,
          background: COLORS.card,
          border: `${1.5 * u}px solid ${COLORS.line}`,
          boxShadow: `0 ${30 * u}px ${80 * u}px rgba(0,0,0,0.7)`,
          overflow: "hidden",
          transform: `rotateX(${(1 - settle) * 10}deg) rotateY(${(1 - settle) * -6}deg) scale(${0.92 + 0.08 * settle})`,
          opacity: Math.min(1, settle * 2),
        }}
      >
        <div style={{ height: headH, display: "flex", alignItems: "center", gap: 12 * u, padding: `0 ${24 * u}px`, background: "rgba(26, 26, 30, 0.9)", borderBottom: `${1 * u}px solid ${COLORS.line}` }}>
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
            <div key={c} style={{ width: 20 * u, height: 20 * u, borderRadius: 99, background: c }} />
          ))}
          <div style={{ marginLeft: 16 * u, color: COLORS.textDim, fontFamily: MONO, fontSize: 20 * u }}>{scene.title ?? "terminal"}</div>
        </div>
        <div style={{ padding: `${pad}px`, fontFamily: MONO, fontSize, lineHeight: `${lineH}px` }}>
          {visible.map((l, i) => {
            const isCmd = l.kind === "cmd";
            const chars = isCmd ? Math.floor((t - l.at) * speed) : l.text.length;
            const text = l.text.slice(0, Math.max(0, chars));
            const typing = isCmd && chars < l.text.length;
            const last = i === visible.length - 1;
            return (
              <div key={i} style={{ color: lineColor(l.kind, accent), whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {isCmd ? <span style={{ color: COLORS.yellow }}>$ </span> : null}
                {text}
                {(typing || (last && isCmd)) && cursorOn ? <span style={{ background: COLORS.text }}>&nbsp;</span> : null}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
