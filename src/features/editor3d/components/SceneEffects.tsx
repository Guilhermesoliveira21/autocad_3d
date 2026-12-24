import type { RefObject } from "react";
import type { EffectComposer as Composer } from "postprocessing";
import { EffectComposer, N8AO, SMAA, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { HalfFloatType } from "three";
import type { GraphicsQuality } from "../types";

export function SceneEffects({ quality, composerRef }: { quality: GraphicsQuality; composerRef?: RefObject<Composer | null> }) {
  if (quality !== "high" && quality !== "ultra") return null;
  const ultra = quality === "ultra";
  return <EffectComposer ref={composerRef} key={quality} multisampling={0} frameBufferType={HalfFloatType} enableNormalPass={false}>
    <N8AO aoRadius={ultra ? 0.65 : 0.45} intensity={ultra ? 1.45 : 1.15} distanceFalloff={0.8} halfRes={false} quality={ultra ? "ultra" : "high"} />
    <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    <SMAA />
  </EffectComposer>;
}
