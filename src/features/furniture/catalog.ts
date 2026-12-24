import type { FurnitureDefinition } from "../../types";

import { bedroomCatalog } from "./catalog/bedroom";
import { makeCatalog, type CatalogSpec } from "./catalog/factory";
import { kitchenCatalog } from "./catalog/kitchen";
import { livingRoomCatalog } from "./catalog/livingRoom";
import { extendedCatalog } from "./catalog/extended";
import { professionalCatalog } from "./catalog/professional";
import { scenariosCatalog } from "./catalog/scenarios";
import { visualVariations } from "./catalog/visualVariations";
import { polyHavenCatalog } from "./catalog/polyhaven";
import { grassCatalog } from "../landscaping/catalog/grassCatalog";

/* =========================================
   TYPES
========================================= */

export type FurnitureModelSource = "procedural" | "glb" | "gltf";

export type FurnitureCatalogFilters = {
  search?: string;
  category?: string;
  subcategory?: string;
  kind?: FurnitureDefinition["kind"];
  realisticOnly?: boolean;
};

/* =========================================
   ESSENTIAL FURNITURE
========================================= */

const essentials = makeCatalog("Jantar", [
  ["dining-4", "Mesa de quatro lugares", "table", 1.2, 0.8, 0.75, "Mesas"],
  ["dining-round", "Mesa redonda", "table", 1.1, 1.1, 0.76, "Mesas"],
  ["chair", "Cadeira estofada", "chair", 0.48, 0.52, 0.86, "Cadeiras"],
] as const satisfies readonly CatalogSpec[]).concat(
  makeCatalog("Banheiro", [
    ["toilet", "Vaso sanitário", "sanitary", 0.4, 0.68, 0.78, "Louças"],
    ["bathtub", "Banheira", "sanitary", 0.8, 1.7, 0.58, "Banho"],
  ] as const satisfies readonly CatalogSpec[]),

  makeCatalog("Escritório", [
    ["desk", "Mesa de escritório", "desk", 1.3, 0.62, 0.76, "Mesas"],
    [
      "office-chair",
      "Cadeira ergonômica",
      "chair",
      0.62,
      0.62,
      1.12,
      "Cadeiras",
    ],
  ] as const satisfies readonly CatalogSpec[]),

  makeCatalog("Decoração", [
    ["local-model-imported", "Modelo 3D importado", "decor", 1, 1, 1, "Importados"],
    ["plant", "Planta decorativa", "plant", 0.55, 0.55, 1.2, "Plantas"],
    ["rug-geometry", "Tapete geométrico", "rug", 1.6, 2.3, 0.02, "Tapetes"],
  ] as const satisfies readonly CatalogSpec[]),
);

/* =========================================
   HELPERS
========================================= */

function normalizeText(value?: string): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/* =========================================
   MODEL SOURCE
========================================= */

export function getModelSource(
  definition: FurnitureDefinition,
): FurnitureModelSource {
  const url = definition.model3D;

  if (typeof url !== "string" || !url.trim() || url.startsWith("procedural:")) {
    return "procedural";
  }

  if (definition.modelFormat === "glb") {
    return "glb";
  }

  if (definition.modelFormat === "gltf") {
    return "gltf";
  }

  return "procedural";
}

export function hasRealisticModel(definition: FurnitureDefinition): boolean {
  return getModelSource(definition) !== "procedural";
}

/* =========================================
   CATALOG SOURCES

   Preserva a prioridade original.
========================================= */

const catalogSources = [
  { name: "Paisagismo profissional", items: grassCatalog },
  { name: "Variações humanizadas", items: visualVariations },
  { name: "Cenários", items: scenariosCatalog },
  {
    name: "Poly Haven",
    items: polyHavenCatalog,
  },
  {
    name: "Sala",
    items: livingRoomCatalog,
  },
  {
    name: "Quarto",
    items: bedroomCatalog,
  },
  {
    name: "Cozinha",
    items: kitchenCatalog,
  },
  {
    name: "Essenciais",
    items: essentials,
  },
  {
    name: "Estendido",
    items: extendedCatalog,
  },
  {
    name: "Profissional",
    items: professionalCatalog,
  },
];

/* =========================================
   CATALOG REGISTRY
========================================= */

const definitionRegistry = new Map<string, FurnitureDefinition>();

const catalogOrigins = new Map<string, string>();

const duplicateIds = new Set<string>();

for (const source of catalogSources) {
  for (const definition of source.items) {
    if (typeof definition.id !== "string" || !definition.id.trim()) {
      continue;
    }

    if (definitionRegistry.has(definition.id)) {
      duplicateIds.add(definition.id);
      continue;
    }

    definitionRegistry.set(definition.id, definition);

    catalogOrigins.set(definition.id, source.name);
  }
}

