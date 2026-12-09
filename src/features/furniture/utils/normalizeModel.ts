import { Box3, Vector3, type Object3D } from "three";

/* =========================================
   TYPES
========================================= */

export type Vector3Tuple = [number, number, number];

export type NormalizedModelTransform = {
  offset: Vector3Tuple;
  scale: Vector3Tuple;
};

export type ModelFitMode = "stretch" | "contain" | "cover";

export type NormalizeModelOptions = {
  fit?: ModelFitMode;
  centerX?: boolean;
  centerZ?: boolean;
  alignToFloor?: boolean;
  precise?: boolean;
};

export type ModelDimensions = {
  width: number;
  height: number;
  depth: number;
};

/* =========================================
   CONFIGURATION
========================================= */

const MODEL_CONFIG = {
  epsilon: 0.000001,
  minimumDimension: 0.001,
  defaultDimension: 1,
};

const DEFAULT_OPTIONS: Required<NormalizeModelOptions> = {
  fit: "stretch",
  centerX: true,
  centerZ: true,
  alignToFloor: true,
  precise: true,
};

/* =========================================
   HELPERS
========================================= */

function safeDimension(value: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return MODEL_CONFIG.defaultDimension;
  }

  return Math.max(MODEL_CONFIG.minimumDimension, value);
}

function safeScale(target: number, original: number): number {
  if (!Number.isFinite(original) || original <= MODEL_CONFIG.epsilon) {
    return 1;
  }

  const scale = target / original;

  return Number.isFinite(scale) && scale > 0 ? scale : 1;
}

function isValidVector(vector: Vector3): boolean {
  return (
    Number.isFinite(vector.x) &&
    Number.isFinite(vector.y) &&
    Number.isFinite(vector.z)
  );
}

function invert(value: number): number {
  return value === 0 ? 0 : -value;
}

/* =========================================
   MODEL BOUNDS
========================================= */

export function calculateModelBounds(
  object: Object3D,
  precise = true,
): Box3 | null {
  object.updateWorldMatrix(true, true);

  const bounds = new Box3().setFromObject(object, precise);

  if (bounds.isEmpty()) {
    return null;
  }

  if (!isValidVector(bounds.min) || !isValidVector(bounds.max)) {
    return null;
  }

  return bounds;
}

/* =========================================
   MODEL DIMENSIONS
========================================= */

export function getModelDimensions(object: Object3D): ModelDimensions | null {
  const bounds = calculateModelBounds(object);

  if (!bounds) {
    return null;
  }

  const size = bounds.getSize(new Vector3());

  return {
    width: size.x,
    height: size.y,
    depth: size.z,
  };
}

/* =========================================
   MODEL SCALE
========================================= */

function calculateScale(
  size: Vector3,
  dimensions: ModelDimensions,
  fit: ModelFitMode,
): Vector3Tuple {
  const ratios: Vector3Tuple = [
    safeScale(dimensions.width, size.x),
    safeScale(dimensions.height, size.y),
    safeScale(dimensions.depth, size.z),
  ];

  if (fit === "stretch") {
    return ratios;
  }

  const validRatios = ratios.filter(
    (_, index) => size.getComponent(index) > MODEL_CONFIG.epsilon,
  );

  if (validRatios.length === 0) {
    return [1, 1, 1];
  }

  const uniformScale =
    fit === "contain" ? Math.min(...validRatios) : Math.max(...validRatios);

  return [uniformScale, uniformScale, uniformScale];
}

/* =========================================
   NORMALIZE MODEL

   Centraliza horizontalmente o modelo,
   posiciona sua base no chão e ajusta
   suas dimensões.
========================================= */

export function normalizeModel(
  object: Object3D,
  width: number,
  height: number,
  depth: number,
  options: NormalizeModelOptions = {},
): NormalizedModelTransform {
  const config = {
    ...DEFAULT_OPTIONS,
    ...options,
  };

  const dimensions: ModelDimensions = {
    width: safeDimension(width),
    height: safeDimension(height),
    depth: safeDimension(depth),
  };

  const bounds = calculateModelBounds(object, config.precise);

  if (!bounds) {
    return {
      offset: [0, 0, 0],
      scale: [1, 1, 1],
    };
  }

  const size = bounds.getSize(new Vector3());

  const center = bounds.getCenter(new Vector3());

  if (!isValidVector(size) || !isValidVector(center)) {
    return {
      offset: [0, 0, 0],
      scale: [1, 1, 1],
    };
  }

  const scale = calculateScale(size, dimensions, config.fit);

  const offset: Vector3Tuple = [
    config.centerX ? invert(center.x) : 0,

    config.alignToFloor ? invert(bounds.min.y) : 0,

    config.centerZ ? invert(center.z) : 0,
  ];

  return {
    offset,
    scale,
  };
}

/* =========================================
   ASPECT RATIO
========================================= */

export function getModelAspectRatio(object: Object3D): ModelDimensions | null {
  const dimensions = getModelDimensions(object);

  if (!dimensions) {
    return null;
  }

  const largest = Math.max(
    dimensions.width,
    dimensions.height,
    dimensions.depth,
  );

  if (largest <= MODEL_CONFIG.epsilon) {
    return null;
  }

  return {
    width: dimensions.width / largest,
    height: dimensions.height / largest,
    depth: dimensions.depth / largest,
  };
}
