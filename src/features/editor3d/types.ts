/* =========================================
   CAMERA
========================================= */

export type CameraMode =
  | "perspective"
  | "isometric"
  | "top"
  | "front"
  | "side"
  | "walkthrough";

/* =========================================
   WALL DISPLAY
========================================= */

export type WallDisplayMode = "full" | "low" | "cutaway" | "open";

/* =========================================
   BASIC TYPES
========================================= */

export type Vector3Tuple = [number, number, number];

export type GraphicsQuality = "performance" | "balanced" | "high" | "ultra";

/* =========================================
   PERFORMANCE METRICS
========================================= */

export type SceneMetrics = {
  fps: number;
  drawCalls: number;
  triangles: number;
  textures: number;
  geometries: number;

  // Métricas opcionais para futuras
  // melhorias no monitor de desempenho.
  frameTime?: number;
  pixelRatio?: number;
  vertices?: number;
  objects?: number;
  materials?: number;
  shadowMaps?: number;
  gpuMemoryMB?: number;
};

/* =========================================
   GRAPHICS QUALITY
========================================= */

export type TextureResolution = 256 | 512 | 1024 | 2048 | 4096;

export type GeometryDetail = 1 | 2 | 3 | 4 | 5;

export type GraphicsQualityProfile = {
  label: string;

  dpr: number;

  antialias: boolean;

  shadows: boolean;

  shadowMapSize: number;

  contactShadows: boolean;

  ambientOcclusion: boolean;

  environmentIntensity: number;

  exposure: number;

  textureResolution: TextureResolution;

  geometryDetail: GeometryDetail;
};

/* =========================================
   LIGHTING
========================================= */

export type LightingPreset =
  | "studio"
  | "daylight"
  | "morning"
  | "afternoon"
  | "sunset"
  | "night"
  | "overcast";

export type DirectionalLightSettings = {
  enabled: boolean;

  intensity: number;

  color: string;

  position: Vector3Tuple;

  target: Vector3Tuple;

  castShadow: boolean;
};

export type AmbientLightSettings = {
  enabled: boolean;

  intensity: number;

  color: string;
};

export type HemisphereLightSettings = {
  enabled: boolean;

  intensity: number;

  skyColor: string;

  groundColor: string;
};

export type SceneLightingSettings = {
  preset: LightingPreset;

  ambient: AmbientLightSettings;

  hemisphere: HemisphereLightSettings;

  sun: DirectionalLightSettings;

  fill: DirectionalLightSettings;

  exposure: number;
};

/* =========================================
   ENVIRONMENT
========================================= */

export type EnvironmentMode = "procedural" | "hdri" | "none";

export type SceneEnvironmentSettings = {
  mode: EnvironmentMode;

  enabled: boolean;

  intensity: number;

  rotation: number;

  background: boolean;

  backgroundIntensity: number;

  backgroundBlurriness: number;

  hdriUrl?: string;
};

/* =========================================
   SHADOWS
========================================= */

export type ShadowMapResolution = 512 | 1024 | 2048 | 4096;

export type ShadowSettings = {
  enabled: boolean;

  mapSize: ShadowMapResolution;

  bias: number;

  normalBias: number;

  radius: number;

  autoUpdate: boolean;
};

export type ContactShadowSettings = {
  enabled: boolean;

  opacity: number;

  blur: number;

  resolution: ShadowMapResolution;

  far: number;

  color: string;
};

/* =========================================
   PBR MATERIALS
========================================= */

export type PBRMaterialCategory =
  | "wood"
  | "fabric"
  | "leather"
  | "metal"
  | "glass"
  | "mirror"
  | "plastic"
  | "marble"
  | "stone"
  | "ceramic"
  | "concrete"
  | "paint"
  | "generic";

export type PBRTextureMaps = {
  color?: string;

  normal?: string;

  roughness?: string;

  metalness?: string;

  ambientOcclusion?: string;

  displacement?: string;

  bump?: string;

  alpha?: string;
};

export type PBRMaterialSettings = {
  category: PBRMaterialCategory;

  color: string;

  roughness: number;

  metalness: number;

  clearcoat: number;

  clearcoatRoughness: number;

  normalScale?: number;

  bumpScale?: number;

  displacementScale?: number;

  transmission?: number;

  thickness?: number;

  ior?: number;

  sheen?: number;

  sheenColor?: string;

  sheenRoughness?: number;

  environmentIntensity?: number;

  textures?: PBRTextureMaps;
};

/* =========================================
   POST PROCESSING
========================================= */

export type ToneMappingMode =
  | "aces"
  | "agx"
  | "neutral"
  | "reinhard"
  | "linear"
  | "none";

export type AmbientOcclusionSettings = {
  enabled: boolean;

  intensity: number;

  radius: number;

  distanceFalloff: number;

  quality: "low" | "medium" | "high" | "ultra";
};

export type BloomSettings = {
  enabled: boolean;

  intensity: number;

  luminanceThreshold: number;

  luminanceSmoothing: number;
};

export type AntiAliasingMode = "none" | "msaa" | "smaa" | "fxaa";

export type PostProcessingSettings = {
  enabled: boolean;

  toneMapping: ToneMappingMode;

  exposure: number;

  ambientOcclusion: AmbientOcclusionSettings;

  bloom: BloomSettings;

  antialiasing: AntiAliasingMode;
};

/* =========================================
   RENDERING
========================================= */

export type RenderMode = "realtime" | "photorealistic";

export type RenderResolution = "hd" | "full-hd" | "2k" | "4k";

export type RenderImageFormat = "png" | "jpeg" | "webp";

export type RenderSettings = {
  mode: RenderMode;

  quality: GraphicsQuality;

  resolution: RenderResolution;

  format: RenderImageFormat;

  width: number;

  height: number;

  samples?: number;

  maxBounces?: number;

  transparentBackground?: boolean;
};

/* =========================================
   COMPLETE SCENE SETTINGS
========================================= */

export type SceneGraphicsSettings = {
  quality: GraphicsQuality;

  lighting: SceneLightingSettings;

  environment: SceneEnvironmentSettings;

  shadows: ShadowSettings;

  contactShadows: ContactShadowSettings;

  postProcessing: PostProcessingSettings;

  rendering: RenderSettings;
};
