import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { GalleryScene } from "../plan";
import { COLORS, EASE, FONT, SERIF } from "../theme";
import { useLayout } from "../layout";

/** Images land one by one into a grid; a counter under them counts each landing. */
export const Gallery: React.FC<{ scene: GalleryScene; accent: string; durationInFrames: number }> = ({ scene, accent, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { u, content, width, vertical } = useLayout();
  const t = frame / fps;
  const n = scene.srcs.length;
  const counterH = scene.counter ? 140 * u : 0;
  const gap = 12 * u;
  const boxW = width - content.left - content.right;
  const ar = scene.aspect ?? 16 / 9;
  // Start from the default column count and add columns until the grid (and counter) fits the content area.
  let cols = scene.columns ?? (vertical ? 3 : 6);
  const fits = (c: number) => {
    const cw = (boxW - gap * (c - 1)) / c;
    const r = Math.ceil(n / c);
    return r * (cw / ar) + (r - 1) * gap + counterH <= content.height;
  };
  if (!scene.columns) while (cols < n && !fits(cols)) cols++;
  const every = scene.every ?? ((durationInFrames / fps) * 0.7) / Math.max(1, n);
  const cellW = (boxW - gap * (cols - 1)) / cols;
  const cellH = cellW / ar;
  const rows = Math.ceil(n / cols);
  const gridH = rows * cellH + (rows - 1) * gap;
  const top = content.top + Math.max(0, (content.height - gridH - counterH) / 2);
  const landed = Math.min(n, Math.max(0, Math.floor(t / every) + 1));
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      {scene.srcs.map((src, i) => {
        const p = interpolate(t, [i * every, i * every + 0.35], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE.pop });
        const r = Math.floor(i / cols);
        const c = i % cols;
        return (
          <div
            key={src}
            style={{
              position: "absolute",
              left: content.left + c * (cellW + gap),
              top: top + r * (cellH + gap),
              width: cellW,
              height: cellH,
              borderRadius: 10 * u,
              overflow: "hidden",
              opacity: p,
              transform: `scale(${0.6 + 0.4 * p})`,
              border: `${2 * u}px solid ${COLORS.line}`,
              boxShadow: `0 ${10 * u}px ${24 * u}px rgba(0,0,0,0.6)`,
            }}
          >
            <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        );
      })}
      {scene.counter ? (
        <div style={{ position: "absolute", left: content.left, top: top + gridH + 30 * u, fontFamily: SERIF, color: COLORS.text, fontSize: 104 * u, fontWeight: 800, fontVariantNumeric: "tabular-nums", textShadow: "0 8px 32px rgba(0,0,0,0.85)" }}>
          <span style={{ color: accent }}>{landed}</span> {scene.counter}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
