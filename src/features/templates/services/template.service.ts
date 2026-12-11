import { shapeArea } from "../../geometry/roomShape";
import type { Project } from "@/types";

import type {
  ProjectTemplate,
  SaveTemplateInput,
  TemplateImportMode,
} from "../types/template.types";

/* =========================================
   HELPERS
========================================= */

const uid = () => crypto.randomUUID();

const remap = (
  ids: Map<string, string>,
  id: string | null | undefined,
): string | null => {
  return id ? (ids.get(id) ?? null) : null;
};

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const validDimension = (value: number) => Number.isFinite(value) && value > 0;

/* =========================================
   PROJECT AREA
========================================= */

export function calculateProjectArea(project: Project): number {
  const area = (project.rooms ?? []).reduce((sum, room) => {
    if (!validDimension(room.width) || !validDimension(room.length)) {
      return sum;
    }

    return sum + shapeArea(room);
  }, 0);

  return area;
}

/* =========================================
   PROJECT STATISTICS
========================================= */

export function calculateProjectStatistics(project: Project) {
  const rooms = project.rooms ?? [];
  const furniture = project.furniture ?? [];
  const openings = project.openings ?? [];

  const countRooms = (pattern: RegExp) =>
    rooms.filter((room) => pattern.test(normalize(room.name))).length;

  return {
    area: calculateProjectArea(project),

    bedrooms: countRooms(/dormitorio|quarto|suite/),

    bathrooms: countRooms(/banheiro|lavabo/),

    suites: countRooms(/^suite\b/),

    rooms: rooms.length,

    walls: (project.walls ?? []).length,

    furniture: furniture.length,

    doors: openings.filter((item) => item.kind === "door").length,

    windows: openings.filter((item) => item.kind === "window").length,

    furnished: furniture.length > 0,

    hasBalcony: countRooms(/varanda|terraco/) > 0,

    hasGarden: countRooms(/jardim/) > 0,

    hasPool: countRooms(/piscina/) > 0,

    hasGourmetArea: countRooms(/gourmet|churrasqueira/) > 0,
  };
}

/* =========================================
   VALIDATION TYPES
========================================= */

export type TemplateValidationResult = {
  valid: boolean;
  errors: string[];
  warnings: string[];
};

/* =========================================
   PROJECT VALIDATION
========================================= */

