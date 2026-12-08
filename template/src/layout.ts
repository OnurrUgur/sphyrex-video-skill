import { useVideoConfig } from "remotion";

/**
 * One layout for both 9:16 and 16:9.
 * u = size unit (1 at 1080 px on the short side), so the same plan reads the same at any resolution.
 * In 9:16 the content sits between 9% and 64% of the height: captions live below it and the
 * Shorts/Reels buttons cover the right edge and the bottom ~20%.
 */
export const useLayout = () => {
  const { width, height } = useVideoConfig();
  const vertical = height > width;
  const u = Math.min(width, height) / 1080;
  const content = vertical
    ? { top: height * 0.09, height: height * 0.55, left: width * 0.07, right: width * 0.14 }
    : { top: height * 0.1, height: height * 0.68, left: width * 0.08, right: width * 0.08 };
  return { width, height, vertical, u, content };
};
