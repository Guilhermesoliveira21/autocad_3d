import type {
  FurnitureCategory,
  FurnitureDefinition,
  FurnitureKind,
  PlacementType,
} from "../../../types";

/* =========================================
   ATIVOS PROFISSIONAIS
========================================= */

export interface FurnitureAssets {
  model3D?: FurnitureDefinition["model3D"];
  image2D?: string;
  thumbnail?: FurnitureDefinition["thumbnail"];

  modelFormat?: FurnitureDefinition["modelFormat"];
  modelLicense?: FurnitureDefinition["modelLicense"];
  modelSource?: FurnitureDefinition["modelSource"];

  assetAuthor?: FurnitureDefinition["assetAuthor"];
  assetSourceUrl?: FurnitureDefinition["assetSourceUrl"];

  redistributable?: boolean;
  attributionRequired?: boolean;
}

/* =========================================
   ESTRUTURA DO CATÁLOGO
========================================= */

export type CatalogSpec = readonly [
  id: string,
  name: string,
  kind: FurnitureKind,
  width: number,
  depth: number,
  height: number,
  subcategory?: string,
  placementType?: PlacementType,
  assets?: FurnitureAssets,
];

/* =========================================
   PALETA DE MATERIAIS
========================================= */

const palette: Partial<Record<FurnitureKind, [string, string, string]>> = {
  sofa: ["#9d8977", "#d7c7b4", "Linho"],
  bed: ["#d9d2c5", "#a98d76", "Linho"],

  table: ["#9a7655", "#594334", "Madeira natural"],
  chair: ["#8d6b4e", "#c9b39c", "Madeira natural"],

  storage: ["#d8d0c1", "#84684f", "MDF amadeirado"],
  cabinet: ["#e5e0d5", "#9b795b", "MDF branco"],
  wardrobe: ["#ded8ca", "#9c8c78", "MDF branco"],

  tv: ["#202827", "#68736f", "Vidro"],
  electronics: ["#3d4544", "#8e9996", "Metal"],

  refrigerator: ["#d8dcdb", "#747e7c", "Aço inoxidável"],

  stove: ["#555e5c", "#bdc3c0", "Aço inoxidável"],

  appliance: ["#d6dbd9", "#7a8581", "Aço inoxidável"],

  sink: ["#ddd8ce", "#747b78", "Quartzo"],
  shelf: ["#a77e5a", "#5e4938", "Madeira natural"],

  light: ["#353e3c", "#e8d29a", "Metal"],
  rug: ["#b57f63", "#e5d1b8", "Algodão"],

  plant: ["#557b59", "#9b6847", "Natural"],
  decor: ["#b58a67", "#e0c9ad", "Cerâmica"],

  curtain: ["#d3c8b7", "#9f9485", "Linho"],
  mirror: ["#b9d0d2", "#4f5c58", "Vidro"],

  desk: ["#9b7453", "#4e4035", "MDF amadeirado"],

  washer: ["#e1e5e3", "#66706d", "Aço inoxidável"],

  sanitary: ["#f0efea", "#b9c7c5", "Cerâmica"],
};

/* =========================================
   MATERIAIS DISPONÍVEIS
========================================= */

const commonMaterials = [
  "Madeira clara",
  "Madeira média",
  "Madeira escura",
  "Freijó",
  "Carvalho",
  "Nogueira",

  "MDF branco",
  "MDF cinza",
  "MDF amadeirado",

  "Preto fosco",
  "Vidro",
  "Metal",
  "Aço inoxidável",

  "Tecido bege",
  "Tecido cinza",
  "Tecido caramelo",

  "Couro claro",
  "Couro caramelo",
];

/* =========================================
   IDENTIFICAÇÃO DO ESTILO
========================================= */

const inferStyle = (name: string) =>
  /industrial|metal/i.test(name)
    ? "Industrial"
    : /escandin/i.test(name)
      ? "Escandinavo"
      : /cláss|chester/i.test(name)
        ? "Clássico"
        : /rúst|madeira maciça/i.test(name)
          ? "Rústico"
          : /minimal/i.test(name)
            ? "Minimalista"
            : /orgân|curv/i.test(name)
              ? "Orgânico"
              : /premium|lux|mármore/i.test(name)
                ? "Luxuoso"
                : "Contemporâneo";

/* =========================================
   VARIAÇÕES GEOMÉTRICAS
========================================= */

const geometryVariant = (
  id: string,
  name: string,
  placement: PlacementType,
) => {
  const search = `${id} ${name}`.toLowerCase();

  return [
    placement,

    /round|redond/.test(search) && "round",

    /oval/.test(search) && "oval",

    /chaise|sofa-(l|u)/.test(id) && "sectional",

    /retract/.test(id) && "retractable",

    /bunk|beliche/.test(search) && "bunk",

    /crib|berço/.test(search) && "crib",

    /glass|vidro|mirror|espelh/.test(search) && "glass",

    /drawer|gaveta/.test(search) && "drawers",

    /sliding|correr/.test(search) && "sliding",

    /side|french/.test(id) && "split-doors",

    /inverse/.test(id) && "inverse",

    /cooktop/.test(id) && "cooktop",

    /double|dupl/.test(search) && "double",

    /empilh/.test(search) && "stacked",
  ]
    .filter(Boolean)
    .join(":");
};

