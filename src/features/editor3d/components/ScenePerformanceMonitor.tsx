import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { SceneMetrics } from "../types";

interface ScenePerformanceMonitorProps {
  onUpdate: (metrics: SceneMetrics) => void;
}

const SAMPLE_INTERVAL = 1;

const createSample = () => ({
  elapsed: 0,
  frames: 0,
  drawCalls: 0,
  triangles: 0,
});

export function ScenePerformanceMonitor({
  onUpdate,
}: ScenePerformanceMonitorProps) {
  const gl = useThree((state) => state.gl);

  const sample = useRef(createSample());
  const initialized = useRef(false);
  const callbackRef = useRef(onUpdate);

  useEffect(() => {
    callbackRef.current = onUpdate;
  }, [onUpdate]);

  useEffect(() => {
    const previousAutoReset = gl.info.autoReset;

    // Accumulate statistics across render passes.
    gl.info.autoReset = false;

    gl.info.reset();

    sample.current = createSample();
    initialized.current = false;

    return () => {
      gl.info.autoReset = previousAutoReset;
      gl.info.reset();

      initialized.current = false;
    };
  }, [gl]);

  useFrame((_, delta) => {
    const { render, memory } = gl.info;

    // Statistics accumulated during the previous frame.
    const drawCalls = render.calls;
    const triangles = render.triangles;

    gl.info.reset();

    if (!initialized.current) {
      initialized.current = true;
      return;
    }

    // Ignore invalid samples and long browser interruptions.
    if (!Number.isFinite(delta) || delta <= 0 || delta > 1) {
      sample.current = createSample();
      return;
    }

    const current = sample.current;

    current.elapsed += delta;
    current.frames += 1;

    current.drawCalls += drawCalls;
    current.triangles += triangles;

    if (current.elapsed < SAMPLE_INTERVAL) {
      return;
    }

    const fps = current.frames / current.elapsed;

    const frameTime = (current.elapsed / current.frames) * 1000;

    const metrics: SceneMetrics = {
      fps: Math.round(fps),

      drawCalls: Math.round(current.drawCalls / current.frames),

      triangles: Math.round(current.triangles / current.frames),

      textures: memory.textures,

      geometries: memory.geometries,

      frameTime: Number(frameTime.toFixed(2)),

      pixelRatio: gl.getPixelRatio(),
    };

    callbackRef.current(metrics);

    sample.current = createSample();
  }, -100);

  return null;
}
