import { getDefinition } from "@/features/furniture/catalog";
import type {
  FloorFinish,
  FurnitureInstance,
  Project,
  Room,
  Wall,
  WallOpening,
} from "@/types";
import type {
  ArchitecturalStyle,
  ProjectTemplate,
  TemplateAccess,
  TemplateCategory,
} from "../types/template.types";

const floor: FloorFinish = {
  materialId: "template-wood",
  name: "Madeira natural",
  color: "#d8c5a8",
  textureAssetId: null,
  tileWidth: 0.2,
  tileLength: 1.2,
  thickness: 0.012,
  finish: "Acetinado",
  groutColor: "#c3ad8e",
  groutWidth: 0.002,
  rotation: 0,
  pattern: "brick",
  brightness: 1,
  roughness: 0.55,
  pricePerSquareMeter: 0,
};
const now = "2026-12-08T12:00:00.000Z";
type Kind =
  | "living"
  | "kitchen"
  | "bed"
  | "bath"
  | "hall"
  | "laundry"
  | "balcony"
  | "garage"
  | "office"
  | "gourmet"
  | "storage"
  | "studio"
  | "reception"
  | "suite"
  | "suiteBath";
type Cell = [Kind, string, number, number, number, number];
type Layout = {
  id: string;
  name: string;
  category: string;
  style: ArchitecturalStyle;
  access: TemplateAccess;
  featured: boolean;
  cells: Cell[];
};
const layouts: Layout[] = [
  {
    id: "apartment-35",
    name: "Apartamento compacto",
    category: "Apartamentos",
    style: "Escandinavo",
    access: "free",
    featured: true,
    cells: [
      ["living", "Sala de estar e jantar", 0, 0, 3.7, 3.1],
      ["kitchen", "Cozinha", 3.7, 0, 2.3, 3.1],
      ["hall", "Circulação", 0, 3.1, 6, 1.1],
      ["bed", "Dormitório casal", 0, 4.2, 3.7, 2.5],
      ["bath", "Banheiro", 3.7, 4.2, 2.3, 2.5],
    ],
  },
  {
    id: "apartment-45",
    name: "Apartamento familiar compacto",
    category: "Apartamentos",
    style: "Moderno",
    access: "free",
    featured: true,
    cells: [
      ["living", "Sala de estar e jantar", 0, 0, 4.8, 3],
      ["kitchen", "Cozinha", 4.8, 0, 2.7, 3],
      ["hall", "Circulação", 0, 3, 7.5, 1.15],
      ["bed", "Dormitório casal", 0, 4.15, 3, 2.8],
      ["bed", "Dormitório 2", 3, 4.15, 2.7, 2.8],
      ["bath", "Banheiro", 5.7, 4.15, 1.8, 2.8],
    ],
  },
  {
    id: "apartment-60",
    name: "Apartamento com varanda",
    category: "Apartamentos",
    style: "Contemporâneo",
    access: "free",
    featured: false,
    cells: [
      ["balcony", "Varanda", 0, 0, 4.5, 1.5],
      ["living", "Sala de estar e jantar", 0, 1.5, 4.5, 3],
      ["kitchen", "Cozinha", 4.5, 1.5, 3.2, 3],
      ["hall", "Circulação", 0, 4.5, 7.7, 1.1],
      ["bed", "Dormitório casal", 0, 5.6, 3.1, 3.1],
      ["bed", "Dormitório 2", 3.1, 5.6, 2.8, 3.1],
      ["bath", "Banheiro", 5.9, 5.6, 1.8, 3.1],
    ],
  },
  {
    id: "apartment-75",
    name: "Apartamento com escritório",
    category: "Apartamentos",
    style: "Japandi",
    access: "premium",
    featured: false,
    cells: [
      ["living", "Sala de estar e jantar", 0, 0, 5.4, 3.4],
      ["kitchen", "Cozinha", 5.4, 0, 2.8, 3.4],
      ["hall", "Circulação", 0, 3.4, 8.2, 1.15],
      ["bed", "Dormitório casal", 0, 4.55, 3.2, 3.5],
      ["bed", "Dormitório 2", 3.2, 4.55, 2.7, 3.5],
      ["bath", "Banheiro", 5.9, 4.55, 2.3, 3.5],
      ["office", "Escritório", 0, 8.05, 3.2, 2.4],
      ["laundry", "Lavanderia", 3.2, 8.05, 2.1, 2.4],
    ],
  },
  {
    id: "apartment-90",
    name: "Apartamento três dormitórios",
    category: "Apartamentos",
    style: "Moderno",
    access: "premium",
    featured: false,
    cells: [
      ["living", "Sala de estar e jantar", 0, 0, 5.4, 3.7],
      ["kitchen", "Cozinha", 5.4, 0, 3.4, 3.7],
      ["laundry", "Lavanderia", 8.8, 0, 1.6, 3.7],
      ["hall", "Circulação", 0, 3.7, 10.4, 1.2],
      ["bed", "Dormitório casal", 0, 4.9, 3.2, 3.4],
      ["bed", "Dormitório 2", 3.2, 4.9, 2.8, 3.4],
      ["bed", "Dormitório 3", 6.0, 4.9, 2.7, 3.4],
      ["bath", "Banheiro", 8.7, 4.9, 1.7, 3.4],
    ],
  },
  {
    id: "apartment-120",
    name: "Apartamento amplo com varanda",
    category: "Apartamentos",
    style: "Luxuoso",
    access: "premium",
    featured: false,
    cells: [
      ["balcony", "Varanda", 0, 0, 6, 1.8],
      ["living", "Sala de estar e jantar", 0, 1.8, 6, 4.0],
      ["kitchen", "Cozinha", 6, 1.8, 3.5, 4.0],
      ["laundry", "Lavanderia", 9.5, 1.8, 2, 4.0],
      ["hall", "Circulação", 0, 5.8, 11.5, 1.3],
      ["bed", "Dormitório casal", 0, 7.1, 3.8, 3.7],
      ["bed", "Dormitório 2", 3.8, 7.1, 3, 3.7],
      ["bed", "Dormitório 3", 6.8, 7.1, 2.8, 3.7],
      ["bath", "Banheiro", 9.6, 7.1, 1.9, 3.7],
      ["office", "Escritório", 0, 10.8, 3.8, 2.2],
      ["bath", "Lavabo", 3.8, 10.8, 2, 2.2],
    ],
  },
  {
    id: "house-40",
    name: "Casa compacta",
    category: "Casas térreas",
    style: "Minimalista",
    access: "free",
    featured: false,
    cells: [
      ["living", "Sala de estar e jantar", 0, 0, 4, 3.5],
      ["kitchen", "Cozinha", 4, 0, 2, 3.5],
      ["hall", "Circulação", 0, 3.5, 6, 1],
      ["bed", "Dormitório casal", 0, 4.5, 4, 2.5],
      ["bath", "Banheiro", 4, 4.5, 2, 2.5],
    ],
  },
  {
    id: "house-60",
    name: "Casa popular dois quartos",
    category: "Casas térreas",
    style: "Moderno",
    access: "free",
    featured: false,
    cells: [
      ["living", "Sala de estar e jantar", 0, 0, 4.5, 3.5],
      ["kitchen", "Cozinha", 4.5, 0, 3, 3.5],
      ["hall", "Circulação", 0, 3.5, 7.5, 1.1],
      ["bed", "Dormitório casal", 0, 4.6, 3, 3.2],
      ["bed", "Dormitório 2", 3, 4.6, 2.8, 3.2],
      ["bath", "Banheiro", 5.8, 4.6, 1.7, 3.2],
    ],
  },
  {
    id: "house-80",
    name: "Casa com garagem individual",
    category: "Casas térreas",
    style: "Contemporâneo",
    access: "free",
    featured: false,
    cells: [
      ["garage", "Garagem", 0, 0, 3, 5.2],
      ["living", "Sala de estar e jantar", 0, 5.2, 4.8, 3.4],
      ["kitchen", "Cozinha", 4.8, 5.2, 3.2, 3.4],
      ["hall", "Circulação", 0, 8.6, 8, 1.1],
      ["bed", "Dormitório casal", 0, 9.7, 3.2, 3.2],
      ["bed", "Dormitório 2", 3.2, 9.7, 2.9, 3.2],
      ["bath", "Banheiro", 6.1, 9.7, 1.9, 3.2],
    ],
  },
  {
    id: "house-100",
    name: "Casa familiar três quartos",
    category: "Casas térreas",
    style: "Moderno",
    access: "premium",
    featured: false,
    cells: [
      ["garage", "Garagem", 0, 0, 3.2, 5.5],
      ["living", "Sala de estar e jantar", 0, 5.5, 5.4, 3.6],
      ["kitchen", "Cozinha", 5.4, 5.5, 3.3, 3.6],
      ["laundry", "Lavanderia", 8.7, 5.5, 1.6, 3.6],
      ["hall", "Circulação", 0, 9.1, 10.3, 1.2],
      ["bed", "Dormitório casal", 0, 10.3, 3.2, 3.3],
      ["bed", "Dormitório 2", 3.2, 10.3, 2.7, 3.3],
      ["bed", "Dormitório 3", 5.9, 10.3, 2.7, 3.3],
      ["bath", "Banheiro", 8.6, 10.3, 1.7, 3.3],
    ],
  },
  {
    id: "house-120",
    name: "Casa com ala gourmet",
    category: "Casas térreas",
    style: "Rústico",
    access: "premium",
    featured: false,
    cells: [
      ["garage", "Garagem", 0, 0, 5.5, 5.6],
      ["gourmet", "Área gourmet", 5.5, 0, 4.5, 5.6],
      ["living", "Sala de estar e jantar", 0, 5.6, 6, 3.6],
      ["kitchen", "Cozinha", 6, 5.6, 4, 3.6],
      ["hall", "Circulação", 0, 9.2, 10, 1.2],
      ["bed", "Dormitório casal", 0, 10.4, 3.4, 3.4],
      ["bed", "Dormitório 2", 3.4, 10.4, 2.8, 3.4],
      ["bath", "Banheiro", 6.2, 10.4, 1.8, 3.4],
      ["laundry", "Lavanderia", 8.0, 10.4, 2, 3.4],
    ],
  },
  {
    id: "house-150",
    name: "Casa ampla com área gourmet",
    category: "Casas térreas",
    style: "Contemporâneo",
    access: "premium",
    featured: false,
    cells: [
      ["garage", "Garagem", 0, 0, 5.6, 5.7],
      ["gourmet", "Área gourmet", 5.6, 0, 4.4, 5.7],
      ["living", "Sala de estar e jantar", 0, 5.7, 6.2, 4],
      ["kitchen", "Cozinha", 6.2, 5.7, 3.8, 4],
      ["hall", "Circulação", 0, 9.7, 10, 1.3],
      ["bed", "Dormitório casal", 0, 11.0, 3.4, 3.8],
      ["bed", "Dormitório 2", 3.4, 11.0, 3, 3.8],
      ["bed", "Dormitório 3", 6.4, 11.0, 2, 3.8],
      ["bath", "Banheiro", 8.4, 11.0, 1.6, 3.8],
      ["office", "Escritório", 0, 14.8, 3.4, 2.5],
      ["bath", "Banheiro social", 3.4, 14.8, 2.2, 2.5],
    ],
  },
  {
    id: "garage-1",
    name: "Garagem individual",
    category: "Garagens",
    style: "Minimalista",
    access: "free",
    featured: false,
    cells: [
      ["garage", "Garagem", 0, 0, 3.3, 5.5],
      ["storage", "Depósito", 0, 5.5, 3.3, 1.8],
    ],
  },
  {
    id: "garage-2",
    name: "Garagem dupla com oficina",
    category: "Garagens",
    style: "Industrial",
    access: "free",
    featured: false,
    cells: [
      ["garage", "Garagem", 0, 0, 6, 5.6],
      ["storage", "Depósito", 0, 5.6, 3, 2.1],
      ["office", "Escritório", 3, 5.6, 3, 2.1],
    ],
  },
  {
    id: "garage-3",
    name: "Garagem tripla",
    category: "Garagens",
    style: "Contemporâneo",
    access: "premium",
    featured: false,
    cells: [
      ["garage", "Garagem", 0, 0, 9, 6],
      ["storage", "Depósito", 0, 6, 4, 2],
      ["office", "Escritório", 4, 6, 3, 2],
      ["bath", "Banheiro", 7, 6, 2, 2],
    ],
  },
  {
    id: "studio-25",
    name: "Studio integrado",
    category: "Studios",
    style: "Minimalista",
    access: "free",
    featured: true,
    cells: [
      ["kitchen", "Cozinha", 0, 0, 2.7, 2.1],
      ["bath", "Banheiro", 2.7, 0, 1.8, 2.1],
      ["studio", "Estar e dormitório", 0, 2.1, 4.5, 3.5],
    ],
  },
  {
    id: "studio-35-industrial",
    name: "Loft industrial",
    category: "Studios",
    style: "Industrial",
    access: "premium",
    featured: false,
    cells: [
      ["kitchen", "Cozinha", 0, 0, 3.5, 2.5],
      ["bath", "Banheiro", 3.5, 0, 2, 2.5],
      ["studio", "Loft integrado", 0, 2.5, 5.5, 4],
    ],
  },
  {
    id: "leisure-gourmet",
    name: "Espaço gourmet",
    category: "Áreas de lazer",
    style: "Rústico",
    access: "free",
    featured: false,
    cells: [
      ["kitchen", "Cozinha", 0, 0, 3, 3.2],
      ["bath", "Banheiro", 3, 0, 2, 3.2],
      ["storage", "Depósito", 5, 0, 2, 3.2],
      ["gourmet", "Área gourmet", 0, 3.2, 7, 4.2],
    ],
  },
  {
    id: "leisure-pool",
    name: "Pavilhão gourmet com varanda",
    category: "Áreas de lazer",
    style: "Contemporâneo",
    access: "premium",
    featured: false,
    cells: [
      ["kitchen", "Cozinha", 0, 0, 3.5, 3],
      ["bath", "Banheiro", 3.5, 0, 2, 3],
      ["storage", "Depósito", 5.5, 0, 2.5, 3],
      ["gourmet", "Área gourmet", 0, 3, 5, 4.8],
      ["balcony", "Varanda", 5, 3, 3, 4.8],
    ],
  },
  {
    id: "office-compact",
    name: "Escritório com recepção",
    category: "Comerciais",
    style: "Moderno",
    access: "free",
    featured: false,
    cells: [
      ["reception", "Recepção", 0, 0, 3.5, 3],
      ["office", "Escritório", 3.5, 0, 3.5, 3],
      ["hall", "Circulação", 0, 3, 7, 1.2],
      ["office", "Estações de trabalho", 0, 4.2, 5, 3.5],
      ["bath", "Banheiro", 5, 4.2, 2, 3.5],
    ],
  },
];

