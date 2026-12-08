import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Word } from "./plan";
import { COLORS, FONT } from "./theme";
import { useLayout } from "./layout";

/** Groups words into short single lines (a phone screen fits about 18 characters at this size). */
export const chunk = (words: Word[], maxChars: number, maxWords = 0): Word[][] => {
  const out: Word[][] = [];
  let cur: Word[] = [];
  for (const w of words) {
    const len = cur.map((x) => x.w).join(" ").length + (cur.length ? 1 : 0) + w.w.length;
    const full = maxWords > 0 && cur.length >= maxWords;
    const prev = cur[cur.length - 1];
    const pause = prev ? w.s - prev.e > 0.35 : false;
    const sentenceEnd = prev ? /[.!?…]$/.test(prev.w) : false; // a new sentence starts a new line
    if (cur.length && (len > maxChars || full || pause || sentenceEnd)) {
      out.push(cur);
      cur = [];
    }
    cur.push(w);
  }
  if (cur.length) out.push(cur);
  return out;
};

export const Captions: React.FC<{ words: Word[]; accent: string }> = ({ words, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { u, height, vertical, width } = useLayout();
  const lines = useMemo(() => chunk(words, vertical ? 17 : 36, vertical ? 3 : 0), [words, vertical]);
  const t = frame / fps;
  const idx = lines.findIndex((l, i) => {
    const next = lines[i + 1];
    const end = Math.min(l[l.length - 1].e + 0.4, next ? next[0].s : Infinity);
    return t >= l[0].s && t < end;
  });
  if (idx < 0) return null;
  const line = lines[idx];
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        width,
        top: vertical ? height - 330 * u : height * 0.84,
        display: "flex",
        justifyContent: "center",
        fontFamily: FONT,
      }}
    >
      <div
        style={{
          background: "rgba(14, 14, 18, 0.90)",
          border: `${1.5 * u}px solid rgba(243, 239, 230, 0.18)`,
          boxShadow: `0 ${14 * u}px ${36 * u}px rgba(0,0,0,0.72)`,
          borderRadius: 14 * u,
          padding: `${14 * u}px ${28 * u}px`,
          fontSize: (vertical ? 50 : 44) * u,
          fontWeight: 700,
          whiteSpace: "nowrap",
          color: COLORS.text,
        }}
      >
        {line.map((w, i) => (
          <span key={i} style={{ color: t >= w.s && t < (line[i + 1]?.s ?? w.e + 0.05) ? accent : COLORS.text }}>
            {(i ? " " : "") + w.w}
          </span>
        ))}
      </div>
    </div>
  );
};
