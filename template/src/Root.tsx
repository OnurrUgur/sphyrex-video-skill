import React from "react";
import { Composition } from "remotion";
import { Video } from "./Video";
import { Plan, Word } from "./plan";
import planJson from "../plan.json";
import wordsJson from "../words.json";

const plan = planJson as Plan;
const words = wordsJson as Word[];

export const Root: React.FC = () => (
  <Composition
    id="Video"
    component={Video}
    fps={plan.fps}
    width={plan.width}
    height={plan.height}
    durationInFrames={Math.round(plan.durationSec * plan.fps)}
    defaultProps={{ plan, words, locale: "tr-TR" }}
  />
);