const wall = (
  id: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): Wall => ({
  id,
  name: `Parede ${id}`,
  start: { x: x1, y: y1 },
  end: { x: x2, y: y2 },
  thickness: 0.15,
  height: 2.7,
  color: "#e5e2da",
  material: "Alvenaria",
});
const room = (
  id: string,
  name: string,
  x: number,
  y: number,
  width: number,
  length: number,
): Room => ({
  id,
  name,
  x,
  y,
  width,
  length,
  color: floor.color,
  floor: floor.name,
  floorFinish: structuredClone(floor),
});
const furniture = (
  id: string,
  definitionId: string,
  roomId: string,
  x: number,
  y: number,
  rotation = 0,
): FurnitureInstance | null => {
  const def = getDefinition(definitionId);
  return def
    ? {
        id,
        definitionId,
        roomId,
        name: def.name,
        category: def.category,
        x,
        y,
        width: def.defaultWidth,
        depth: def.defaultDepth,
        height: def.defaultHeight,
        elevation: def.defaultElevation,
        rotation,
        color: def.defaultColor,
        secondaryColor: def.secondaryColor,
        material: def.material,
        price: 0,
        notes: "",
        productUrl: "",
        locked: false,
        lockAspectRatio: true,
        flipX: false,
        flipY: false,
        zIndex: 1,
        placementType: def.placementType,
        parentId: null,
        texture: "",
        customProperties: {},
      }
    : null;
};
const door = (id: string, wallId: string, offset: number): WallOpening => ({
  id,
  definitionId: "door-white",
  wallId,
  kind: "door",
  name: "Porta branca",
  model: "Giro",
  width: 0.8,
  height: 2.1,
  depth: 0.15,
  offset,
  sillHeight: 0,
  material: "MDF",
  color: "#eeeae1",
  leaves: 1,
  price: 0,
  notes: "",
  openingType: "swing",
  openingSide: "right",
  openingDirection: "inside",
  openAngle: 90,
});
const windowItem = (
  id: string,
  wallId: string,
  offset: number,
): WallOpening => ({
  id,
  definitionId: "window-slide",
  wallId,
  kind: "window",
  name: "Janela de correr",
  model: "Deslizante",
  width: 1.2,
  height: 1.2,
  depth: 0.15,
  offset,
  sillHeight: 1,
  material: "Alumínio",
  color: "#b7d5da",
  leaves: 2,
  price: 0,
  notes: "",
  openingType: "sliding",
  glassType: "clear",
  transparency: 0.35,
});

