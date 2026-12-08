import { continueRender, delayRender, staticFile } from "remotion";

let started = false;

/** Loads the bundled fonts (Sora for text, Fraunces for headlines) before the first frame is drawn. */
export const loadFonts = () => {
  if (started || typeof document === "undefined") return;
  started = true;
  const handle = delayRender("Loading fonts");
  const ext = "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1E00-1EFF";
  const faces = [
    new FontFace("Sora", `url(${staticFile("fonts/Sora-Medium.ttf")})`, { weight: "500" }),
    new FontFace("Sora", `url(${staticFile("fonts/Sora-SemiBold.ttf")})`, { weight: "700" }),
    new FontFace("Fraunces", `url(${staticFile("fonts/Fraunces-latin.woff2")})`, { weight: "400 800" }),
    new FontFace("Fraunces", `url(${staticFile("fonts/Fraunces-latin-ext.woff2")})`, { weight: "400 800", unicodeRange: ext }),
  ];
  Promise.all(faces.map((f) => f.load()))
    .then((loaded) => {
      loaded.forEach((f) => document.fonts.add(f));
      continueRender(handle);
    })
    .catch((err) => {
      console.error(err);
      continueRender(handle);
    });
};
