import type { FurnitureInstance, Wall } from "@/types";

/* =========================================
   TYPES
========================================= */

export type MaterialProfile = {
  color: string;
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
};

type PhysicalProfile = Omit<MaterialProfile, "color">;

type ProfileRule = [RegExp, PhysicalProfile];

/* =========================================
   DEFAULT MATERIALS
========================================= */

const DEFAULT_FURNITURE: PhysicalProfile = {
  roughness: 0.72,
  metalness: 0,
  clearcoat: 0.04,
  clearcoatRoughness: 0.45,
};

const DEFAULT_WALL: PhysicalProfile = {
  roughness: 0.88,
  metalness: 0,
  clearcoat: 0,
  clearcoatRoughness: 0.85,
};

/* =========================================
   MATERIAL NORMALIZATION
========================================= */

function normalizeMaterial(material?: string): string {
  return (material ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/* =========================================
   FURNITURE MATERIALS
========================================= */

const furnitureProfiles: ProfileRule[] = [
  [
    /espelho/,
    {
      roughness: 0.025,
      metalness: 1,
      clearcoat: 0,
      clearcoatRoughness: 0.05,
    },
  ],
  [
    /vidro/,
    {
      roughness: 0.06,
      metalness: 0,
      clearcoat: 0.95,
      clearcoatRoughness: 0.05,
    },
  ],
  [
    /metal|aco|inox|crom|aluminio/,
    {
      roughness: 0.28,
      metalness: 1,
      clearcoat: 0.15,
      clearcoatRoughness: 0.18,
    },
  ],
  [
    /fosco/,
    {
      roughness: 0.86,
      metalness: 0,
      clearcoat: 0,
      clearcoatRoughness: 0.9,
    },
  ],
  [
    /acetinad/,
    {
      roughness: 0.55,
      metalness: 0,
      clearcoat: 0.15,
      clearcoatRoughness: 0.4,
    },
  ],
  [
    /semibrilho/,
    {
      roughness: 0.38,
      metalness: 0,
      clearcoat: 0.28,
      clearcoatRoughness: 0.25,
    },
  ],
  [
    /laca|polid|brilho/,
    {
      roughness: 0.22,
      metalness: 0,
      clearcoat: 0.65,
      clearcoatRoughness: 0.12,
    },
  ],
  [
    /couro/,
    {
      roughness: 0.57,
      metalness: 0,
      clearcoat: 0.12,
      clearcoatRoughness: 0.4,
    },
  ],
  [
    /veludo/,
    {
      roughness: 0.9,
      metalness: 0,
      clearcoat: 0,
      clearcoatRoughness: 1,
    },
  ],
  [
    /tecido|linho|algodao|suede|boucle/,
    {
      roughness: 0.94,
      metalness: 0,
      clearcoat: 0,
      clearcoatRoughness: 1,
    },
  ],
  [
    /mdf/,
    {
      roughness: 0.66,
      metalness: 0,
      clearcoat: 0.08,
      clearcoatRoughness: 0.55,
    },
  ],
  [
    /madeira|carvalho|freijo|nogueira|pinus/,
    {
      roughness: 0.73,
      metalness: 0,
      clearcoat: 0.06,
      clearcoatRoughness: 0.55,
    },
  ],
  [
    /marmore|granito|quartzo|porcelanato/,
    {
      roughness: 0.28,
      metalness: 0,
      clearcoat: 0.42,
      clearcoatRoughness: 0.18,
    },
  ],
  [
    /plastico|pvc|acrilico/,
    {
      roughness: 0.48,
      metalness: 0,
      clearcoat: 0.12,
      clearcoatRoughness: 0.35,
    },
  ],
];

/* =========================================
   WALL MATERIALS
========================================= */

const wallProfiles: ProfileRule[] = [
  // TINTAS

  [
    /tinta.*fosca|pintura.*fosca|latex/,
    {
      roughness: 0.94,
      metalness: 0,
      clearcoat: 0,
      clearcoatRoughness: 1,
    },
  ],
  [
    /tinta.*acetinad|pintura.*acetinad/,
    {
      roughness: 0.68,
      metalness: 0,
      clearcoat: 0.08,
      clearcoatRoughness: 0.6,
    },
  ],
  [
    /semibrilho/,
    {
      roughness: 0.46,
      metalness: 0,
      clearcoat: 0.2,
      clearcoatRoughness: 0.35,
    },
  ],
  [
    /tinta.*brilho|esmalte/,
    {
      roughness: 0.3,
      metalness: 0,
      clearcoat: 0.4,
      clearcoatRoughness: 0.2,
    },
  ],

  // ALVENARIA E GESSO

  [
    /gesso|drywall|massa corrida|reboco/,
    {
      roughness: 0.96,
      metalness: 0,
      clearcoat: 0,
      clearcoatRoughness: 1,
    },
  ],
  [
    /cimento queimado/,
    {
      roughness: 0.78,
      metalness: 0,
      clearcoat: 0.04,
      clearcoatRoughness: 0.7,
    },
  ],
  [
    /concreto|cimento|microcimento/,
    {
      roughness: 0.93,
      metalness: 0,
      clearcoat: 0,
      clearcoatRoughness: 1,
    },
  ],
  [
    /tijolo|alvenaria aparente/,
    {
      roughness: 0.98,
      metalness: 0,
      clearcoat: 0,
      clearcoatRoughness: 1,
    },
  ],

  // REVESTIMENTOS

  [
    /porcelanato.*polido/,
    {
      roughness: 0.16,
      metalness: 0,
      clearcoat: 0.5,
      clearcoatRoughness: 0.12,
    },
  ],
  [
    /porcelanato.*acetinad/,
    {
      roughness: 0.53,
      metalness: 0,
      clearcoat: 0.09,
      clearcoatRoughness: 0.45,
    },
  ],
  [
    /porcelanato|ceramica|azulejo/,
    {
      roughness: 0.38,
      metalness: 0,
      clearcoat: 0.24,
      clearcoatRoughness: 0.24,
    },
  ],
  [
    /marmore|granito|quartzo/,
    {
      roughness: 0.22,
      metalness: 0,
      clearcoat: 0.45,
      clearcoatRoughness: 0.16,
    },
  ],
  [
    /pedra|ardosia/,
    {
      roughness: 0.91,
      metalness: 0,
      clearcoat: 0,
      clearcoatRoughness: 0.95,
    },
  ],

  // MADEIRAS E PAINÉIS

  [
    /madeira ripada|painel ripado/,
    {
      roughness: 0.72,
      metalness: 0,
      clearcoat: 0.04,
      clearcoatRoughness: 0.6,
    },
  ],
  [
    /madeira|mdf|freijo|carvalho|nogueira/,
    {
      roughness: 0.69,
      metalness: 0,
      clearcoat: 0.08,
      clearcoatRoughness: 0.5,
    },
  ],
  [
    /papel de parede|vinil/,
    {
      roughness: 0.87,
      metalness: 0,
      clearcoat: 0,
      clearcoatRoughness: 0.9,
    },
  ],

  // ACABAMENTOS GENÉRICOS

  [
    /fosco|fosca/,
    {
      roughness: 0.94,
      metalness: 0,
      clearcoat: 0,
      clearcoatRoughness: 1,
    },
  ],
  [
    /acetinad/,
    {
      roughness: 0.65,
      metalness: 0,
      clearcoat: 0.1,
      clearcoatRoughness: 0.55,
    },
  ],
];

/* =========================================
   PROFILE RESOLVER
========================================= */

function resolveProfile(
  material: string | undefined,
  profiles: ProfileRule[],
  fallback: PhysicalProfile,
): PhysicalProfile {
  const normalized = normalizeMaterial(material);

  // Resolve the substrate independently from its finish. In particular,
  // "MDF fosco" must not be classified as an unknown generic substrate.
  const substrate = normalized
    .replace(
      /\b(fosco|fosca|acetinado|acetinada|semibrilho|brilhante|brilho|polido|polida)\b/g,
      "",
    )
    .trim();
  const match = profiles.find(([pattern]) => pattern.test(substrate));
  const original = profiles.find(([pattern]) => pattern.test(normalized));
  const base = { ...(match?.[1] ?? original?.[1] ?? fallback) };
  // Metals and mirrors retain their metallic response even when matte.
  if (/espelho/.test(normalized)) return base;
  if (/fosco|fosca/.test(normalized)) {
    return {
      ...base,
      roughness: base.metalness > 0.5 ? 0.65 : 0.88,
      clearcoat: 0,
      clearcoatRoughness: 0.9,
    };
  }
  if (/acetinad/.test(normalized)) {
    return {
      ...base,
      roughness: 0.55,
      clearcoat: base.metalness > 0.5 ? 0 : 0.08,
      clearcoatRoughness: 0.5,
    };
  }
  if (/semibrilho/.test(normalized)) {
    return {
      ...base,
      roughness: 0.38,
      clearcoat: base.metalness > 0.5 ? 0 : 0.15,
      clearcoatRoughness: 0.3,
    };
  }
  if (/polid|brilhante|brilho/.test(normalized)) {
    return {
      ...base,
      roughness: base.metalness > 0.5 ? 0.13 : 0.23,
      clearcoat: base.metalness > 0.5 ? 0 : 0.3,
      clearcoatRoughness: 0.18,
    };
  }
  return base;
}

/* =========================================
   FURNITURE PROFILE
========================================= */

export function furnitureMaterialProfile(
  item: FurnitureInstance,
  color = item.color,
): MaterialProfile {
  const profile = resolveProfile(
    item.material,
    furnitureProfiles,
    DEFAULT_FURNITURE,
  );

  return {
    color,
    ...profile,
  };
}

/* =========================================
   WALL PROFILE
========================================= */

export function wallMaterialProfile(wall: Wall): MaterialProfile {
  const profile = resolveProfile(wall.material, wallProfiles, DEFAULT_WALL);

  return {
    color: wall.color,
    ...profile,
  };
}

/* =========================================
   ADVANCED PBR HINTS (opt-in by renderer)
========================================= */

export type MaterialTextureFamily =
  | "wood"
  | "fabric"
  | "leather"
  | "paint"
  | "plaster"
  | "concrete"
  | "brick"
  | "stone"
  | "ceramic"
  | "metal"
  | "glass"
  | "mirror"
  | "plastic"
  | "laminate"
  | "generic";

export type MaterialDetailProfile = {
  textureFamily: MaterialTextureFamily;
  normalScale: number;
  bumpScale: number;
  ior: number;
  transmission: number;
  sheen: number;
  sheenRoughness: number;
  envMapIntensity: number;
};

// Bump amplitudes are in scene units (metres); values are starting presets.
// This metadata does not load textures or change the existing material API.
export function materialDetailProfile(
  material?: string,
): MaterialDetailProfile {
  const name = normalizeMaterial(material);
  const defaults: MaterialDetailProfile = {
    textureFamily: "generic",
    normalScale: 0.3,
    bumpScale: 0.0005,
    ior: 1.5,
    transmission: 0,
    sheen: 0,
    sheenRoughness: 0.8,
    envMapIntensity: 1,
  };
  const detail = (
    textureFamily: MaterialTextureFamily,
    values: Partial<MaterialDetailProfile> = {},
  ) => ({ ...defaults, textureFamily, ...values });
  if (/espelho/.test(name))
    return detail("mirror", { normalScale: 0, bumpScale: 0 });
  if (/vidro/.test(name))
    return detail("glass", {
      normalScale: 0,
      bumpScale: 0,
      ior: 1.52,
      transmission: 1,
    });
  if (/metal|aco|inox|crom|aluminio/.test(name))
    return detail("metal", { normalScale: 0.15, bumpScale: 0.0001 });
  if (/veludo/.test(name))
    return detail("fabric", {
      normalScale: 0.35,
      bumpScale: 0.0004,
      sheen: 0.8,
      sheenRoughness: 0.65,
    });
  if (/tecido|linho|algodao|suede|boucle/.test(name))
    return detail("fabric", {
      normalScale: 0.6,
      bumpScale: 0.0006,
      sheen: 0.45,
    });
  if (/couro/.test(name))
    return detail("leather", {
      normalScale: 0.45,
      bumpScale: 0.0004,
      sheen: 0.1,
    });
  if (/mdf.*madeir|madeira|carvalho|freijo|nogueira|pinus/.test(name))
    return detail("wood", { normalScale: 0.35, bumpScale: 0.0005 });
  if (/mdf|laca/.test(name))
    return detail("laminate", { normalScale: 0.08, bumpScale: 0.0001 });
  if (/tijolo|alvenaria aparente/.test(name))
    return detail("brick", { normalScale: 0.8, bumpScale: 0.003 });
  if (/concreto|cimento/.test(name))
    return detail("concrete", { normalScale: 0.55, bumpScale: 0.001 });
  if (/marmore|granito|quartzo|pedra|ardosia/.test(name))
    return detail("stone", {
      normalScale: /polid/.test(name) ? 0.08 : 0.55,
      bumpScale: /polid/.test(name) ? 0.0001 : 0.001,
    });
  if (/porcelanato|ceramica|azulejo/.test(name))
    return detail("ceramic", { normalScale: 0.2, bumpScale: 0.0003 });
  if (/gesso|drywall|reboco|massa corrida/.test(name))
    return detail("plaster", { normalScale: 0.35, bumpScale: 0.0006 });
  if (/tinta|pintura|latex|esmalte/.test(name))
    return detail("paint", { normalScale: 0.15, bumpScale: 0.0002 });
  if (/plastico|pvc|acrilico/.test(name))
    return detail("plastic", { normalScale: 0.1, bumpScale: 0.0001 });
  return defaults;
}

/* =========================================
   PROFESSIONAL WALL FINISHES
========================================= */

export const WALL_FINISHES = [
  // TINTAS NEUTRAS

  {
    name: "Tinta fosca",
    material: "Tinta fosca",
    color: "#f1efe8",
  },
  {
    name: "Branco gelo",
    material: "Tinta acetinada",
    color: "#e9e7df",
  },
  {
    name: "Branco neve",
    material: "Tinta fosca",
    color: "#f5f5f2",
  },
  {
    name: "Off-white",
    material: "Tinta fosca",
    color: "#ece9e2",
  },
  {
    name: "Areia",
    material: "Tinta acetinada",
    color: "#cbbda6",
  },
  {
    name: "Bege natural",
    material: "Tinta fosca",
    color: "#d8cab7",
  },
  {
    name: "Cinza claro",
    material: "Tinta fosca",
    color: "#cdceca",
  },
  {
    name: "Cinza grafite",
    material: "Tinta fosca",
    color: "#444744",
  },

  // CORES CONTEMPORÂNEAS

  {
    name: "Verde sálvia",
    material: "Tinta fosca",
    color: "#9da99b",
  },
  {
    name: "Verde oliva",
    material: "Tinta fosca",
    color: "#747e63",
  },
  {
    name: "Azul acinzentado",
    material: "Tinta fosca",
    color: "#8799a0",
  },
  {
    name: "Azul petróleo",
    material: "Tinta acetinada",
    color: "#345763",
  },
  {
    name: "Terracota",
    material: "Tinta fosca",
    color: "#b97860",
  },
  {
    name: "Rosé",
    material: "Tinta fosca",
    color: "#cba9a4",
  },

  // GESSO E CONCRETO

  {
    name: "Gesso branco",
    material: "Gesso",
    color: "#eeece6",
  },
  {
    name: "Cimento queimado",
    material: "Cimento queimado",
    color: "#858986",
  },
  {
    name: "Cimento queimado claro",
    material: "Cimento queimado",
    color: "#b9b9b2",
  },
  {
    name: "Concreto aparente",
    material: "Concreto aparente",
    color: "#969994",
  },

  // MADEIRAS

  {
    name: "Madeira ripada",
    material: "Madeira ripada",
    color: "#9a6c45",
  },
  {
    name: "Carvalho natural",
    material: "Madeira carvalho",
    color: "#c4a178",
  },
  {
    name: "Freijó",
    material: "Madeira freijó",
    color: "#af8257",
  },
  {
    name: "Nogueira",
    material: "Madeira nogueira",
    color: "#76543c",
  },

  // REVESTIMENTOS

  {
    name: "Mármore claro",
    material: "Mármore polido",
    color: "#ddd9d0",
  },
  {
    name: "Mármore Carrara",
    material: "Mármore polido",
    color: "#e8e7e2",
  },
  {
    name: "Granito preto",
    material: "Granito polido",
    color: "#303231",
  },
  {
    name: "Porcelanato branco",
    material: "Porcelanato polido",
    color: "#e8e5df",
  },
  {
    name: "Porcelanato bege",
    material: "Porcelanato acetinado",
    color: "#cbbba4",
  },
  {
    name: "Porcelanato cinza",
    material: "Porcelanato acetinado",
    color: "#a6aaa7",
  },
  {
    name: "Cerâmica branca",
    material: "Cerâmica",
    color: "#f1efeb",
  },
  {
    name: "Tijolinho aparente",
    material: "Tijolo",
    color: "#ac6950",
  },
  {
    name: "Pedra natural",
    material: "Pedra natural",
    color: "#a9a298",
  },
  {
    name: "Papel de parede bege",
    material: "Papel de parede",
    color: "#d4c6b3",
  },
] as const;

/* =========================================
   FURNITURE MATERIAL CATALOG
========================================= */

export const FURNITURE_MATERIALS = [
  "Madeira clara",
  "Madeira média",
  "Madeira escura",
  "Madeira natural",
  "Freijó",
  "Carvalho",
  "Nogueira",
  "MDF branco",
  "MDF cinza",
  "MDF amadeirado",
  "MDF madeirado",
  "Laca branca",
  "Preto fosco",
  "Vidro",
  "Espelho",
  "Metal",
  "Aço inoxidável",
  "Tecido",
  "Tecido bege",
  "Tecido cinza",
  "Tecido caramelo",
  "Couro",
  "Couro claro",
  "Couro caramelo",
  "Laca",
  "Pinus",
  "MDF acetinado",
  "MDF fosco",
  "MDF brilhante",
  "Linho",
  "Veludo",
  "Suede",
  "Algodão",
  "Alumínio",
  "Metal cromado",
  "Plástico",
  "PVC",
  "Acrílico",
  "Mármore",
  "Granito",
  "Quartzo",
  "Porcelanato",
] as const;
