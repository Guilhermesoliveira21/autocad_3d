import { makeCatalog, type CatalogSpec, type FurnitureAssets } from "./factory";

import { polyHavenCatalog } from "./polyhaven";

/* =========================================
   ATIVOS PROFISSIONAIS
========================================= */

function professionalAsset(sourceId: string): FurnitureAssets | undefined {
  const definition = polyHavenCatalog.find(
    (item) => item.id === `ph-${sourceId.toLowerCase()}`,
  );

  if (!definition) {
    return undefined;
  }

  return {
    model3D: definition.model3D,
    modelFormat: definition.modelFormat,

    thumbnail: definition.thumbnail,

    image2D: definition.image2D ?? `/assets/furniture-2d/${definition.id}.webp`,

    modelLicense: definition.modelLicense,
    modelSource: definition.modelSource,

    assetAuthor: definition.assetAuthor,
    assetSourceUrl: definition.assetSourceUrl,

    redistributable: definition.redistributable,

    attributionRequired: definition.attributionRequired,
  };
}

/* =========================================
   CATÁLOGO DE MÓVEIS DA SALA
========================================= */

const items = [
  /* =======================================
     SOFÁS
  ======================================= */

  [
    "sofa-2",
    "Sofá de dois lugares",
    "sofa",
    1.65,
    0.88,
    0.82,
    "Sofás",
    "floor",
    professionalAsset("Sofa_01"),
  ],

  [
    "sofa-3",
    "Sofá de três lugares",
    "sofa",
    2.2,
    0.9,
    0.85,
    "Sofás",
    "floor",
    professionalAsset("sofa_02"),
  ],

  [
    "sofa-4",
    "Sofá de quatro lugares",
    "sofa",
    2.8,
    0.95,
    0.86,
    "Sofás",
    "floor",
    professionalAsset("sofa_03"),
  ],

  ["sofa-retractable", "Sofá retrátil", "sofa", 2.3, 1.1, 0.95, "Sofás"],

  ["sofa-recliner", "Sofá reclinável", "sofa", 2.2, 1, 0.98, "Sofás"],

  ["sofa-l", "Sofá em L", "sofa", 2.7, 1.8, 0.86, "Sofás"],

  ["sofa-u", "Sofá em U", "sofa", 3.2, 2.1, 0.88, "Sofás"],

  ["sofa-chaise", "Sofá com chaise", "sofa", 2.55, 1.55, 0.86, "Sofás"],

  ["sofa-bed", "Sofá-cama", "sofa", 2.05, 0.95, 0.84, "Sofás"],

  /* =======================================
     POLTRONAS
  ======================================= */

  [
    "armchair",
    "Poltrona",
    "sofa",
    0.82,
    0.82,
    0.88,
    "Poltronas",
    "floor",
    professionalAsset("modern_arm_chair_01"),
  ],

  [
    "armchair-recliner",
    "Poltrona reclinável",
    "sofa",
    0.92,
    1,
    0.98,
    "Poltronas",
  ],

  ["pouf-round", "Puff redondo", "chair", 0.55, 0.55, 0.42, "Poltronas"],

  ["pouf-square", "Puff quadrado", "chair", 0.55, 0.55, 0.42, "Poltronas"],

  /* =======================================
     RACKS
  ======================================= */

  [
    "rack-floating",
    "Rack suspenso",
    "storage",
    1.8,
    0.38,
    0.4,
    "Racks",
    "wall",
  ],

  [
    "tv-rack",
    "Rack com pés",
    "storage",
    1.8,
    0.42,
    0.55,
    "Racks",
    "floor",
    professionalAsset("modern_wooden_cabinet"),
  ],

  ["rack-drawers", "Rack com gavetas", "storage", 2, 0.45, 0.58, "Racks"],

  ["rack-doors", "Rack com portas", "storage", 2, 0.45, 0.62, "Racks"],

  /* =======================================
     PAINÉIS
  ======================================= */

  ["tv-panel", "Painel de TV", "storage", 1.8, 0.08, 1.5, "TV", "wall"],

  [
    "tv-panel-slatted",
    "Painel ripado para TV",
    "storage",
    2.2,
    0.1,
    1.8,
    "TV",
    "wall",
  ],

  ["home-theater", "Home theater", "electronics", 1.3, 0.35, 0.22, "Áudio"],

  /* =======================================
     ESTANTES E ARMAZENAMENTO
  ======================================= */

  [
    "bookcase-living",
    "Estante",
    "shelf",
    1.2,
    0.35,
    2,
    "Armazenamento",
    "floor",
    professionalAsset("Shelf_01"),
  ],

  ["sideboard-living", "Aparador", "storage", 1.5, 0.4, 0.82, "Armazenamento"],

  /* =======================================
     MESAS
  ======================================= */

  [
    "coffee-table-round",
    "Mesa de centro redonda",
    "table",
    0.9,
    0.9,
    0.42,
    "Mesas",
    "floor",
    professionalAsset("coffee_table_round_01"),
  ],

  [
    "coffee-table",
    "Mesa de centro retangular",
    "table",
    1.1,
    0.6,
    0.42,
    "Mesas",
    "floor",
    professionalAsset("modern_coffee_table_01"),
  ],

  ["side-table", "Mesa lateral", "table", 0.5, 0.5, 0.55, "Mesas"],

  /* =======================================
     TELEVISÕES
  ======================================= */

  ["tv-32", "Televisão de 32 polegadas", "tv", 0.73, 0.08, 0.46, "TV", "wall"],

  ["tv-43", "Televisão de 43 polegadas", "tv", 0.97, 0.08, 0.61, "TV", "wall"],

  ["tv-50", "Televisão de 50 polegadas", "tv", 1.12, 0.08, 0.7, "TV", "wall"],

  ["tv-55", "Televisão de 55 polegadas", "tv", 1.23, 0.08, 0.77, "TV", "wall"],

  ["tv-65", "Televisão de 65 polegadas", "tv", 1.45, 0.08, 0.9, "TV", "wall"],

  ["tv-75", "Televisão de 75 polegadas", "tv", 1.67, 0.09, 1.03, "TV", "wall"],

  /* =======================================
     ÁUDIO
  ======================================= */

  ["soundbar", "Soundbar", "electronics", 0.9, 0.11, 0.08, "Áudio", "surface"],

  ["speaker", "Caixa de som", "electronics", 0.24, 0.24, 0.45, "Áudio"],

  /* =======================================
     TÊXTEIS
  ======================================= */

  ["rug", "Tapete", "rug", 1.6, 2.3, 0.02, "Têxteis"],

  ["curtain-living", "Cortina", "curtain", 2.2, 0.08, 2.4, "Têxteis", "wall"],

  /* =======================================
     ILUMINAÇÃO
  ======================================= */

  ["floor-lamp", "Luminária de chão", "light", 0.42, 0.42, 1.65, "Iluminação"],

  /* =======================================
     CLIMATIZAÇÃO
  ======================================= */

  ["fan-column", "Ventilador", "appliance", 0.45, 0.45, 1.25, "Climatização"],

  [
    "ac-living",
    "Ar-condicionado",
    "appliance",
    0.9,
    0.22,
    0.3,
    "Climatização",
    "wall",
  ],
] as const satisfies readonly CatalogSpec[];

/* =========================================
   EXPORTAÇÃO
========================================= */

export const livingRoomCatalog = makeCatalog("Sala", items);