export function validateTemplateProject(
  project: Project,
): TemplateValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const walls = project.walls ?? [];
  const rooms = project.rooms ?? [];
  const furniture = project.furniture ?? [];
  const openings = project.openings ?? [];

  const electricalPoints = project.electricalPoints ?? [];

  const electricalCircuits = project.electricalCircuits ?? [];

  const electricalPaths = project.electricalPaths ?? [];

  const wallMap = new Map(walls.map((wall) => [wall.id, wall]));

  const roomIds = new Set(rooms.map((item) => item.id));

  const furnitureIds = new Set(furniture.map((item) => item.id));

  const circuitIds = new Set(electricalCircuits.map((item) => item.id));

  const electricalPointIds = new Set(electricalPoints.map((item) => item.id));

  const allEntities = [
    ...walls,
    ...rooms,
    ...furniture,
    ...openings,
    ...(project.measurements ?? []),
    ...electricalPoints,
    ...electricalCircuits,
    ...electricalPaths,
  ];

  const usedIds = new Set<string>();

  for (const item of allEntities) {
    if (!item.id) {
      errors.push("Elemento sem identificador.");
      continue;
    }

    if (usedIds.has(item.id)) {
      errors.push(`Identificador duplicado: ${item.id}`);
    }

    usedIds.add(item.id);
  }

  /* WALLS */

  for (const wall of walls) {
    const length = Math.hypot(
      wall.end.x - wall.start.x,
      wall.end.y - wall.start.y,
    );

    if (!validDimension(length) || length < 0.001) {
      errors.push(`Parede com comprimento inválido: ${wall.id}`);
    }

    if (!validDimension(wall.height) || !validDimension(wall.thickness)) {
      errors.push(`Dimensões inválidas na parede: ${wall.id}`);
    }
  }

  /* ROOMS */

  for (const room of rooms) {
    if (
      !validDimension(room.width) ||
      !validDimension(room.length) ||
      !Number.isFinite(room.x) ||
      !Number.isFinite(room.y)
    ) {
      errors.push(`Dimensões inválidas no ambiente: ${room.name}`);
    }
  }

  /* OPENINGS */

  for (const opening of openings) {
    const wall = wallMap.get(opening.wallId);

    if (!wall) {
      errors.push(`Abertura sem parede válida: ${opening.id}`);

      continue;
    }

    const wallLength = Math.hypot(
      wall.end.x - wall.start.x,
      wall.end.y - wall.start.y,
    );

    if (!validDimension(opening.width) || !validDimension(opening.height)) {
      errors.push(`Dimensões inválidas na abertura: ${opening.id}`);

      continue;
    }

    if (
      !Number.isFinite(opening.offset) ||
      opening.offset < 0 ||
      opening.offset > 1
    ) {
      errors.push(`Posição inválida na abertura: ${opening.id}`);

      continue;
    }

    const center = opening.offset * wallLength;

    const start = center - opening.width / 2;

    const end = center + opening.width / 2;

    if (start < -0.001 || end > wallLength + 0.001) {
      errors.push(`Abertura ultrapassa a parede: ${opening.id}`);
    }

    if (
      !Number.isFinite(opening.sillHeight) ||
      opening.sillHeight < 0 ||
      opening.sillHeight + opening.height > wall.height + 0.001
    ) {
      errors.push(`Altura inválida da abertura: ${opening.id}`);
    }
  }

  /* FURNITURE */

  for (const item of furniture) {
    if (item.roomId && !roomIds.has(item.roomId)) {
      errors.push(`Móvel com ambiente inexistente: ${item.name}`);
    }

    if (item.parentId && !furnitureIds.has(item.parentId)) {
      errors.push(`Referência de móvel inválida: ${item.name}`);
    }

    if (item.parentId === item.id) {
      errors.push(`Móvel vinculado a si mesmo: ${item.name}`);
    }

    if (
      !validDimension(item.width) ||
      !validDimension(item.depth) ||
      !validDimension(item.height) ||
      !Number.isFinite(item.x) ||
      !Number.isFinite(item.y)
    ) {
      errors.push(`Dimensões ou posição inválidas: ${item.name}`);
    }
  }

  /* ELECTRICAL POINTS */

  for (const point of electricalPoints) {
    if (!wallMap.has(point.wallId)) {
      errors.push(`Ponto elétrico sem parede: ${point.id}`);
    }

    if (point.roomId && !roomIds.has(point.roomId)) {
      errors.push(`Ambiente elétrico inválido: ${point.id}`);
    }

    if (point.circuitId && !circuitIds.has(point.circuitId)) {
      errors.push(`Circuito inexistente: ${point.id}`);
    }

    for (const lightId of point.linkedLightIds ?? []) {
      if (!electricalPointIds.has(lightId)) {
        errors.push(`Iluminação vinculada inexistente: ${lightId}`);
      }
    }
  }

  /* ELECTRICAL PATHS */

  for (const path of electricalPaths) {
    if (path.circuitId && !circuitIds.has(path.circuitId)) {
      errors.push(`Caminho elétrico inválido: ${path.id}`);
    }
  }

  if (walls.length === 0) {
    warnings.push("O projeto não possui paredes.");
  }

  if (rooms.length === 0) {
    warnings.push("O projeto não possui ambientes cadastrados.");
  }

  if (calculateProjectArea(project) <= 0) {
    warnings.push("A área calculada do projeto é zero.");
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/* =========================================
   REFERENCE VALIDATION
========================================= */

export function validateProjectReferences(project: Project): boolean {
  return validateTemplateProject(project).valid;
}

/* =========================================
   PERSONAL TEMPLATE
========================================= */

export function createPersonalTemplate(
  project: Project,
  input: SaveTemplateInput,
): ProjectTemplate {
  const copy = structuredClone(project);

  const timestamp = new Date().toISOString();

  if (!input.includeFurniture) {
    copy.furniture = [];
  }

  if (!input.includeFinishes) {
    copy.rooms = copy.rooms.map((room) => ({
      ...room,
      floor: "Padrão",
      color: "#dce8e5",
      floorFinish: null,
    }));
  }

  if (!input.includeInstallations) {
    copy.electricalPoints = [];
    copy.electricalCircuits = [];
    copy.electricalPaths = [];
  }

  copy.id = uid();

  copy.name = input.name.trim() || project.name;

  copy.createdAt = timestamp;
  copy.updatedAt = timestamp;

  const statistics = calculateProjectStatistics(copy);

  return {
    id: uid(),

    name: copy.name,

    description: input.description.trim(),

    category: input.category,

    style: input.style,

    access: "personal",

    featured: false,

    bedrooms: statistics.bedrooms,

    bathrooms: statistics.bathrooms,

    suites: statistics.suites,

    floors: 1,

    furnished: statistics.furnished,

    area: statistics.area,

    hasBalcony: statistics.hasBalcony,

    hasGarden: statistics.hasGarden,

    hasPool: statistics.hasPool,

    hasGourmetArea: statistics.hasGourmetArea,

    author: "Você",

    license:
      input.visibility === "private"
        ? "Uso privado"
        : "Compartilhável por link",

    publicationStatus: "draft",

    publishedAt: timestamp,

    project: copy,

    personal: true,
  };
}

/* =========================================
   IMPORT TEMPLATE
========================================= */

export function createProjectFromTemplate(
  template: ProjectTemplate,
  name: string,
  mode: TemplateImportMode,
): Project {
  const source = structuredClone(template.project);

  const timestamp = new Date().toISOString();

  const ids = new Map<string, string>();

  const entities = [
    ...(source.areas ?? []),
    ...(source.walls ?? []),
    ...(source.rooms ?? []),
    ...(source.furniture ?? []),
    ...(source.openings ?? []),
    ...(source.measurements ?? []),
    ...(source.electricalPoints ?? []),
    ...(source.electricalCircuits ?? []),
    ...(source.electricalPaths ?? []),
  ];

  for (const entity of entities) {
    if (!entity.id || ids.has(entity.id)) {
      throw new Error(`Identificador inválido ou duplicado: ${entity.id}`);
    }

    ids.set(entity.id, uid());
  }

  /* IMPORT CONFIGURATION */

  const includeFurniture = [
    "complete",
    "structure-furniture",
    "without-decoration",
    "without-installations",
  ].includes(mode);

  const includeFinishes = [
    "complete",
    "structure-finishes",
    "without-decoration",
    "without-installations",
  ].includes(mode);

  const includeInstallations = ![
    "structure",
    "structure-furniture",
    "structure-finishes",
    "without-installations",
  ].includes(mode);

  /* FURNITURE */

  const furnitureSource = includeFurniture
    ? (source.furniture ?? []).filter(
        (item) =>
          mode !== "without-decoration" ||
          !["decoracao", "iluminacao"].includes(normalize(item.category)),
      )
    : [];

  const includedFurnitureIds = new Set(furnitureSource.map((item) => item.id));

  /* ROOMS */

  const rooms = (source.rooms ?? []).map((room) => ({
    ...room,

    id: remap(ids, room.id)!,

    ...(includeFinishes
      ? {}
      : {
          floor: "Padrão",
          color: "#dce8e5",
          floorFinish: null,
        }),
  }));

  /* CREATE PROJECT */

  const project: Project = {
    ...source,

    id: uid(),

    name: name.trim() || template.name,

    createdAt: timestamp,

    updatedAt: timestamp,

    areas: (source.areas ?? []).map(a=>({...a,id:remap(ids,a.id)!})),
    walls: (source.walls ?? []).map((wall) => ({
      ...wall,
      id: remap(ids, wall.id)!,
    })),

    rooms,

    furniture: furnitureSource.map((item) => ({
      ...item,

      id: remap(ids, item.id)!,

      roomId: remap(ids, item.roomId),

      parentId:
        item.parentId && includedFurnitureIds.has(item.parentId)
          ? remap(ids, item.parentId)
          : null,
    })),

    openings: (source.openings ?? []).map((item) => ({
      ...item,

      id: remap(ids, item.id)!,

      wallId: remap(ids, item.wallId)!,
    })),

    measurements: (source.measurements ?? []).map((item) => ({
      ...item,

      id: remap(ids, item.id)!,
    })),

    electricalPoints: includeInstallations
      ? (source.electricalPoints ?? []).map((item) => ({
          ...item,

          id: remap(ids, item.id)!,

          wallId: remap(ids, item.wallId)!,

          roomId: remap(ids, item.roomId),

          circuitId: remap(ids, item.circuitId),

          linkedLightIds: (item.linkedLightIds ?? [])
            .map((id) => remap(ids, id))
            .filter((id): id is string => id !== null),
        }))
      : [],

    electricalCircuits: includeInstallations
      ? (source.electricalCircuits ?? []).map((item) => ({
          ...item,

          id: remap(ids, item.id)!,

          panelId: remap(ids, item.panelId),
        }))
      : [],

    electricalPaths: includeInstallations
      ? (source.electricalPaths ?? []).map((item) => ({
          ...item,

          id: remap(ids, item.id)!,

          circuitId: remap(ids, item.circuitId),
        }))
      : [],
  };

  return project;
}
