import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { Plan, Scene, Word } from "./plan";
import { COLORS } from "./theme";
import { Drift, Enter } from "./motion";
import { loadFonts } from "./fonts";
import { Captions } from "./Captions";
import { Hook } from "./scenes/Hook";
import { Screen } from "./scenes/Screen";
import { Steps } from "./scenes/Steps";
import { Stat } from "./scenes/Stat";
import { Still } from "./scenes/Still";
import { Verdict } from "./scenes/Verdict";
import { Terminal } from "./scenes/Terminal";
import { Gallery } from "./scenes/Gallery";
import { Backdrop } from "./Backdrop";
import { Stamp } from "./Stamp";

loadFonts();

const SceneView: React.FC<{ scene: Scene; accent: string; locale: string; frames: number }> = ({ scene, accent, locale, frames }) => {
  switch (scene.type) {
    case "hook":
      return <Hook scene={scene} accent={accent} />;
    case "screen":
      return <Screen scene={scene} accent={accent} />;
    case "steps":
      return <Steps scene={scene} accent={accent} />;
    case "stat":
      return <Stat scene={scene} locale={locale} />;
    case "still":
      return <Still scene={scene} durationInFrames={frames} />;
    case "verdict":
      return <Verdict scene={scene} />;
    case "terminal":
      return <Terminal scene={scene} accent={accent} />;
    case "gallery":
      return <Gallery scene={scene} accent={accent} durationInFrames={frames} />;
  }
};

export const Video: React.FC<{ plan: Plan; words: Word[]; locale: string }> = ({ plan, words, locale }) => {
  const { fps } = useVideoConfig();
  const accent = plan.accent ?? COLORS.yellow;
  return (
    <AbsoluteFill style={{ background: COLORS.bg }}>
      {plan.scenes.map((scene, i) => {
        const from = Math.round(scene.from * fps);
        const frames = Math.max(1, Math.round(scene.to * fps) - from);
        return (
          <Sequence key={i} from={from} durationInFrames={frames} name={`${i + 1} ${scene.type}`}>
            <Enter kind={scene.transition}>
              {scene.bg ? <Backdrop bg={scene.bg} durationInFrames={frames} /> : null}
              {scene.type === "still" ? (
                <SceneView scene={scene} accent={accent} locale={locale} frames={frames} />
              ) : (
                <Drift durationInFrames={frames}>
                  <SceneView scene={scene} accent={accent} locale={locale} frames={frames} />
                </Drift>
              )}
              {scene.head && scene.type !== "hook" ? (
                <Hook scene={{ ...scene.head, type: "hook", from: scene.from, to: scene.to }} accent={accent} />
              ) : null}
              {scene.stamp ? <Stamp stamp={scene.stamp} /> : null}
            </Enter>
          </Sequence>
        );
      })}
      {plan.captions && words.length ? <Captions words={words} accent={accent} /> : null}
      {plan.audio ? <Audio src={staticFile(plan.audio)} /> : null}
    </AbsoluteFill>
  );
};