// Atomic wall segments: shared edges are emitted once, including T junctions.
type Edge = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  owners: number[];
  id: string;
};
const round = (n: number) => Math.round(n * 1000) / 1000;
const lengthOf = (e: Edge) => Math.hypot(e.x2 - e.x1, e.y2 - e.y1);
function edgesFor(cells: Cell[]): Edge[] {
  const xs = [
    ...new Set(cells.flatMap((c) => [round(c[2]), round(c[2] + c[4])])),
  ].sort((a, b) => a - b);
  const ys = [
    ...new Set(cells.flatMap((c) => [round(c[3]), round(c[3] + c[5])])),
  ].sort((a, b) => a - b);
  const edges = new Map<string, Edge>();
  function edge(x1: number, y1: number, x2: number, y2: number, i: number) {
    const key = `${x1},${y1}:${x2},${y2}`;
    const current = edges.get(key);
    if (current) current.owners.push(i);
    else edges.set(key, { x1, y1, x2, y2, owners: [i], id: `w-${edges.size}` });
  }
  cells.forEach((c, i) => {
    const x = round(c[2]),
      y = round(c[3]),
      right = round(x + c[4]),
      bottom = round(y + c[5]);
    for (let j = 0; j < xs.length - 1; j++)
      if (xs[j] >= x && xs[j + 1] <= right) {
        edge(xs[j], y, xs[j + 1], y, i);
        edge(xs[j], bottom, xs[j + 1], bottom, i);
      }
    for (let j = 0; j < ys.length - 1; j++)
      if (ys[j] >= y && ys[j + 1] <= bottom) {
        edge(x, ys[j], x, ys[j + 1], i);
        edge(right, ys[j], right, ys[j + 1], i);
      }
  });
  // Merge consecutive collinear pieces with identical owners, except at a junction.
  const list = [...edges.values()];
  const degree = new Map<string, number>();
  for (const e of list)
    for (const k of [`${e.x1},${e.y1}`, `${e.x2},${e.y2}`])
      degree.set(k, (degree.get(k) ?? 0) + 1);
  let changed = true;
  while (changed) {
    changed = false;
    outer: for (let i = 0; i < list.length; i++)
      for (let j = 0; j < list.length; j++) {
        if (i === j) continue;
        const a = list[i],
          b = list[j];
        if (
          a.x2 !== b.x1 ||
          a.y2 !== b.y1 ||
          degree.get(`${a.x2},${a.y2}`) !== 2 ||
          a.owners.join(",") !== b.owners.join(",") ||
          (a.x1 === a.x2) !== (b.x1 === b.x2)
        )
          continue;
        a.x2 = b.x2;
        a.y2 = b.y2;
        list.splice(j, 1);
        changed = true;
        break outer;
      }
  }
  return list;
}
const wet = new Set<Kind>([
  "kitchen",
  "bath",
  "suiteBath",
  "laundry",
  "garage",
  "gourmet",
  "balcony",
  "storage",
]);
const porcelain: FloorFinish = {
  ...floor,
  materialId: "template-porcelain",
  name: "Porcelanato acetinado",
  color: "#d9d6ce",
  tileWidth: 0.6,
  tileLength: 0.6,
  pattern: "grid",
  groutColor: "#bdbbb4",
  roughness: 0.62,
};
const concrete: FloorFinish = {
  ...porcelain,
  materialId: "template-concrete",
  name: "Piso cimentício",
  color: "#b7b9b5",
  roughness: 0.9,
};
const furnitureSets: Partial<Record<Kind, string[][]>> = {
  living: [
    ["sofa-2", "ph-sofa_02"],
    ["dining-4"],
    ["chair"],
    ["chair"],
    ["coffee-table", "ph-modern_coffee_table_01"],
    ["ph-modern_wooden_cabinet"],
  ],
  kitchen: [["fridge-duplex"], ["base-cabinet"], ["sink"], ["cooktop-gas"]],
  bed: [["bed-double", "bed-single"], ["wardrobe-sliding"], ["nightstand"]],
  suite: [["bed-double"], ["wardrobe-sliding"], ["nightstand"]],
  bath: [
    ["toilet", "bath-vaso-sanitario-com-caixa-acoplada"],
    ["bath-cuba-de-apoio", "sink"],
  ],
  suiteBath: [["toilet"], ["bath-cuba-de-apoio"]],
  laundry: [
    ["laundry-maquina-de-lavar-com-abertura-frontal"],
    ["base-cabinet"],
  ],
  studio: [
    ["bed-double", "sofa-bed"],
    ["wardrobe-sliding"],
    ["sofa-2"],
    ["desk"],
    ["chair"],
  ],
  office: [
    ["desk", "ph-metal_office_desk"],
    ["office-chair", "chair"],
    ["ph-shelf_01"],
  ],
  reception: [["sofa-2"], ["desk"], ["chair"]],
  gourmet: [["dining-4"], ["chair"], ["chair"], ["base-cabinet"], ["sink"]],
  balcony: [["ph-outdoor_table_chair_set_01"], ["plant"]],
  storage: [["ph-shelf_01"]],
};
function buildProject(layout: Layout): Project {
  const { cells } = layout;
  const edges = edgesFor(cells);
  const rooms = cells.map((c, i) => {
    const finish =
      c[0] === "garage" || c[0] === "storage"
        ? concrete
        : wet.has(c[0])
          ? porcelain
          : floor;
    return {
      ...room(`r-${i}`, c[1], c[2], c[3], c[4], c[5]),
      floor: finish.name,
      color: finish.color,
      floorFinish: structuredClone(finish),
    };
  });
  const walls = edges.map((e) => ({
    ...wall(e.id, e.x1, e.y1, e.x2, e.y2),
    thickness: e.owners.length === 1 ? 0.15 : 0.12,
  }));
  const openings: WallOpening[] = [];
  const used = new Set<string>();
  const exterior = edges.filter(
    (e) => e.owners.length === 1 && lengthOf(e) >= 1.05,
  );
  const rootCandidates = [
    "garage",
    "living",
    "studio",
    "reception",
    "gourmet",
    "hall",
  ];
  const entry = exterior.slice().sort((a, b) => {
    const rank = (e: Edge) => {
      const i = rootCandidates.indexOf(cells[e.owners[0]][0]);
      return i < 0 ? 99 : i;
    };
    const front = (e: Edge) =>
      cells[e.owners[0]][0] === "garage" &&
      e.y1 === e.y2 &&
      e.y1 === cells[e.owners[0]][3]
        ? 0
        : 1;
    return (
      rank(a) - rank(b) || front(a) - front(b) || lengthOf(b) - lengthOf(a)
    );
  })[0];
  if (!entry) throw new Error(`No entry: ${layout.id}`);
  function addDoor(e: Edge, garage = false) {
    const width = garage
      ? Math.min(
          lengthOf(e) - 0.3,
          cells[e.owners[0]][4] >= 8
            ? 7.5
            : cells[e.owners[0]][4] >= 5.5
              ? 4.8
              : 2.5,
        )
      : Math.min(0.8, lengthOf(e) - 0.24);
    openings.push({
      ...door(`o-${openings.length}`, e.id, 0.5),
      width,
      depth: e.owners.length === 1 ? 0.15 : 0.12,
      ...(garage ? { name: "Portão (abertura conceitual)", height: 2.3 } : {}),
    });
    used.add(e.id);
  }
  addDoor(entry, cells[entry.owners[0]][0] === "garage");
  // Connect each room via the widest suitable edge, preferring social/circulation zones.
  const reached = new Set<number>(entry.owners);
  const rank = (i: number) =>
    [
      "hall",
      "living",
      "studio",
      "reception",
      "gourmet",
      "garage",
      "kitchen",
      "balcony",
      "office",
      "laundry",
      "storage",
      "bed",
      "suite",
      "bath",
      "suiteBath",
    ].indexOf(cells[i][0]);
  while (reached.size < cells.length) {
    const candidates = edges.filter(
      (e) =>
        e.owners.length === 2 &&
        lengthOf(e) >= 1.02 &&
        e.owners.filter((i) => reached.has(i)).length === 1,
    );
    candidates.sort(
      (a, b) =>
        rank(a.owners.find((i) => reached.has(i))!) -
          rank(b.owners.find((i) => reached.has(i))!) ||
        lengthOf(b) - lengthOf(a),
    );
    const e = candidates[0];
    if (!e) throw new Error(`Disconnected room: ${layout.id}`);
    addDoor(e);
    e.owners.forEach((i) => reached.add(i));
  }
  cells.forEach((c, i) => {
    if (c[0] === "hall" || c[0] === "garage" || c[0] === "storage") return;
    const e = exterior
      .filter((e) => e.owners[0] === i && !used.has(e.id))
      .sort((a, b) => lengthOf(b) - lengthOf(a))[0];
    if (!e) return;
    const bath = c[0] === "bath" || c[0] === "suiteBath";
    openings.push({
      ...windowItem(`o-${openings.length}`, e.id, 0.5),
      width: Math.min(bath ? 0.65 : 1.5, lengthOf(e) - 0.24),
      height: bath ? 0.6 : 1.2,
      sillHeight: bath ? 1.5 : 1,
    });
  });
  const placed: FurnitureInstance[] = [];
  const doorZones = edges
    .filter((e) => used.has(e.id))
    .map((e) => ({
      owners: e.owners,
      x: (e.x1 + e.x2) / 2,
      y: (e.y1 + e.y2) / 2,
    }));
  // Fit actual catalog dimensions, without scaling furniture just to force placement.
  cells.forEach((c, i) => {
    const [kind, , x, y, w, h] = c;
    for (const alternatives of furnitureSets[kind] ?? []) {
      const id = alternatives.find((id) => getDefinition(id));
      if (!id) continue;
      const item = furniture(`f-${placed.length}`, id, `r-${i}`, 0, 0);
      if (!item || item.width <= 0 || item.depth <= 0) continue;
      const candidates: {
        x: number;
        y: number;
        rotation: number;
        score: number;
      }[] = [];
      for (const rotation of [0, 90]) {
        const fw = rotation === 0 ? item.width : item.depth,
          fd = rotation === 0 ? item.depth : item.width;
        for (
          let px = x + 0.15 + fw / 2;
          px <= x + w - 0.15 - fw / 2 + 1e-6;
          px += 0.2
        )
          for (
            let py = y + 0.15 + fd / 2;
            py <= y + h - 0.15 - fd / 2 + 1e-6;
            py += 0.2
          ) {
            if (
              doorZones.some(
                (z) =>
                  z.owners.includes(i) &&
                  Math.abs(px - z.x) < fw / 2 + 0.85 &&
                  Math.abs(py - z.y) < fd / 2 + 0.85,
              )
            )
              continue;
            if (
              placed.some(
                (p) =>
                  p.roomId === item.roomId &&
                  Math.abs(px - p.x) <
                    fw / 2 +
                      (p.rotation === 0 ? p.width : p.depth) / 2 +
                      0.12 &&
                  Math.abs(py - p.y) <
                    fd / 2 + (p.rotation === 0 ? p.depth : p.width) / 2 + 0.12,
              )
            )
              continue;
            const score = Math.min(
              px - fw / 2 - x,
              x + w - px - fw / 2,
              py - fd / 2 - y,
              y + h - py - fd / 2,
            );
            candidates.push({ x: round(px), y: round(py), rotation, score });
          }
      }
      candidates.sort((a, b) => a.score - b.score || a.y - b.y || a.x - b.x);
      const best = candidates[0];
      if (best)
        placed.push({
          ...item,
          x: best.x,
          y: best.y,
          rotation: best.rotation,
          zIndex: placed.length,
        });
    }
  });
  const area = round(cells.reduce((sum, c) => sum + c[4] * c[5], 0));
  const name = `${layout.name} — ${area.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} m²`;
  return {
    id: `project-pro-${layout.id}`,
    name,
    createdAt: now,
    updatedAt: now,
    walls,
    rooms,
    furniture: placed,
    openings,
    measurements: [],
    electricalPoints: [],
    electricalCircuits: [],
    electricalPaths: [],
  };
}
export const BUILT_IN_TEMPLATES: ProjectTemplate[] = layouts.map((layout) => {
  const project = buildProject(layout);
  const area = round(
    project.rooms.reduce((sum, r) => sum + r.width * r.length, 0),
  );
  return {
    id: `pro-${layout.id}`,
    name: project.name,
    description:
      layout.cells.map((c) => c[1]).join(" · ") +
      ". Modelo conceitual editável.",
    category: layout.category as TemplateCategory,
    area,
    bedrooms: layout.cells.filter((c) => c[0] === "bed" || c[0] === "suite")
      .length,
    bathrooms: layout.cells.filter(
      (c) => c[0] === "bath" || c[0] === "suiteBath",
    ).length,
    style: layout.style,
    access: layout.access,
    floors: 1,
    furnished: project.furniture.length > 0,
    author: "ArqPlan Studio",
    license: "Uso em projetos pessoais e profissionais",
    publicationStatus: "published",
    publishedAt: now,
    featured: layout.featured,
    project,
  };
});
