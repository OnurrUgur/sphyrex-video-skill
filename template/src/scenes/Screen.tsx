import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ScreenScene } from "../plan";
import { COLORS, EASE, FONT, MONO } from "../theme";
import { useLayout } from "../layout";

/**
 * The recording sits in a window card. When `focus` is set, the camera zooms onto that box and
 * the rest of the frame dims, so the viewer looks exactly where the voice points.
 */
export const Screen: React.FC<{ scene: ScreenScene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { u, content, width, height, vertical } = useLayout();
  const boxW = width - content.left - content.right;
  // The card takes the source's shape, so a 16:9 recording is not shrunk into a tall empty box.
  const boxH = Math.min(vertical ? height * 0.42 : content.height, boxW / (scene.aspect ?? 16 / 9));
  // 9:16: the card sits in the lower middle, leaving the top for a headline and the bottom for captions.
  const boxTop = vertical ? height - 430 * u - boxH : content.top + (content.height - boxH) / 2;
  const f = scene.focus;
  const p = f
    ? interpolate(frame / fps, [f.at, f.at + 0.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE.inOut })
    : 0;
  const zoom = f ? 1 + p * (Math.max(1, Math.min(1 / f.w, 1 / f.h) * 0.9) - 1) : 1;
  const cx = f ? f.x + f.w / 2 : 0.5;
  const cy = f ? f.y + f.h / 2 : 0.5;
  // Move the focus centre to the card centre, but never past the media edge (no empty band shows).
  const clamp = (v: number, lim: number) => Math.max(-lim, Math.min(lim, v));
  const tx = clamp((0.5 - cx) * boxW * zoom, (boxW * (zoom - 1)) / 2);
  const ty = clamp((0.5 - cy) * boxH * zoom, (boxH * (zoom - 1)) / 2);
  const media =
    scene.kind === "video" ? (
      <OffthreadVideo
        src={staticFile(scene.src)}
        muted
        startFrom={Math.round((scene.startFrom ?? 0) * fps)}
        style={{ width: "100%", height: "100%", objectFit: "cover" }}
      />
    ) : (
      <Img src={staticFile(scene.src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    );
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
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
          borderRadius: 22 * u,
          overflow: "hidden",
          background: COLORS.card,
          boxShadow: `0 ${30 * u}px ${80 * u}px rgba(0,0,0,0.7)`,
          border: `${2 * u}px solid ${COLORS.line}`,
        }}
      >
        <AbsoluteFill style={{ transform: `translate(${tx}px, ${ty}px) scale(${zoom})` }}>{media}</AbsoluteFill>
        {f ? (
          <AbsoluteFill style={{ boxShadow: `inset 0 0 ${120 * u}px rgba(0,0,0,${0.55 * p})`, borderRadius: 22 * u, outline: `${3 * u}px solid ${accent}`, outlineOffset: -3 * u, opacity: p }} />
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
