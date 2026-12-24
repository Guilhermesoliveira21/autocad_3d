import { describe, expect, it } from "vitest";
import { GRASS_SPECIES, grassCatalog, isGrassDefinition } from "./catalog/grassCatalog";
import { grassDefaults, grassProperties } from "./utils/grassProperties";

describe("paisagismo profissional", () => {
  it("mantém os IDs históricos e oferece vinte espécies distintas", () => {
    expect(GRASS_SPECIES).toHaveLength(20);
    expect(new Set(GRASS_SPECIES.map(item => item.id)).size).toBe(20);
    expect(isGrassDefinition("scene-grass")).toBe(true);
    expect(isGrassDefinition("scene-grass-dark")).toBe(true);
    expect(grassCatalog).toHaveLength(18);
  });

  it("normaliza propriedades antigas e limita valores inválidos", () => {
    const item = { definitionId: "grass-bermuda", customProperties: { density: 7, bladeHeight: -2, wind: false } };
    expect(grassProperties(item)).toMatchObject({ density: 1, bladeHeight: .005, wind: false });
    expect(grassDefaults("grass-dry").dryPercentage).toBeGreaterThan(50);
  });
});