/* =========================================
   RESOLUÇÃO DOS CAMINHOS DOS ATIVOS
========================================= */

const getAssetPath = (path: string) =>
  `${import.meta.env.BASE_URL}assets/${path}`;

export const getFurnitureAssetPaths = (id: string) => {
  const safeId = encodeURIComponent(id);

  return {
    image2D: getAssetPath(`furniture-2d/${safeId}.webp`),

    thumbnail: getAssetPath(`thumbnails/${safeId}.webp`),

    model3D: getAssetPath(`models/${safeId}.glb`),
  };
};

/* =========================================
   FORMATO DO MODELO
========================================= */

const resolveModelFormat = (
  model3D: string,
): FurnitureDefinition["modelFormat"] => {
  if (model3D.startsWith("procedural:")) {
    return "procedural";
  }

  if (/\.gltf(?:[?#]|$)/i.test(model3D)) {
    return "gltf";
  }

  return "glb";
};

/* =========================================
   ELEVAÇÃO PADRÃO
========================================= */

const resolveElevation = (placementType: PlacementType): number => {
  switch (placementType) {
    case "wall":
      return 1.2;

    case "ceiling":
      return 2.4;

    case "surface":
      return 0.9;

    default:
      return 0;
  }
};

/* =========================================
   FACTORY PRINCIPAL
========================================= */

export function makeCatalog(
  category: FurnitureCategory,
  specs: readonly CatalogSpec[],
): FurnitureDefinition[] {
  return specs.map(
    ([
      id,
      name,
      kind,
      width,
      depth,
      height,
      subcategory = category,
      placementType = "floor",
      assets,
    ]): FurnitureDefinition => {
      /* =====================================
         CORES E MATERIAIS
      ===================================== */

      const [color, secondaryColor, material] = palette[kind] ?? [
        "#b6aaa0",
        "#6c7773",
        "Madeira natural",
      ];

      /* =====================================
         ATIVOS DO MÓVEL
      ===================================== */

      const assetPaths = getFurnitureAssetPaths(id);

      const model3D = assets?.model3D ?? `procedural:${kind}`;

      const isProcedural = model3D.startsWith("procedural:");

      const modelFormat = assets?.modelFormat ?? resolveModelFormat(model3D);

      const image2D = assets?.image2D ?? assetPaths.image2D;

      const thumbnail =
        assets?.thumbnail ?? assets?.image2D ?? `procedural:${kind}:${id}`;

      /* =====================================
         LICENCIAMENTO
      ===================================== */

      const modelLicense =
        assets?.modelLicense ??
        (isProcedural
          ? "Modelo procedural próprio do ArqPlan Studio"
          : "Licença não verificada");

      const assetAuthor =
        assets?.assetAuthor ??
        (isProcedural ? "ArqPlan Studio" : "Autor não informado");

      const assetSourceUrl =
        assets?.assetSourceUrl ??
        (isProcedural ? "internal://procedural-catalog" : "");

      /* =====================================
         ASSINATURA GEOMÉTRICA
      ===================================== */

      const geometrySignature = [
        kind,
        `${width}x${depth}x${height}`,
        geometryVariant(id, name, placementType),
        model3D,
      ].join(":");

      /* =====================================
         DEFINIÇÃO FINAL
      ===================================== */

      return {
        // Identificação
        id,
        name,
        category,
        subcategory,
        kind,

        // Dimensões reais
        width,
        depth,
        height,

        defaultWidth: width,
        defaultDepth: depth,
        defaultHeight: height,

        defaultElevation: resolveElevation(placementType),

        // Aparência
        color,
        secondaryColor,
        defaultColor: color,
        material,

        // Posicionamento
        placementType,

        origin: placementType === "wall" ? "wall" : "center-floor",

        defaultRotation: 0,

        // Descrição
        description:
          `${name} residencial com dimensões reais ` +
          "e acabamento personalizável.",

        // Representação humanizada
        image2D,

        // Miniatura do catálogo
        thumbnail,

        // Representação técnica
        icon2D: kind,

        // Modelo tridimensional
        model3D,
        modelFormat,

        // Materiais disponíveis
        materials: [...new Set([material, ...commonMaterials])],

        // Propriedades editáveis
        customizableProperties: [
          "width",
          "depth",
          "height",
          "color",
          "secondaryColor",
          "material",
          "elevation",
        ],

        // Indexação e pesquisa
        tags: [
          ...new Set([
            category,
            subcategory,
            kind,

            ...(category === "Banheiro"
              ? ["privada", "sanitário", "louça"]
              : []),

            ...name.toLowerCase().split(/\s+/),
          ]),
        ],

        // Estilo arquitetônico
        style: inferStyle(name),

        // Origem e licença
        modelLicense,

        ...(assets?.modelSource !== undefined
          ? {
              modelSource: assets.modelSource,
            }
          : isProcedural
            ? {
                modelSource: "internal" as const,
              }
            : {}),

        assetAuthor,
        assetSourceUrl,

        redistributable: assets?.redistributable ?? isProcedural,

        attributionRequired: assets?.attributionRequired ?? !isProcedural,

        // Identificação da geometria
        geometrySignature,
      };
    },
  );
}
