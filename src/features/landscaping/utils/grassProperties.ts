import type { FurnitureInstance } from "../../../types";
import { getGrassSpecies, isGrassDefinition } from "../catalog/grassCatalog";
import type { GrassProperties } from "../types";

const number = (value: unknown, fallback: number, min: number, max: number) => typeof value === "number" && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
const bool = (value: unknown, fallback: boolean) => typeof value === "boolean" ? value : fallback;

export function grassDefaults(definitionId: string): GrassProperties {
  const species = getGrassSpecies(definitionId);
  return { density: species.density, bladeHeight: species.bladeHeight, bladeWidth: species.bladeWidth, irregularity: species.irregularity, toneVariation: .32, roughness: .88, relief: .7, textureScale: 1, textureRotation: 0, dryPercentage: species.dryPercentage, soilPercentage: species.soilPercentage, wind: true, windStrength: .35, receiveShadow: true, castShadow: true, showBlades: true, naturalEdges: !definitionId.includes("synthetic"), quality: "inherit", wastePercentage: 5, pricePerSquareMeter: 0, installationPerSquareMeter: 0 };
}

export function grassProperties(item: Pick<FurnitureInstance, "definitionId" | "customProperties">): GrassProperties {
  const fallback = grassDefaults(item.definitionId), p = item.customProperties ?? {};
  return { density: number(p.density, fallback.density, 0, 1), bladeHeight: number(p.bladeHeight, fallback.bladeHeight, .005, .5), bladeWidth: number(p.bladeWidth, fallback.bladeWidth, .002, .04), irregularity: number(p.irregularity, fallback.irregularity, 0, 1), toneVariation: number(p.toneVariation, fallback.toneVariation, 0, 1), roughness: number(p.roughness, fallback.roughness, 0, 1), relief: number(p.relief, fallback.relief, 0, 2), textureScale: number(p.textureScale, fallback.textureScale, .1, 10), textureRotation: number(p.textureRotation, fallback.textureRotation, 0, 360), dryPercentage: number(p.dryPercentage, fallback.dryPercentage, 0, 100), soilPercentage: number(p.soilPercentage, fallback.soilPercentage, 0, 100), wind: bool(p.wind, fallback.wind), windStrength: number(p.windStrength, fallback.windStrength, 0, 2), receiveShadow: bool(p.receiveShadow, fallback.receiveShadow), castShadow: bool(p.castShadow, fallback.castShadow), showBlades: bool(p.showBlades, fallback.showBlades), naturalEdges: bool(p.naturalEdges, fallback.naturalEdges), quality: p.quality === "performance" || p.quality === "balanced" || p.quality === "high" || p.quality === "ultra" ? p.quality : "inherit", wastePercentage: number(p.wastePercentage, fallback.wastePercentage, 0, 100), pricePerSquareMeter: number(p.pricePerSquareMeter, 0, 0, 1e6), installationPerSquareMeter: number(p.installationPerSquareMeter, 0, 0, 1e6) };
}

export const isGrassItem = (item: Pick<FurnitureInstance, "definitionId">) => isGrassDefinition(item.definitionId);
