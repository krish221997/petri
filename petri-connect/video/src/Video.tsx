// The whole video from one board: the ground, every frame in order, one caption style, one voice,
// one music track that dips under the voice, and small sounds on the cuts.
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, Sequence, useVideoConfig } from "remotion";
import { SceneProvider } from "./ctx";
import { Backdrop } from "./kit/Backdrop";
import { Captions } from "./kit/Captions";
import { SCENES } from "./scenes";
import { makeTheme } from "./theme";
import type { InputProps } from "./types";

function useFonts(assetBase: string, fonts: InputProps["manifest"]["fonts"]) {
  const [h] = useState(() => (fonts.length ? delayRender("fonts", { timeoutInMilliseconds: 20000 }) : null));
  useEffect(() => {
    if (h === null) return;
    Promise.all(fonts.map((ft, i) => new FontFace(ft.family, `url(${assetBase}/fonts/${i})`, { weight: ft.weight, style: ft.style }).load().then((l) => (document.fonts as any).add(l)).catch(() => null)))
      .finally(() => continueRender(h));
  }, [h, assetBase, fonts]);
}

export const Video: React.FC<InputProps> = ({ board, assetBase, manifest }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const theme = useMemo(() => makeTheme(board.look), [board.look]);
  useFonts(assetBase, manifest.fonts);
  const frames = board.frames ?? [];
  const words = board.words ?? [];
  const sfx = board.audio?.sfx !== false;
  const musicGain = board.audio?.music?.gain ?? 0.12;

  // music volume per frame: full in the gaps, about a third under the voice, smoothed both ways
  const duck = useMemo(() => {
    const n = durationInFrames;
    const target = new Float32Array(n).fill(1);
    if (manifest.voice) for (const w of words) for (let k = Math.max(0, Math.floor((w.s - 0.12) * fps)); k < Math.min(n, Math.ceil((w.e + 0.18) * fps)); k++) target[k] = 0.42;
    const out = new Float32Array(n);
    let v = target[0];
    for (let k = 0; k < n; k++) { v += (target[k] - v) * 0.18; out[k] = v; }
    for (let k = n - 2; k >= 0; k--) out[k] = Math.min(out[k], out[k + 1] + 0.04);
    return out;
  }, [words, fps, durationInFrames, manifest.voice]);
  const musicVol = (f: number) => {
    const fadeIn = Math.min(1, f / (fps * 0.6));
    const fadeOut = Math.min(1, (durationInFrames - f) / (fps * 1.6));
    return musicGain * (duck[Math.min(duck.length - 1, Math.max(0, f))] ?? 1) * fadeIn * Math.max(0, fadeOut);
  };

  return (
    <AbsoluteFill style={{ background: theme.bg, fontFamily: theme.font.body }}>
      <Backdrop theme={theme} />
      {frames.map((fr, idx) => {
        const from = Math.round(fr.start * fps);
        const until = idx === frames.length - 1 ? durationInFrames : Math.round(fr.end * fps);
        const dur = Math.max(1, until - from);
        const Scene = SCENES[fr.scene] ?? SCENES.headline;
        const inside = words.filter((w) => w.s >= fr.start - 0.05 && w.s < fr.end).map((w) => ({ ...w, s: Math.max(0, w.s - fr.start), e: Math.max(0, w.e - fr.start) }));
        const captions = board.captions?.style !== "off" && fr.captions !== false;
        const snd = fr.enter === "pop" ? "pop" : fr.enter === "slide" || fr.enter === "zoom" ? "swoosh" : null;
        return (
          <Sequence key={idx} from={from} durationInFrames={dur} name={`${fr.i ?? idx} ${fr.scene}`}>
            <SceneProvider value={{ frame: SCENES[fr.scene] ? fr : { ...fr, props: { lines: fr.props?.lines ?? [String(fr.props?.text ?? fr.props?.title ?? "")] } }, words: inside, dur, theme, cast: board.cast ?? [], assetBase, manifest, captions, sfx, index: idx, capPlace: board.captions?.place, prev: frames[idx - 1] ?? null, next: frames[idx + 1] ?? null }}>
              <Scene />
            </SceneProvider>
            {sfx && snd && <Audio src={`${assetBase}/sfx/${snd}.wav`} volume={snd === "pop" ? 0.22 : 0.16} />}
          </Sequence>
        );
      })}
      <Captions board={board} theme={theme} />
      {/* a board can switch either track off with audio.voice / audio.music = null */}
      {manifest.voice && board.audio?.voice !== null && <Audio src={`${assetBase}/voice`} />}
      {manifest.music && board.audio?.music !== null && <Audio src={`${assetBase}/music`} volume={musicVol} loop />}
    </AbsoluteFill>
  );
};
