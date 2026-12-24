import { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { Object3D } from "three";
import { getGraphicsQualityProfile } from "./GraphicsQualitySelector";
import type { GraphicsQuality } from "../types";
import type { FurnitureInstance } from "../../../types";
import { getDefinition } from "../../furniture/catalog";
import type { ProjectBounds } from "../../geometry/projectBounds";

import { LIGHTING_PRESETS, type VisualLightingPreset } from "../lightingPresets";
export type { VisualLightingPreset } from "../lightingPresets";

export function SceneLighting({ bounds, quality, preset = "studio", centerY = 0, sceneHeight = 3, exposure = 1 }: {
  bounds: ProjectBounds | null; quality: GraphicsQuality; preset?: VisualLightingPreset; centerY?: number; sceneHeight?: number; exposure?: number;
}) {
  const profile = getGraphicsQualityProfile(quality);
  const light = LIGHTING_PRESETS[preset];
  const target = useMemo(() => new Object3D(), []);
  const maxTextureSize = useThree(s => s.gl.capabilities.maxTextureSize);
  const span = Math.max(bounds?.width ?? 5, bounds?.height ?? 5, sceneHeight, 4);
  const extent = span * 0.85 + 2;
  const resolution = Math.min(profile.shadowMapSize, maxTextureSize);
  const [dx, dy, dz] = light.direction;
  return <>
    {quality !== "performance" && <Environment key={`${quality}-${preset}`} frames={1} resolution={quality === "ultra" ? 512 : quality === "high" ? 256 : 128} environmentIntensity={profile.environmentIntensity * light.environment * exposure}>
      <Lightformer intensity={2.4} color={light.sky} position={[0, 7, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[12, 12, 1]} />
      <Lightformer intensity={1.6} color={light.sun} position={[5, 3, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[3, 7, 1]} />
      <Lightformer intensity={0.95} color={light.fill} position={[-5, 3, 0]} rotation={[0, Math.PI / 2, 0]} scale={[7, 6, 1]} />
      <Lightformer intensity={0.85} color="#ffffff" position={[0, 3, -6]} scale={[7, 4, 1]} />
      <Lightformer intensity={0.18} color={light.ground} position={[0, -4, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[12, 12, 1]} />
    </Environment>}
    <hemisphereLight args={[light.sky, light.ground, (light.ambient + (quality === "performance" ? 0.25 : 0)) * exposure]} />
    <group position={[bounds?.centerX ?? 0, centerY, bounds?.centerY ?? 0]}>
      <primitive object={target} />
      <directionalLight target={target} castShadow={profile.shadows} color={light.sun} position={[span * dx, span * dy, span * dz]} intensity={light.power * exposure} shadow-mapSize={[resolution, resolution]} shadow-camera-left={-extent} shadow-camera-right={extent} shadow-camera-top={extent} shadow-camera-bottom={-extent} shadow-camera-near={0.1} shadow-camera-far={span * 5 + 10} shadow-bias={-0.00008} shadow-normalBias={Math.max(0.008, extent / resolution * 0.8)} shadow-radius={preset === "overcast" ? 5 : 2} />
      <directionalLight target={target} position={[-span * dx, span, -span * dz]} color={light.fill} intensity={light.bounce * exposure} />
    </group>
  </>;
}

// A neutral studio ground, only in presentation mode; never intercepts editing.
export function StudioGround({ bounds, elevation = 0 }: { bounds: ProjectBounds | null; elevation?: number }) {
  const span = Math.max(bounds?.width ?? 5, bounds?.height ?? 5, 4);
  return <mesh position={[bounds?.centerX ?? 0, elevation - 0.06, bounds?.centerY ?? 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow raycast={() => null}>
    <planeGeometry args={[span * 8, span * 8]} />
    <meshStandardMaterial color="#e4e5e1" roughness={0.96} />
  </mesh>;
}

// Visual-only illumination: does not modify electrical circuits or saved objects.
export function DecorativeLights({ furniture, preset, quality }: { furniture: FurnitureInstance[]; preset: VisualLightingPreset; quality: GraphicsQuality }) {
  if (preset !== "night" && preset !== "sunset") return null;
  const limit = quality === "performance" ? 3 : quality === "balanced" ? 6 : 12;
  return <>{furniture.filter(item => getDefinition(item.definitionId)?.kind === "light").slice(0, limit).map(item => <pointLight key={item.id} position={[item.x, item.elevation + item.height * (item.placementType === "ceiling" ? 0.22 : 0.76), item.y]} color="#ffe2b3" intensity={preset === "night" ? 20 : 11} distance={5} decay={2} />)}</>;
}