/* =========================================
   COMPLETE CATALOG
========================================= */

export const FURNITURE_CATALOG: FurnitureDefinition[] = Array.from(
  definitionRegistry.values(),
);

/* =========================================
   DUPLICATE VALIDATION
========================================= */

export const DUPLICATE_FURNITURE_IDS = Array.from(duplicateIds);

if (import.meta.env.DEV && DUPLICATE_FURNITURE_IDS.length > 0) {
  console.warn(
    "[FurnitureCatalog] IDs duplicados encontrados:",
    DUPLICATE_FURNITURE_IDS,
  );
}

/* =========================================
   OPTIMIZED LOOKUP
========================================= */

export function getDefinition(id: string): FurnitureDefinition | undefined {
  return definitionRegistry.get(id);
}

export function getCatalogOrigin(id: string): string | undefined {
  return catalogOrigins.get(id);
}

/* =========================================
   CATEGORY INDEX
========================================= */

export const FURNITURE_CATEGORIES = Array.from(
  new Set(FURNITURE_CATALOG.map((definition) => definition.category)),
).sort((a, b) => a.localeCompare(b, "pt-BR"));

export function getFurnitureByCategory(
  category: string,
): FurnitureDefinition[] {
  const normalized = normalizeText(category);

  return FURNITURE_CATALOG.filter(
    (definition) => normalizeText(definition.category) === normalized,
  );
}

export function getFurnitureSubcategories(category?: string): string[] {
  const items = category ? getFurnitureByCategory(category) : FURNITURE_CATALOG;

  return Array.from(
    new Set(
      items
        .map((definition) => definition.subcategory)
        .filter(
          (value): value is string =>
            typeof value === "string" && value.length > 0,
        ),
    ),
  ).sort((a, b) => a.localeCompare(b, "pt-BR"));
}

/* =========================================
   REALISTIC MODEL CATALOG
========================================= */

export const REALISTIC_FURNITURE_CATALOG =
  FURNITURE_CATALOG.filter(hasRealisticModel);

export const PROCEDURAL_FURNITURE_CATALOG = FURNITURE_CATALOG.filter(
  (definition) => !hasRealisticModel(definition),
);

export function getRealisticFurniture(
  category?: string,
): FurnitureDefinition[] {
  if (!category) {
    return [...REALISTIC_FURNITURE_CATALOG];
  }

  const normalized = normalizeText(category);

  return REALISTIC_FURNITURE_CATALOG.filter(
    (definition) => normalizeText(definition.category) === normalized,
  );
}

/* =========================================
   SEARCH INDEX
========================================= */

const searchRegistry = new Map<string, string>();

for (const definition of FURNITURE_CATALOG) {
  searchRegistry.set(
    definition.id,
    normalizeText(
      [
        definition.id,
        definition.name,
        definition.category,
        definition.subcategory,
        definition.kind,
      ]
        .filter(Boolean)
        .join(" "),
    ),
  );
}

/* =========================================
   ADVANCED FILTERS
========================================= */

export function searchFurniture(
  filters: FurnitureCatalogFilters = {},
): FurnitureDefinition[] {
  const search = normalizeText(filters.search);

  const category = normalizeText(filters.category);

  const subcategory = normalizeText(filters.subcategory);

  const terms = search.split(/\s+/).filter(Boolean);

  return FURNITURE_CATALOG.filter((definition) => {
    if (filters.realisticOnly && !hasRealisticModel(definition)) {
      return false;
    }

    if (category && normalizeText(definition.category) !== category) {
      return false;
    }

    if (subcategory && normalizeText(definition.subcategory) !== subcategory) {
      return false;
    }

    if (filters.kind && definition.kind !== filters.kind) {
      return false;
    }

    if (terms.length > 0) {
      const indexed = searchRegistry.get(definition.id) ?? "";

      if (!terms.every((term) => indexed.includes(term))) {
        return false;
      }
    }

    return true;
  });
}

/* =========================================
   CATALOG STATISTICS
========================================= */

export function getCatalogStatistics() {
  const total = FURNITURE_CATALOG.length;

  const realistic = REALISTIC_FURNITURE_CATALOG.length;

  const procedural = PROCEDURAL_FURNITURE_CATALOG.length;

  const glb = REALISTIC_FURNITURE_CATALOG.filter(
    (definition) => getModelSource(definition) === "glb",
  ).length;

  const gltf = REALISTIC_FURNITURE_CATALOG.filter(
    (definition) => getModelSource(definition) === "gltf",
  ).length;

  return {
    total,
    realistic,
    procedural,
    glb,
    gltf,

    categories: FURNITURE_CATEGORIES.length,

    duplicates: DUPLICATE_FURNITURE_IDS.length,

    realisticPercentage:
      total > 0 ? Number(((realistic / total) * 100).toFixed(2)) : 0,
  };
}
