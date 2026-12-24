import type { GraphicsQuality } from "../editor3d/types";

export type GrassQuality = GraphicsQuality | "inherit";

export type GrassProperties = {
  density: number;
  bladeHeight: number;
  bladeWidth: number;
  irregularity: number;
  toneVariation: number;
  roughness: number;
  relief: number;
  textureScale: number;
  textureRotation: number;
  dryPercentage: number;
  soilPercentage: number;
  wind: boolean;
  windStrength: number;
  receiveShadow: boolean;
  castShadow: boolean;
  showBlades: boolean;
  naturalEdges: boolean;
  quality: GrassQuality;
  wastePercentage: number;
  pricePerSquareMeter: number;
  installationPerSquareMeter: number;
};

export type GrassSpecies = {
  id: string;
  name: string;
  color: string;
  secondaryColor: string;
  bladeHeight: number;
  bladeWidth: number;
  density: number;
  irregularity: number;
  dryPercentage: number;
  soilPercentage: number;
  tags: string[];
};
