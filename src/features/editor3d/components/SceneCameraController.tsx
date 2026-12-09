import {
  OrthographicCamera,
  OrbitControls,
  PerspectiveCamera,
} from "@react-three/drei";

import { useThree } from "@react-three/fiber";
import { useMemo } from "react";

import type { ProjectBounds } from "@/features/geometry/projectBounds";
import type { CameraMode } from "../types";

type Props = {
  bounds: ProjectBounds | null;
  mode: CameraMode;
  enabled: boolean;
};

export function SceneCameraController({ bounds, mode, enabled }: Props) {
  const viewport = useThree((state) => state.size);

  const centerX = bounds?.centerX ?? 0;
  const centerZ = bounds?.centerY ?? 0;

  const width = bounds?.width ?? 5;
  const depth = bounds?.height ?? 5;

  const span = Math.max(width, depth, 4);

  const height = 2.7;

  const target = useMemo<[number, number, number]>(
    () => [centerX, mode === "walkthrough" ? 1.5 : 0.7, centerZ],
    [centerX, centerZ, mode],
  );

  const position = useMemo(() => {
    const positions: Record<CameraMode, [number, number, number]> = {
      perspective: [
        centerX + span * 0.85,
        span * 0.72 + height,
        centerZ + span * 0.85,
      ],

      isometric: [centerX + span, span + height, centerZ + span],

      top: [centerX, span * 1.5 + height, centerZ + 0.001],

      front: [centerX, height * 0.7, centerZ + span * 1.6],

      side: [centerX + span * 1.6, height * 0.7, centerZ],

      walkthrough: [centerX - width / 2 + 0.8, 1.65, centerZ - depth / 2 + 0.8],
    };

    return positions[mode];
  }, [centerX, centerZ, width, depth, span, mode]);

  const orthographic =
    mode === "isometric" ||
    mode === "top" ||
    mode === "front" ||
    mode === "side";

  const zoom = Math.max(
    0.1,
    Math.min(viewport.width, viewport.height) / (span * 1.45),
  );

  return (
    <>
      {orthographic ? (
        <OrthographicCamera
          key={mode}
          makeDefault
          position={position}
          zoom={zoom}
          near={0.05}
          far={250}
        />
      ) : (
        <PerspectiveCamera
          key={mode}
          makeDefault
          position={position}
          fov={mode === "walkthrough" ? 62 : 46}
          near={0.05}
          far={250}
        />
      )}

      <OrbitControls
        key={`controls-${mode}`}
        makeDefault
        enabled={enabled}
        target={target}
        autoRotate={false}
        enableDamping={false}
        enableZoom
        enableRotate
        enablePan
        screenSpacePanning
        minDistance={1}
        maxDistance={span * 5}
        minPolarAngle={0}
        maxPolarAngle={mode === "walkthrough" ? Math.PI * 0.58 : Math.PI / 2}
      />
    </>
  );
}
