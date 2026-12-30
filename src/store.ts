import { syncAutoRooms } from "./features/rooms/autoRooms";
import { layoutModules } from './features/custom-furniture/utils/layoutEngine'
import { shapeContains, shapeLabel } from "./features/geometry/roomShape";
import { validArea, areaFromDrag } from "./features/areas/model";
import type { Area } from "./types";
import { switchFloor, addFloor, removeFloor, updateFloor, putSlab, putStair, vertical, validateVerticalBackup, type Slab, type Stair, type FloorLevel } from "./features/vertical/model";
import { create } from "zustand";
import type { GraphicsQuality } from "./features/editor3d/types";
import { isGrassDefinition } from "./features/landscaping/catalog/grassCatalog";
import { grassDefaults } from "./features/landscaping/utils/grassProperties";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  CustomMaterial,
  DimensionSettings,
  Door,
  DrawingLayer,
  ElectricalCircuit,
  ElectricalPoint,
  FloorFinish,
  FurnitureInstance,
  ManualMeasurement,
  OffsetMode,
  OffsetReference,
  OffsetSettings,
  OffsetState,
  PlannedFurnitureConfig,
  PlannedFurnitureTemplate,
  Point,
  Project,
  Room,
  Selection,
  Tool,
  Wall,
  WallOpening,
  WallSettings,
  WallSurfaceMaterial,
  WallBaseboard,
  WallTopCap,
  Window,
} from "./types";
import { getDefinition } from "./features/furniture/catalog";
import { getOpeningDefinition } from "./features/construction/openingsCatalog";
import {
  clampOpeningOffset,
  openingOverlap,
  wallLength,
} from "./features/construction/openingGeometry";
import {
  moveRoom,
  movementWarning,
  moveWallPerpendicular,
  resizeRoomSide,
  type RoomSide,
} from "./features/movement/planMovement";
import {
  calculateWallOffset,
  cadEdit,
  trimWallEdits,
  offsetWallError,
  type TrimRequest,
  type CadRequest,
  replaceWallEndpoint,
  translateWall,
  updateConnectedWalls,
  validateWallGeometry,
  wallFromLengthAndAngle,
  orthoAngle,
  type FixedEndpoint,
  type WallEndpoint,
} from "./features/walls/wallGeometry";
import { hasOrthoDrift, planOrthoWallEdit, planOrthoWallEndpoint, planOrthoWallTranslation } from "./features/walls/orthoMovement";
import { getElectricalDefinition } from "./features/electrical/catalog/electricalCatalog";
import { findNearestWall } from "./features/construction/openingGeometry";
import {
  createDefaultLayers,
  getProjectLayers,
  isEntityLocked,
} from "./features/layers/layerModel";
import type { DocumentationSettings } from "./features/documentation/model";
import type { HumanizedSettings } from "./features/humanized-floor-plan/types";

export const DEFAULT_WALL_BASEBOARD: WallBaseboard = {
  enabled: true,
  height: 0.1,
  thickness: 0.014,
  color: "#f8f7f2",
  material: "MDF branco",
};
export const DEFAULT_WALL_TOP_CAP: WallTopCap = {
  enabled: true,
  color: "#414945",
  roughness: 0.88,
};
const defaultWallSurface = (wall: Wall): WallSurfaceMaterial => ({
  color: wall.color,
  material: wall.material,
  finish: "Fosco",
  roughness: 0.86,
  scale: 1,
  rotation: 0,
  groutColor: "#d8d2c8",
  groutWidth: 0.002,
});
const bounded = (
  value: number | undefined,
  fallback: number,
  min: number,
  max: number,
) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : fallback;
const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Accept only the minimum stable project envelope before hydration. Detailed
 * entity validation still happens on explicit imports; this guard prevents a
 * truncated or manually edited localStorage payload from taking down the app.
 */
export function sanitizePersistedProjects(value: unknown): Project[] {
  if (!Array.isArray(value)) return [];
  const optionalCollections = ['furniture', 'openings', 'measurements', 'electricalPoints', 'electricalCircuits', 'electricalPaths'] as const;
  const compatible = value.map(candidate => {
    if (!isRecord(candidate)) return candidate;
    return { ...candidate, ...Object.fromEntries(optionalCollections.map(key => [key, candidate[key] === undefined ? [] : candidate[key]])) };
  });
  return compatible.filter((candidate): candidate is Project => {
    if (!isRecord(candidate)) return false;
    return (
      typeof candidate.id === "string" &&
      candidate.id.length > 0 &&
      typeof candidate.name === "string" &&
      Array.isArray(candidate.walls) &&
      Array.isArray(candidate.rooms) &&
      optionalCollections.every(key => Array.isArray(candidate[key]))
    );
  });
}
const plannedProperties = (
  config: PlannedFurnitureConfig,
): Record<string, string | number | boolean> => ({
  planned: true,
  ...(config.freeParts !== undefined ? { freeParts: JSON.stringify(config.freeParts) } : {}),
  ...(config.interiorShelves !== undefined ? { interiorShelves: JSON.stringify(config.interiorShelves) } : {}),
  doors: config.doors,
  drawers: config.drawers,
  shelves: config.shelves,
  dividers: config.dividers,
  modules: config.modules,
  panelThickness: config.panelThickness,
  doorMaterial: config.doorMaterial ?? config.material,
  handleMaterial: config.handleMaterial ?? "Metal preto",
  handleType: config.handleType,
  doorOpen: config.doorOpen,
  drawerOpen: config.drawerOpen,
});
const emptyProject = (name = "Projeto sem nome"): Project => ({
  id: uid(),
  name,
  createdAt: now(),
  updatedAt: now(),
  areas: [],
  walls: [],
  rooms: [],
  furniture: [],
  openings: [],
  measurements: [],
  electricalPoints: [],
  electricalCircuits: [],
  electricalPaths: [],
  layers: createDefaultLayers(),
  activeLayerId: "walls",
});
type Snapshot = Pick<
  Project,
  | "areas"
  | "walls"
  | "rooms"
  | "furniture"
  | "openings"
  | "measurements"
  | "electricalPoints"
  | "electricalCircuits"
  | "electricalPaths"
  | "layers"
  | "activeLayerId"
  | "vertical"
  | "documentation"
>;
export const DEFAULT_DIMENSION_SETTINGS: DimensionSettings = {
  visible: true,
  scope: "all",
  mode: "internal",
  showArea: true,
  showFurniture: true,
  showOpenings: true,
  show3D: true,
  lineColor: "#64736e",
  textColor: "#34443e",
  fontSize: 11,
  offset: 0.28,
  decimals: 2,
  unit: "m",
};
export const DEFAULT_WALL_SETTINGS: WallSettings = {
  snapEnabled: true,
  angleIncrement: 15,
  lengthIncrement: 0.05,
  connectedMode: true,
};
export const DEFAULT_OFFSET_SETTINGS: OffsetSettings = {
  distance: 1,
  mode: "wall",
  reference: "center",
  repeat: true,
  copyOpenings: false,
  distanceMode: "fixed",
  eraseSource: false,
  layerMode: "source",
};

const emptyOffset = (): OffsetState => ({
  step: "select-source",
  sourceWallId: null,
  preview: null,
});

export { calculateWallOffset } from "./features/walls/wallGeometry";

export const DEFAULT_GRAPHICS_QUALITY: GraphicsQuality = "balanced";

export function normalizeGraphicsQuality(value: unknown): GraphicsQuality {
  switch (value) {
    case "performance":
    case "balanced":
    case "high":
    case "ultra":
      return value;
    default:
      return DEFAULT_GRAPHICS_QUALITY;
  }
}

type Store = {
  addArea: (a:Point,b:Point) => void;
  updateArea: (id:string,patch:Partial<Omit<Area,"id">>) => void;
  removeArea: (id:string) => void;
  changeFloor: (id:string) => void;
  createFloor: (name:string,elevation:number,height:number,duplicate:boolean) => void;
  deleteFloor: (id:string) => void;
  editFloor: (id:string,patch:Pick<FloorLevel,"name"|"elevation"|"height">) => void;
  saveSlab: (slab:Slab) => void;
  saveStair: (stair:Stair) => void;
  removeVerticalElement: (kind:"slab"|"stair",id:string) => void;
  projects: Project[];
  activeProjectId: string;
  selected: Selection;
  selectedWallFace: "front" | "back" | null;
  tool: Tool;
  snap: boolean;
  gridSize: number;
  graphicsQuality: GraphicsQuality;
  transformSnap: 0 | 0.01 | 0.05 | 0.1 | 0.25 | 0.5;
  rotationSnap: 0 | 5 | 15 | 30 | 45;
  editor3DTool:
    | "select"
    | "translate"
    | "rotate"
    | "scale"
    | "navigate"
    | "paint"
    | "floor";
  wallPaintBrush: WallSurfaceMaterial | null;
  customMaterials: CustomMaterial[];
  recentMaterialIds: string[];
  plannedFurnitureTemplates: PlannedFurnitureTemplate[];
  pendingPlannedFurniture: PlannedFurnitureConfig | null;
  floorBrush: FloorFinish | null;
  copiedFloor: FloorFinish | null;
  dimensionSettings: DimensionSettings;
  humanizedSettingsByProject: Record<string, HumanizedSettings>;
  wallSettings: WallSettings;
  offsetSettings: OffsetSettings;
  offsetState: OffsetState;
  setOffsetDistance: (distance: number) => void;
  setOffsetOptions: (options: Pick<Partial<OffsetSettings>, "distanceMode" | "eraseSource" | "layerMode">) => void;
  setOffsetMode: (mode: OffsetMode) => void;
  setOffsetReference: (reference: OffsetReference) => void;
  setOffsetRepeat: (repeat: boolean) => void;
  setOffsetCopyOpenings: (copyOpenings: boolean) => void;
  setOffsetSource: (wallId: string) => boolean;
  setOffsetPreview: (point: Point | null) => void;
  cancelOffset: () => void;
  confirmOffset: (point: Point) => boolean;
  history: Snapshot[];
  future: Snapshot[];
  lastSavedAt: string;
  interactionSnapshot: Snapshot | null;
  movementWarning: string;
  runCad: (request: CadRequest) => string[];
  runTrim: (requests: TrimRequest[]) => boolean;
  pasteCadWalls: (walls: Wall[], delta: Point) => string[];
  setTool: (tool: Tool) => void;
  setSelected: (selected: Selection) => void;
  setSnap: (snap: boolean) => void;
  setSelectedWallFace: (face: "front" | "back" | null) => void;
  setGraphicsQuality: (quality: Store["graphicsQuality"]) => void;
  setTransformSnap: (snap: Store["transformSnap"]) => void;
  setRotationSnap: (snap: Store["rotationSnap"]) => void;
  setEditor3DTool: (tool: Store["editor3DTool"]) => void;
  setWallPaintBrush: (brush: WallSurfaceMaterial | null) => void;
  updateWallSettings: (patch: Partial<WallSettings>) => void;
  saveDocumentation: (projectId: string, settings: DocumentationSettings) => void;
  saveHumanizedSettings: (
    projectId: string,
    settings: HumanizedSettings,
  ) => void;
  addDrawingLayer: (name?: string) => void;
  updateDrawingLayer: (id: string, patch: Partial<DrawingLayer>) => void;
  removeDrawingLayer: (id: string) => void;
  reorderDrawingLayer: (id: string, direction: -1 | 1) => void;
  setActiveDrawingLayer: (id: string) => void;
  moveSelectedToLayer: (layerId: string) => void;
  addWall: (start: Point, end: Point) => void;
  addRoom: (
    room: Omit<Room, "id" | "name" | "color" | "floor" | "floorFinish">,
  ) => void;
  updateWall: (id: string, patch: Partial<Wall>) => void;
  updateRoom: (id: string, patch: Partial<Room>) => void;
  updateWalls: (ids: string[], patch: Partial<Wall>) => void;
  updateWallFace: (
    id: string,
    face: "front" | "back",
    patch: Partial<WallSurfaceMaterial>,
  ) => void;
  updateWallBaseboard: (
    id: string,
    face: "front" | "back" | "both",
    patch: Partial<WallBaseboard>,
  ) => void;
  updateWallTopCap: (id: string, patch: Partial<WallTopCap>) => void;
  addFurniture: (definitionId: string, x?: number, y?: number, imported?: Pick<FurnitureInstance, "name" | "width" | "depth" | "height" | "customProperties">) => void;
  updateFurniture: (id: string, patch: Partial<FurnitureInstance>) => void;
  replaceFurniture: (
    id: string,
    definitionId: string,
    keepDimensions: boolean,
  ) => void;
  bringFurniture: (id: string, direction: "front" | "back") => void;
  addOpening: (
    definitionId: string,
    x?: number,
    y?: number,
  ) => { ok: boolean; message: string };
  updateOpening: (id: string, patch: Partial<WallOpening>) => void;
  addElectricalPoint: (
    definitionId: string,
    x?: number,
    y?: number,
  ) => { ok: boolean; message: string };
  updateElectricalPoint: (id: string, patch: Partial<ElectricalPoint>) => void;
  addElectricalCircuit: (name?: string) => void;
  updateElectricalCircuit: (
    id: string,
    patch: Partial<ElectricalCircuit>,
  ) => void;
  addMeasurement: (start: Point, end: Point) => void;
  updateDimensionSettings: (patch: Partial<DimensionSettings>) => void;
  removeSelected: () => void;
  duplicateSelected: () => void;
  moveSelected: (dx: number, dy: number) => void;
  beginInteraction: () => void;
  previewRoomMove: (id: string, x: number, y: number) => void;
  previewRoomResize: (id: string, side: RoomSide, coordinate: number) => void;
  previewWallMove: (id: string, dx: number, dy: number) => void;
  previewWallEndpoint: (
    id: string,
    endpoint: WallEndpoint,
    point: Point,
    connected: boolean,
    ortho?: boolean,
  ) => void;
  previewWallTranslate: (
    id: string,
    dx: number,
    dy: number,
    connected: boolean,
    ortho?: boolean,
  ) => void;
  previewFurnitureTransform: (
    id: string,
    patch: Pick<
      Partial<FurnitureInstance>,
      "x" | "y" | "elevation" | "rotation" | "width" | "depth" | "height"
    >,
  ) => void;
  setWallMetrics: (
    id: string,
    length: number,
    angle: number,
    fixed: FixedEndpoint,
    connected: boolean,
  ) => boolean;
  commitInteraction: () => void;
  cancelInteraction: () => void;
  clearMovementWarning: () => void;
  undo: () => void;
  redo: () => void;
  newProject: () => void;
  openProject: (id: string) => void;
  renameProject: (name: string) => void;
  deleteProject: (id: string) => void;
  duplicateProject: (id: string) => void;
  importProject: (project: Project) => void;
  addProject: (project: Project) => void;
  saveCustomMaterial: (material: CustomMaterial) => void;
  removeCustomMaterial: (id: string) => void;
  duplicateCustomMaterial: (id: string) => void;
  toggleMaterialFavorite: (id: string) => void;
  markMaterialRecent: (id: string) => void;
  startPlannedFurniturePlacement: (config: PlannedFurnitureConfig) => void;
  placePendingPlannedFurniture: (x: number, y: number) => void;
  savePlannedFurnitureTemplate: (config: PlannedFurnitureConfig) => void;
  updatePlannedFurniture: (id: string, config: PlannedFurnitureConfig) => void;
  startFloorApplication: (floor: FloorFinish) => void;
  applyFloorToRoom: (roomId: string, floor?: FloorFinish) => void;
  updateRoomFloor: (roomId: string, patch: Partial<FloorFinish>) => void;
  applyFloorToAllRooms: (floor: FloorFinish) => void;
  copyRoomFloor: (roomId: string) => void;
  removeRoomFloor: (roomId: string) => void;
};
const initial = emptyProject("Casa dos sonhos");
const snapshot = (p: Project): Snapshot =>
  structuredClone({
    areas: p.areas ?? [],
    vertical: p.vertical,
    documentation: p.documentation,
    walls: p.walls,
    rooms: p.rooms,
    furniture: p.furniture ?? [],
    openings: p.openings ?? [],
    measurements: p.measurements ?? [],
    electricalPoints: p.electricalPoints ?? [],
    electricalCircuits: p.electricalCircuits ?? [],
    electricalPaths: p.electricalPaths ?? [],
    layers: getProjectLayers(p),
    activeLayerId: p.activeLayerId ?? "walls",
  });

export const usePlanStore = create<Store>()(
  persist(
    (set, get) => {
      const mutate = (fn: (p: Project) => Project) =>
        set((s) => {
          const current = s.projects.find((p) => p.id === s.activeProjectId);
          if (!current) return s;
          const next = fn(current);
          if (next === current) return s;
          const updated = { ...(next.walls !== current.walls ? syncAutoRooms(next, uid) : next), updatedAt: now() };
          return {
            projects: s.projects.map((p) =>
              p.id === updated.id ? updated : p,
            ),
            history: [...s.history.slice(-49), snapshot(current)],
            future: [],
            lastSavedAt: now(),
          };
        });
      return {
        addArea:(a,b)=>{if(get().interactionSnapshot)return;const area=areaFromDrag(uid(),a,b);if(!validArea(area)){set({movementWarning:"Desenhe uma área com largura e comprimento positivos."});return;}mutate(p=>({...p,areas:[...(p.areas??[]),{...area,name:`Terreno ${(p.areas??[]).length+1}`}]}));set({selected:{type:"area",id:area.id},selectedWallFace:null,tool:"select",movementWarning:""});},
        updateArea:(id,patch)=>{if(get().interactionSnapshot)return;mutate(p=>{const a=p.areas?.find(a=>a.id===id);if(!a)return p;if(a.locked&&Object.keys(patch).some(k=>!["locked","showBoundary","showDimensions","warnOutside"].includes(k)))return p;const next={...a,...patch,id};if(!validArea(next))return p;return {...p,areas:p.areas?.map(a=>a.id===id?next:a)};});},
        removeArea:id=>{if(get().interactionSnapshot)return;mutate(p=>{const a=p.areas?.find(a=>a.id===id);return !a||a.locked?p:{...p,areas:p.areas?.filter(a=>a.id!==id)};});if(get().selected?.id===id)set({selected:null});},
        changeFloor: (id) => {
          if(get().interactionSnapshot)return;
          set(s=>({projects:s.projects.map(p=>p.id===s.activeProjectId?switchFloor(p,id):p),selected:null,selectedWallFace:null,tool:"select",offsetState:emptyOffset(),pendingPlannedFurniture:null,floorBrush:null,history:[],future:[],movementWarning:""}));
        },
        createFloor: (name,elevation,height,duplicate) => {if(get().interactionSnapshot)return;mutate(p=>addFloor(p,uid(),name,elevation,height,duplicate));set({selected:null,selectedWallFace:null,tool:"select",offsetState:emptyOffset(),pendingPlannedFurniture:null,floorBrush:null});},
        deleteFloor: (id) => {if(get().interactionSnapshot)return;mutate(p=>removeFloor(p,id));set({selected:null,selectedWallFace:null,tool:"select",offsetState:emptyOffset(),pendingPlannedFurniture:null,floorBrush:null});},
        editFloor: (id,patch) => {if(!get().interactionSnapshot)mutate(p=>updateFloor(p,id,patch));},
        saveSlab: (slab) => {if(!get().interactionSnapshot)mutate(p=>putSlab(p,slab));},
        saveStair: (stair) => {if(!get().interactionSnapshot)mutate(p=>putStair(p,stair));},
        removeVerticalElement: (kind,id) => {if(!get().interactionSnapshot)mutate(p=>{const v=vertical(p);return {...p,vertical:{...v,slabs:kind==="slab"?v.slabs.filter(s=>s.id!==id):v.slabs,stairs:kind==="stair"?v.stairs.filter(s=>s.id!==id):v.stairs}};});},
        projects: [initial],
        activeProjectId: initial.id,
        selected: null,
        selectedWallFace: null,
        tool: "select",
        snap: true,
        gridSize: 40,
        graphicsQuality: DEFAULT_GRAPHICS_QUALITY,
        transformSnap: 0.1,
        rotationSnap: 15,
        editor3DTool: "select",
        wallPaintBrush: null,
        customMaterials: [],
        recentMaterialIds: [],
        plannedFurnitureTemplates: [],
        pendingPlannedFurniture: null,
        floorBrush: null,
        copiedFloor: null,
        dimensionSettings: DEFAULT_DIMENSION_SETTINGS,
        humanizedSettingsByProject: {},
        wallSettings: DEFAULT_WALL_SETTINGS,
        offsetSettings: { ...DEFAULT_OFFSET_SETTINGS },
        offsetState: emptyOffset(),
        setOffsetOptions: (options) => set(s=>({offsetSettings:{...s.offsetSettings,...options},offsetState:{...s.offsetState,preview:null}})),
        setOffsetDistance: (distance) => {
          if (!Number.isFinite(distance) || distance <= 0) return;
          set((s) => ({
            offsetSettings: { ...s.offsetSettings, distance },
            offsetState: { ...s.offsetState, preview: null },
          }));
        },
        setOffsetMode: (mode) => {
          if (mode !== "wall") {
            set({
              movementWarning: "Offset de contornos ainda não disponível.",
            });
            return;
          }
          set((s) => ({
            offsetSettings: { ...s.offsetSettings, mode },
            offsetState: emptyOffset(),
          }));
        },
        setOffsetReference: (reference) =>
          set((s) => ({
            offsetSettings: { ...s.offsetSettings, reference },
            offsetState: { ...s.offsetState, preview: null },
          })),
        setOffsetRepeat: (repeat) =>
          set((s) => ({ offsetSettings: { ...s.offsetSettings, repeat } })),
        setOffsetCopyOpenings: (copyOpenings) =>
          set((s) => ({
            offsetSettings: { ...s.offsetSettings, copyOpenings },
            offsetState: { ...s.offsetState, preview: null },
          })),
        setOffsetSource: (wallId) => {
          const s = get();
          const project = s.projects.find((p) => p.id === s.activeProjectId);
          const wall = project?.walls.find((w) => w.id === wallId);
          if (s.tool !== "offset" || !project || !wall || s.interactionSnapshot)
            return false;
          if (isEntityLocked(project, wall, "walls")) {
            set({ movementWarning: "A camada da parede está bloqueada." });
            return false;
          }
          set({
            offsetState: {
              step: "select-side",
              sourceWallId: wallId,
              preview: null,
            },
            selected: { type: "wall", id: wallId },
            selectedWallFace: null,
            movementWarning: "",
          });
          return true;
        },
        setOffsetPreview: (point) => {
          const s = get();
          if (s.tool !== "offset" || s.offsetState.step !== "select-side")
            return;
          const project = s.projects.find((p) => p.id === s.activeProjectId);
          const wall = project?.walls.find(
            (w) => w.id === s.offsetState.sourceWallId,
          );
          let preview =
            point && wall
              ? calculateWallOffset(wall, point, s.offsetSettings)
              : null;
          if (preview && project && wall) {
            const error=offsetWallError(project,wall,preview,s.offsetSettings);
            preview={...preview,valid:!error,error};
          }
          set({ offsetState: { ...s.offsetState, preview } });
        },
        cancelOffset: () =>
          set({ offsetState: emptyOffset(), movementWarning: "" }),
        confirmOffset: (point) => {
          const s = get();
          const project = s.projects.find((p) => p.id === s.activeProjectId);
          const source = project?.walls.find(
            (w) => w.id === s.offsetState.sourceWallId,
          );
          if (
            s.tool !== "offset" ||
            s.offsetState.step !== "select-side" ||
            !project ||
            !source ||
            s.interactionSnapshot
          )
            return false;
          if (isEntityLocked(project, source, "walls")) {
            set({ movementWarning: "A camada da parede está bloqueada." });
            return false;
          }
          const preview = calculateWallOffset(source, point, s.offsetSettings);
          if (!preview) {
            set({ movementWarning: "Escolha um lado e uma distância válida." });
            return false;
          }
          const validation=offsetWallError(project,source,preview,s.offsetSettings);
          if(validation){set({movementWarning:validation});return false;}
          const wall: Wall = {
            ...structuredClone(source),
            id: uid(),
            name: `${source.name} — Offset`,
            layerId: s.offsetSettings.layerMode === "current" ? project.activeLayerId ?? "walls" : source.layerId,
            start: preview.start,
            end: preview.end,
          };
          const error = validateWallGeometry(project, wall);
          if (error) {
            set({ movementWarning: error });
            return false;
          }
          const openings: WallOpening[] = [];
          if (s.offsetSettings.copyOpenings) {
            for (const opening of project.openings ?? []) {
              if (opening.wallId !== source.id) continue;
              if (
                isEntityLocked(
                  project,
                  opening,
                  opening.kind === "door" ? "doors" : "windows",
                )
              ) {
                set({
                  movementWarning: "Uma abertura está em camada bloqueada.",
                });
                return false;
              }
              openings.push({
                ...structuredClone(opening),
                id: uid(),
                wallId: wall.id,
              });
            }
          }
          mutate((p) => ({
            ...p,
            walls: [...p.walls.filter(w=>!s.offsetSettings.eraseSource||w.id!==source.id), wall],
            openings: [...p.openings, ...openings],
          }));
          set({
            selected: { type: "wall", id: wall.id },
            selectedWallFace: null,
            offsetState: s.offsetSettings.repeat
              ? { step: "select-side", sourceWallId: wall.id, preview: null }
              : emptyOffset(),
            movementWarning: "",
            // Continue selecting source walls until Enter or Escape.
          });
          return true;
        },
        history: [],
        future: [],
        lastSavedAt: now(),
        interactionSnapshot: null,
        movementWarning: "",
        runTrim: (requests) => {
          const s=get(), project=s.projects.find(p=>p.id===s.activeProjectId);
          if(!project||s.tool!=="cad"||s.interactionSnapshot)return false;
          try {
            const result=trimWallEdits(project,requests,uid);
            mutate(()=>result.project);
            set({selected:null,movementWarning:""});
            return true;
          }catch(error){set({movementWarning:error instanceof Error?error.message:"Recorte inválido."});return false;}
        },
        runCad: (request) => {
          const s=get(); const project=s.projects.find(p=>p.id===s.activeProjectId);
          if(!project||s.interactionSnapshot||s.tool!=="cad") return [];
          try {const result=cadEdit(project,request,uid);mutate(()=>result.project);set({selected:null,movementWarning:""});return result.ids;}
          catch(error){set({movementWarning:error instanceof Error?error.message:"Operação inválida."});return [];}
        },
        pasteCadWalls: (walls,delta) => {
          const s=get();const project=s.projects.find(p=>p.id===s.activeProjectId);
          if(!project||s.tool!=="cad"||s.interactionSnapshot||!Number.isFinite(delta.x)||!Number.isFinite(delta.y)||!walls.length||walls.length>500)return [];
          const copies=walls.map(w=>({...structuredClone(w),id:uid(),name:w.name+" cópia",start:{x:w.start.x+delta.x,y:w.start.y+delta.y},end:{x:w.end.x+delta.x,y:w.end.y+delta.y}}));
          if(copies.some(w=>isEntityLocked(project,w,"walls")||validateWallGeometry(project,w))){set({movementWarning:"Camada bloqueada ou parede inválida."});return [];}
          const same=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)<=0.001;
          if(copies.some((w,i)=>[...project.walls,...copies.slice(0,i)].some(x=>(same(x.start,w.start)&&same(x.end,w.end))||(same(x.start,w.end)&&same(x.end,w.start))))){set({movementWarning:"A cópia criaria paredes duplicadas."});return [];}
          mutate(p=>({...p,walls:[...p.walls,...copies]}));set({movementWarning:"",selected:null});return copies.map(w=>w.id);
        },
        setTool: (tool) =>
          set((state) => ({
            tool,
            offsetState:
              tool === state.tool ? state.offsetState : emptyOffset(),
            pendingPlannedFurniture:
              tool === "place-furniture" ? state.pendingPlannedFurniture : null,
            floorBrush: tool === "apply-floor" ? state.floorBrush : null,
          })),
        setSelected: (selected) =>
          set({
            selected,
            ...(!selected || selected.type !== "wall"
              ? { selectedWallFace: null }
              : {}),
          }),
        setSnap: (snap) => set({ snap }),
        setSelectedWallFace: (selectedWallFace) => set({ selectedWallFace }),
        setGraphicsQuality: (value) => {
          const graphicsQuality = normalizeGraphicsQuality(value);
          if (get().graphicsQuality !== graphicsQuality) {
            set({ graphicsQuality });
          }
        },
        setTransformSnap: (transformSnap) => set({ transformSnap }),
        setRotationSnap: (rotationSnap) => set({ rotationSnap }),
        setEditor3DTool: (editor3DTool) => set({ editor3DTool }),
        setWallPaintBrush: (wallPaintBrush) => set({ wallPaintBrush }),
        updateDimensionSettings: (patch) =>
          set((s) => ({
            dimensionSettings: { ...s.dimensionSettings, ...patch },
          })),
        updateWallSettings: (patch) =>
          set((s) => ({ wallSettings: { ...s.wallSettings, ...patch } })),
        saveDocumentation: (projectId, settings) =>
          set((state) => ({
            projects: state.projects.map((project) => project.id === projectId ? { ...project, documentation: structuredClone(settings), updatedAt: now() } : project),
            lastSavedAt: now(),
          })),
        saveHumanizedSettings: (projectId, settings) =>
          set((state) => ({
            humanizedSettingsByProject: {
              ...state.humanizedSettingsByProject,
              [projectId]: structuredClone(settings),
            },
            lastSavedAt: now(),
          })),
        addDrawingLayer: (name) =>
          mutate((project) => {
            const layers = getProjectLayers(project),
              id = uid();
            return {
              ...project,
              layers: [
                ...layers,
                {
                  id,
                  name: name?.trim() || `Camada ${layers.length + 1}`,
                  color: "#687a74",
                  visible2D: true,
                  visible3D: true,
                  locked: false,
                  order: layers.length,
                  lineWidth: 1,
                  lineStyle: "solid",
                  parentId: null,
                  builtIn: false,
                },
              ],
              activeLayerId: id,
            };
          }),
        updateDrawingLayer: (id, patch) =>
          mutate((project) => ({
            ...project,
            layers: getProjectLayers(project).map((layer) =>
              layer.id === id
                ? { ...layer, ...patch, id: layer.id, builtIn: layer.builtIn }
                : layer,
            ),
          })),
        removeDrawingLayer: (id) =>
          mutate((project) => {
            const target = getProjectLayers(project).find(
              (layer) => layer.id === id,
            );
            if (!target || target.builtIn) return project;
            const clear = <T extends { layerId?: string }>(items: T[]) =>
              items.map((item) =>
                item.layerId === id ? { ...item, layerId: undefined } : item,
              );
            return {
              ...project,
              layers: getProjectLayers(project)
                .filter((layer) => layer.id !== id)
                .map((layer, order) => ({ ...layer, order })),
              activeLayerId:
                project.activeLayerId === id ? "walls" : project.activeLayerId,
              walls: clear(project.walls),
              rooms: clear(project.rooms),
              furniture: clear(project.furniture),
              openings: clear(project.openings),
              measurements: clear(project.measurements),
              electricalPoints: clear(project.electricalPoints),
              electricalPaths: clear(project.electricalPaths),
            };
          }),
        reorderDrawingLayer: (id, direction) =>
          mutate((project) => {
            const layers = [...getProjectLayers(project)].sort(
                (a, b) => a.order - b.order,
              ),
              index = layers.findIndex((layer) => layer.id === id),
              next = index + direction;
            if (index < 0 || next < 0 || next >= layers.length) return project;
            [layers[index], layers[next]] = [layers[next], layers[index]];
            return {
              ...project,
              layers: layers.map((layer, order) => ({ ...layer, order })),
            };
          }),
        setActiveDrawingLayer: (id) =>
          mutate((project) =>
            getProjectLayers(project).some((layer) => layer.id === id)
              ? { ...project, activeLayerId: id }
              : project,
          ),
        moveSelectedToLayer: (layerId) => {
          const selection = get().selected;
          if (!selection) return;
          mutate((project) => {
            if (
              !getProjectLayers(project).some((layer) => layer.id === layerId)
            )
              return project;
            const apply = <T extends { id: string }>(items: T[]) =>
              items.map((item) =>
                item.id === selection.id ? { ...item, layerId } : item,
              );
            if (selection.type === "wall")
              return { ...project, walls: apply(project.walls) };
            if (selection.type === "room") {
              const room = project.rooms.find((r) => r.id === selection.id);
              if (room && (room.locked || isEntityLocked(project, room, "floors"))) return project;
              return { ...project, rooms: apply(project.rooms) };
            }
            if (selection.type === "furniture")
              return { ...project, furniture: apply(project.furniture) };
            if (selection.type === "measurement")
              return { ...project, measurements: apply(project.measurements) };
            if (selection.type === "electrical")
              return {
                ...project,
                electricalPoints: apply(project.electricalPoints),
              };
            return { ...project, openings: apply(project.openings) };
          });
        },
        beginInteraction: () =>
          set((s) => {
            if (s.interactionSnapshot) return s;
            const current = s.projects.find((p) => p.id === s.activeProjectId);
            return current
              ? { interactionSnapshot: snapshot(current), movementWarning: "" }
              : s;
          }),
        previewRoomMove: (roomId, x, y) =>
          set((s) => {
            const current = s.projects.find((p) => p.id === s.activeProjectId);
            if (!current) return s;
            const room = current.rooms.find((item) => item.id === roomId);
            if (!room || room.locked || isEntityLocked(current, room, "floors")) return s;
            const updated = moveRoom(current, roomId, x, y);
            return {
              projects: s.projects.map((p) =>
                p.id === updated.id ? updated : p,
              ),
            };
          }),
        previewRoomResize: (roomId, side, coordinate) =>
          set((s) => {
            const current = s.projects.find((p) => p.id === s.activeProjectId);
            if (!current) return s;
            const room = current.rooms.find((item) => item.id === roomId);
            if (!room || room.locked || isEntityLocked(current, room, "floors")) return s;
            const updated = resizeRoomSide(current, roomId, side, coordinate);
            return {
              projects: s.projects.map((p) =>
                p.id === updated.id ? updated : p,
              ),
            };
          }),
        previewWallMove: (wallId, dx, dy) =>
          set((s) => {
            const current = s.projects.find((p) => p.id === s.activeProjectId);
            if (!current) return s;
            const wall = current.walls.find((item) => item.id === wallId);
            if (wall && isEntityLocked(current, wall, "walls")) return s;
            const result = s.wallSettings.ortho
              ? planOrthoWallTranslation(current, wallId, dx, dy, s.wallSettings.connectedMode)
              : { project: moveWallPerpendicular(current, wallId, dx, dy), error: undefined };
            if (result.error) return { movementWarning: result.error };
            const updated = result.project;
            return {
              projects: s.projects.map((p) =>
                p.id === updated.id ? updated : p,
              ),
            };
          }),
        previewWallEndpoint: (wallId, endpoint, point, connected, ortho) =>
          set((s) => {
            const current = s.projects.find((p) => p.id === s.activeProjectId);
            if (!current) return s;
            const base = s.interactionSnapshot ? { ...current, ...s.interactionSnapshot } : current;
            const wall = base.walls.find((item) => item.id === wallId);
            if (!wall || isEntityLocked(base, wall, "walls")) return s;
            const result = (ortho ?? s.wallSettings.ortho)
              ? planOrthoWallEndpoint(base, wallId, endpoint, point, connected)
              : { project: replaceWallEndpoint(base, wallId, endpoint, point, connected), error: undefined };
            if (result.error) return {
              movementWarning: result.error,
              ...(s.interactionSnapshot && hasOrthoDrift(base, current)
                ? { projects: s.projects.map(p => p.id === current.id ? base : p) } : {}),
            };
            return {
              projects: s.projects.map(p => p.id === current.id ? result.project : p),
              movementWarning: "",
            };
          }),
        // During a drag dx/dy are total offsets from the interaction snapshot.
        // Recomputing from it prevents incremental drift and makes toggling
        // ORTHO during the same gesture restore cardinal geometry immediately.
        previewWallTranslate: (wallId, dx, dy, connected, ortho) =>
          set((s) => {
            const current = s.projects.find((p) => p.id === s.activeProjectId);
            if (!current) return s;
            const base = s.interactionSnapshot ? { ...current, ...s.interactionSnapshot } : current;
            const wall = base.walls.find((item) => item.id === wallId);
            if (!wall || isEntityLocked(base, wall, "walls")) return s;
            const result = (ortho ?? s.wallSettings.ortho)
              ? planOrthoWallTranslation(base, wallId, dx, dy, connected)
              : { project: translateWall(base, wallId, dx, dy, connected), error: undefined };
            if (result.error) return {
              movementWarning: result.error,
              ...(s.interactionSnapshot && hasOrthoDrift(base, current)
                ? { projects: s.projects.map(p => p.id === current.id ? base : p) } : {}),
            };
            return {
              projects: s.projects.map(p => p.id === current.id ? result.project : p),
              movementWarning: "",
            };
          }),
        previewFurnitureTransform: (furnitureId, patch) =>
          set((s) => {
            const current = s.projects.find((p) => p.id === s.activeProjectId);
            if (!current) return s;
            const furniture = current.furniture.find(
              (item) => item.id === furnitureId,
            );
            if (furniture && isEntityLocked(current, furniture, "furniture"))
              return s;
            const x = patch.x,
              y = patch.y;
            const rooms = current.rooms;
            return {
              projects: s.projects.map((project) =>
                project.id !== current.id
                  ? project
                  : {
                      ...project,
                      furniture: project.furniture.map((item) => {
                        if (item.id !== furnitureId) return item;
                        const nextX = x ?? item.x,
                          nextY = y ?? item.y,
                          room = rooms.find(
                            (value) =>
                              nextX >= value.x &&
                              nextX <= value.x + value.width &&
                              nextY >= value.y &&
                              nextY <= value.y + value.length,
                          );
                        return {
                          ...item,
                          ...patch,
                          elevation: Math.max(
                            0,
                            patch.elevation ?? item.elevation,
                          ),
                          roomId: room?.id ?? null,
                        };
                      }),
                    },
              ),
            };
          }),
        setWallMetrics: (wallId, length, angle, fixed, connected) => {
          const state = get(),
            project = state.projects.find(
              (p) => p.id === state.activeProjectId,
            ),
            wall = project?.walls.find((item) => item.id === wallId);
          if (!project || !wall) return false;
          if (isEntityLocked(project, wall, "walls")) return false;
          const nextWall = wallFromLengthAndAngle(wall, length, state.wallSettings.ortho ? orthoAngle(angle) : angle, fixed);
          const error = validateWallGeometry(project, nextWall);
          if (error) {
            set({ movementWarning: error });
            return false;
          }
          if (state.wallSettings.ortho) {
            const result = planOrthoWallEdit(project, wallId, { start: nextWall.start, end: nextWall.end }, connected, true);
            if (result.error) { set({ movementWarning: result.error }); return false; }
            mutate(() => result.project);
            set({ movementWarning: "" });
            return true;
          }
          mutate((p) => {
            const oldPoint = fixed === "start" ? wall.end : wall.start;
            const newPoint = fixed === "start" ? nextWall.end : nextWall.start;
            let next = {
              ...p,
              walls: p.walls.map((item) =>
                item.id === wallId ? nextWall : item,
              ),
            };
            if (connected)
              next = updateConnectedWalls(next, wallId, oldPoint, newPoint);
            return next;
          });
          return true;
        },
        commitInteraction: () =>
          set((s) => {
            const before = s.interactionSnapshot;
            const current = s.projects.find((p) => p.id === s.activeProjectId);
            if (!before || !current) return { interactionSnapshot: null };
            const changed =
              JSON.stringify(before) !== JSON.stringify(snapshot(current));
            const timestamp = now();
            return {
              interactionSnapshot: null,
              movementWarning: s.movementWarning || movementWarning(current),
              ...(changed
                ? {
                    projects: s.projects.map((p) =>
                      p.id === current.id ? { ...syncAutoRooms(p, uid), updatedAt: timestamp } : p,
                    ),
                    history: [...s.history.slice(-49), before],
                    future: [],
                    lastSavedAt: timestamp,
                  }
                : {}),
            };
          }),
        cancelInteraction: () =>
          set((s) => {
            const before = s.interactionSnapshot;
            if (!before) return s;
            return {
              interactionSnapshot: null,
              movementWarning: "",
              projects: s.projects.map((p) =>
                p.id === s.activeProjectId
                  ? { ...p, ...structuredClone(before) }
                  : p,
              ),
            };
          }),
        clearMovementWarning: () => set({ movementWarning: "" }),
        saveCustomMaterial: (material) =>
          set((state) => ({
            customMaterials: state.customMaterials.some(
              (item) => item.id === material.id,
            )
              ? state.customMaterials.map((item) =>
                  item.id === material.id
                    ? { ...material, builtIn: false, updatedAt: now() }
                    : item,
                )
              : [
                  ...state.customMaterials,
                  {
                    ...material,
                    builtIn: false,
                    createdAt: material.createdAt || now(),
                    updatedAt: now(),
                  },
                ],
            recentMaterialIds: [
              material.id,
              ...state.recentMaterialIds.filter((id) => id !== material.id),
            ].slice(0, 12),
            lastSavedAt: now(),
          })),
        removeCustomMaterial: (id) =>
          set((state) => ({
            customMaterials: state.customMaterials.filter(
              (item) => item.id !== id,
            ),
            recentMaterialIds: state.recentMaterialIds.filter(
              (item) => item !== id,
            ),
            lastSavedAt: now(),
          })),
        duplicateCustomMaterial: (id) =>
          set((state) => {
            const source = state.customMaterials.find((item) => item.id === id);
            if (!source) return state;
            const timestamp = now(),
              copy = {
                ...structuredClone(source),
                id: uid(),
                name: `${source.name} cópia`,
                favorite: false,
                createdAt: timestamp,
                updatedAt: timestamp,
              };
            return {
              customMaterials: [...state.customMaterials, copy],
              recentMaterialIds: [copy.id, ...state.recentMaterialIds].slice(
                0,
                12,
              ),
              lastSavedAt: timestamp,
            };
          }),
        toggleMaterialFavorite: (id) =>
          set((state) => ({
            customMaterials: state.customMaterials.map((item) =>
              item.id === id
                ? { ...item, favorite: !item.favorite, updatedAt: now() }
                : item,
            ),
          })),
        markMaterialRecent: (id) =>
          set((state) => ({
            recentMaterialIds: [
              id,
              ...state.recentMaterialIds.filter((item) => item !== id),
            ].slice(0, 12),
          })),
        startPlannedFurniturePlacement: (config) =>
          set({
            pendingPlannedFurniture: structuredClone(config),
            tool: "place-furniture",
            selected: null,
          }),
        placePendingPlannedFurniture: (x, y) => {
          const state = get(),
            config = state.pendingPlannedFurniture,
            project = state.projects.find(
              (p) => p.id === state.activeProjectId,
            );
          if (!config || !project) return;
          const room = project.rooms.find(
              (item) =>
                shapeContains(item,{x,y}),
            ),
            id = uid();
          mutate((p) => {
            const furniture: FurnitureInstance = {
              id,
              definitionId: config.definitionId,
              roomId: room?.id ?? null,
              name: config.name,
              category: "Planejados",
              x,
              y,
              width: config.width,
              depth: config.depth,
              height: config.height,
              elevation: config.elevation,
              rotation: 0,
              color: config.color,
              secondaryColor: config.doorColor,
              material: config.material,
              price: 0,
              notes: "",
              productUrl: "",
              locked: false,
              lockAspectRatio: false,
              flipX: false,
              flipY: false,
              zIndex: p.furniture.length,
              placementType: config.elevation > 0 ? "wall" : "floor",
              parentId: null,
              texture: "",
              customProperties: plannedProperties(config),
              layerId: p.activeLayerId ?? "planned",
            };
            const batch = layoutModules(config).map((pos,index) => ({...furniture,id:index===0?id:uid(),name:pos.config.name,width:pos.config.width,height:pos.config.height,depth:pos.config.depth,customProperties:plannedProperties(pos.config),x:x+pos.x,y:y+pos.y,rotation:pos.rotation,roomId:project.rooms.find(r=>shapeContains(r,{x:x+pos.x,y:y+pos.y}))?.id??null,zIndex:p.furniture.length+index}));
            return { ...p, furniture: [...p.furniture, ...batch] };
          });
          set({
            pendingPlannedFurniture: null,
            tool: "select",
            selected: { type: "furniture", id },
            movementWarning: room
              ? ""
              : "Móvel inserido fora de um cômodo; reposicione-o quando desejar.",
          });
        },
        savePlannedFurnitureTemplate: (config) =>
          set((state) => {
            const timestamp = now(),
              template: PlannedFurnitureTemplate = {
                ...structuredClone(config),
                id: uid(),
                createdAt: timestamp,
                updatedAt: timestamp,
              };
            return {
              plannedFurnitureTemplates: [
                ...state.plannedFurnitureTemplates,
                template,
              ],
              lastSavedAt: timestamp,
            };
          }),
        updatePlannedFurniture: (id, config) =>
          mutate((p) => ({
            ...p,
            furniture: p.furniture.map((item) =>
              item.id === id
                ? {
                    ...item,
                    definitionId: config.definitionId,
                    name: config.name,
                    width: config.width,
                    depth: config.depth,
                    height: config.height,
                    elevation: config.elevation,
                    color: config.color,
                    secondaryColor: config.doorColor,
                    material: config.material,
                    lockAspectRatio: false,
                    customProperties: plannedProperties(config),
                  }
                : item,
            ),
          })),
        startFloorApplication: (floor) =>
          set({
            floorBrush: structuredClone(floor),
            tool: "apply-floor",
            selected: null,
          }),
        applyFloorToRoom: (roomId, floor) => {
          const selected = floor ?? get().floorBrush;
          if (!selected) return;
          mutate((p) => ({
            ...p,
            rooms: p.rooms.map((room) =>
              room.id === roomId
                ? {
                    ...room,
                    floor: selected.name,
                    color: selected.color,
                    floorFinish: structuredClone(selected),
                  }
                : room,
            ),
          }));
          set({ selected: { type: "room", id: roomId } });
        },
        updateRoomFloor: (roomId, patch) =>
          mutate((p) => ({
            ...p,
            rooms: p.rooms.map((room) =>
              room.id === roomId && room.floorFinish
                ? {
                    ...room,
                    color: patch.color ?? room.color,
                    floor: patch.name ?? room.floor,
                    floorFinish: { ...room.floorFinish, ...patch },
                  }
                : room,
            ),
          })),
        applyFloorToAllRooms: (floor) =>
          mutate((p) => ({
            ...p,
            rooms: p.rooms.map((room) => ({
              ...room,
              floor: floor.name,
              color: floor.color,
              floorFinish: structuredClone(floor),
            })),
          })),
        copyRoomFloor: (roomId) => {
          const project = get().projects.find(
              (p) => p.id === get().activeProjectId,
            ),
            floor = project?.rooms.find(
              (room) => room.id === roomId,
            )?.floorFinish;
          if (floor)
            set({
              copiedFloor: structuredClone(floor),
              floorBrush: structuredClone(floor),
              tool: "apply-floor",
            });
        },
        removeRoomFloor: (roomId) =>
          mutate((p) => ({
            ...p,
            rooms: p.rooms.map((room) =>
              room.id === roomId
                ? {
                    ...room,
                    floor: "Padrão",
                    color: "#dce8e5",
                    floorFinish: null,
                  }
                : room,
            ),
          })),
        addWall: (start, end) => {
          const state = get(),
            project = state.projects.find(
              (p) => p.id === state.activeProjectId,
            );
          if (!project) return;
          const wall: Wall = {
            id: uid(),
            name: `Parede ${project.walls.length + 1}`,
            start: { ...start },
            end: { ...end },
            thickness: 0.15,
            height: 2.7,
            color: "#d8d5cd",
            material: "Alvenaria",
            layerId: project.activeLayerId ?? "walls",
            baseboards: {
              front: { ...DEFAULT_WALL_BASEBOARD },
              back: { ...DEFAULT_WALL_BASEBOARD },
            },
            topCap: { ...DEFAULT_WALL_TOP_CAP },
          };
          const error = validateWallGeometry(project, wall);
          if (error) {
            set({ movementWarning: error });
            return;
          }
          mutate((p) => ({ ...p, walls: [...p.walls, wall] }));
          set({ movementWarning: "" });
        },
        addRoom: (room) =>
          mutate((p) => ({
            ...p,
            rooms: [
              ...p.rooms,
              {
                ...room,
                id: uid(),
                name: `Cômodo ${p.rooms.length + 1}`,
                color: "#dce8e5",
                floor: "Madeira natural",
                floorFinish: null,
                layerId: p.activeLayerId ?? "floors",
              },
            ],
          })),
        updateWall: (wallId, patch) => {
          const state = get(),
            project = state.projects.find(
              (p) => p.id === state.activeProjectId,
            ),
            wall = project?.walls.find((w) => w.id === wallId);
          if (!project || !wall || isEntityLocked(project, wall, "walls"))
            return;
          const candidate: Wall = { ...wall, ...patch, id: wall.id };
          if (state.wallSettings.ortho && (patch.start || patch.end)) {
            const result = planOrthoWallEdit(project, wallId, { start: patch.start, end: patch.end }, state.wallSettings.connectedMode);
            if (result.error) { set({ movementWarning: result.error }); return; }
            const moved = result.project.walls.find(w => w.id === wallId)!;
            const updated = { ...candidate, start: moved.start, end: moved.end };
            const error = validateWallGeometry(project, updated);
            if (error) { set({ movementWarning: error }); return; }
            mutate(() => ({ ...result.project, walls: result.project.walls.map(w => w.id === wallId ? updated : w) }));
            set({ movementWarning: "" });
            return;
          }
          if (
            patch.start !== undefined ||
            patch.end !== undefined ||
            patch.height !== undefined ||
            patch.thickness !== undefined
          ) {
            const error = validateWallGeometry(project, candidate);
            if (error) {
              set({ movementWarning: error });
              return;
            }
          }
          mutate((p) => ({
            ...p,
            walls: p.walls.map((w) => (w.id === wallId ? candidate : w)),
          }));
          set({ movementWarning: "" });
        },
        updateWalls: (wallIds, patch) => {
          const ids = new Set(wallIds);
          mutate((project) => ({
            ...project,
            walls: project.walls.map((wall) =>
              ids.has(wall.id) && !isEntityLocked(project, wall, "walls")
                ? { ...wall, ...patch }
                : wall,
            ),
          }));
        },
        updateWallFace: (wallId, face, patch) => {
          const state = get(),
            project = state.projects.find(
              (p) => p.id === state.activeProjectId,
            ),
            wall = project?.walls.find((w) => w.id === wallId);
          if (!project || !wall || isEntityLocked(project, wall, "walls"))
            return;
          const current =
            wall.faceMaterials?.[face] ?? defaultWallSurface(wall);
          const next: WallSurfaceMaterial = {
            ...current,
            ...patch,
            roughness: bounded(patch.roughness, current.roughness, 0, 1),
            scale: bounded(patch.scale, current.scale, 0.1, 10),
            rotation:
              typeof patch.rotation === "number" &&
              Number.isFinite(patch.rotation)
                ? ((patch.rotation % 360) + 360) % 360
                : current.rotation,
            groutWidth: bounded(patch.groutWidth, current.groutWidth, 0, 0.02),
            ...(patch.pbr ? { pbr: { ...current.pbr, ...patch.pbr } } : {}),
            ...(patch.transform
              ? { transform: { ...current.transform, ...patch.transform } }
              : {}),
          };
          mutate((p) => ({
            ...p,
            walls: p.walls.map((w) =>
              w.id === wallId
                ? { ...w, faceMaterials: { ...w.faceMaterials, [face]: next } }
                : w,
            ),
          }));
          if (
            state.editor3DTool === "paint" &&
            state.selected?.type === "wall" &&
            state.selected.id === wallId &&
            state.selectedWallFace === face
          )
            set({ wallPaintBrush: next });
        },
        updateWallBaseboard: (wallId, face, patch) => {
          const state = get(),
            project = state.projects.find(
              (p) => p.id === state.activeProjectId,
            ),
            wall = project?.walls.find((w) => w.id === wallId);
          if (!project || !wall || isEntityLocked(project, wall, "walls"))
            return;
          const baseboards = { ...wall.baseboards };
          const faces: Array<"front" | "back"> =
            face === "both" ? ["front", "back"] : [face];
          for (const side of faces) {
            const current = baseboards[side] ?? DEFAULT_WALL_BASEBOARD;
            baseboards[side] = {
              ...current,
              ...patch,
              height: bounded(patch.height, current.height, 0.01, 0.5),
              thickness: bounded(
                patch.thickness,
                current.thickness,
                0.001,
                0.1,
              ),
            };
          }
          mutate((p) => ({
            ...p,
            walls: p.walls.map((w) =>
              w.id === wallId ? { ...w, baseboards } : w,
            ),
          }));
        },
        updateWallTopCap: (wallId, patch) => {
          const state = get(),
            project = state.projects.find(
              (p) => p.id === state.activeProjectId,
            ),
            wall = project?.walls.find((w) => w.id === wallId);
          if (!project || !wall || isEntityLocked(project, wall, "walls"))
            return;
          const current = { ...DEFAULT_WALL_TOP_CAP, ...wall.topCap };
          const topCap = {
            ...current,
            ...patch,
            roughness: bounded(
              patch.roughness,
              current.roughness ?? 0.88,
              0,
              1,
            ),
          };
          mutate((p) => ({
            ...p,
            walls: p.walls.map((w) => (w.id === wallId ? { ...w, topCap } : w)),
          }));
        },
        updateRoom: (roomId, patch) => {
          if (get().interactionSnapshot) return;
          const state = get();
          const project = state.projects.find((p) => p.id === state.activeProjectId);
          const room = project?.rooms.find((r) => r.id === roomId);
          if (!project || !room || isEntityLocked(project, room, "floors")) return;
          const geometryKeys = ["x", "y", "width", "length", "cutouts", "id", "layerId"];
          if (room.source === "walls" && patch.locked === false) return;
          if ((room.locked || room.source === "walls") && Object.keys(patch).some((key) => geometryKeys.includes(key))) {
            set({ movementWarning: "Desbloqueie o cômodo para alterar sua geometria." });
            return;
          }
          mutate((p) => ({
            ...p,
            rooms: p.rooms.map((r) => r.id === roomId ? { ...r, ...patch, id: r.id } : r),
          }));
          set({ movementWarning: "" });
        },
        addFurniture: (definitionId, px, py, imported) => {
          const def = getDefinition(definitionId);
          if (!def) return;
          let createdId = "";
          mutate((p) => {
            const selectedRoom =
              get().selected?.type === "room"
                ? p.rooms.find((r) => r.id === get().selected?.id)
                : undefined;
            const selectedArea = def.category === "Cenários" && get().selected?.type === "area"
              ? p.areas?.find(a => a.id === get().selected?.id) : undefined;
            const defaultPoint = selectedRoom ? shapeLabel(selectedRoom) : selectedArea ? shapeLabel(selectedArea) : {x:2,y:2};
            const x = px ?? defaultPoint.x, y = py ?? defaultPoint.y;
            const room = p.rooms.find(
              (r) =>
                shapeContains(r,{x,y}),
            );
            createdId = uid();
            const furniture: FurnitureInstance = {
              id: createdId,
              definitionId,
              roomId: room?.id ?? null,
              name: def.name,
              category: def.category,
              x,
              y,
              width: def.defaultWidth,
              depth: def.defaultDepth,
              height: def.defaultHeight,
              elevation: def.defaultElevation,
              rotation: 0,
              color: def.defaultColor,
              secondaryColor: def.secondaryColor,
              material: def.material,
              price: 0,
              notes: "",
              productUrl: "",
              locked: false,
              lockAspectRatio: def.category !== "Cenários",
              flipX: false,
              flipY: false,
              zIndex: p.furniture.length,
              placementType: def.placementType,
              parentId: null,
              texture: "",
              customProperties: isGrassDefinition(definitionId) ? grassDefaults(definitionId) : {},
              layerId: p.activeLayerId ?? "furniture",
              ...(imported ?? {}),
            };
            return { ...p, furniture: [...p.furniture, furniture] };
          });
          set({
            selected: { type: "furniture", id: createdId },
            tool: "select",
          });
        },
        updateFurniture: (furnitureId, patch) =>
          mutate((p) => ({
            ...p,
            furniture: p.furniture.map((f) => {
              if (f.id !== furnitureId || isEntityLocked(p, f, "furniture"))
                return f;
              const x = patch.x ?? f.x,
                y = patch.y ?? f.y;
              const room =
                patch.x !== undefined || patch.y !== undefined
                  ? p.rooms.find(
                      (r) =>
                        shapeContains(r,{x,y}),
                    )
                  : undefined;
              return {
                ...f,
                ...patch,
                ...(patch.x !== undefined || patch.y !== undefined
                  ? { roomId: room?.id ?? null }
                  : {}),
              };
            }),
          })),
        replaceFurniture: (furnitureId, definitionId, keepDimensions) => {
          const definition = getDefinition(definitionId);
          if (!definition) return;
          mutate((project) => ({
            ...project,
            furniture: project.furniture.map((item) =>
              item.id !== furnitureId
                ? item
                : {
                    ...item,
                    definitionId,
                    name: definition.name,
                    category: definition.category,
                    width: keepDimensions
                      ? item.width
                      : definition.defaultWidth,
                    depth: keepDimensions
                      ? item.depth
                      : definition.defaultDepth,
                    height: keepDimensions
                      ? item.height
                      : definition.defaultHeight,
                    elevation: keepDimensions
                      ? item.elevation
                      : definition.defaultElevation,
                    color: definition.defaultColor,
                    secondaryColor: definition.secondaryColor,
                    material: definition.material,
                    placementType: definition.placementType,
                    customProperties: {},
                  },
            ),
          }));
          set({ selected: { type: "furniture", id: furnitureId } });
        },
        bringFurniture: (furnitureId, direction) =>
          mutate((p) => ({
            ...p,
            furniture: p.furniture.map((f) =>
              f.id === furnitureId
                ? {
                    ...f,
                    zIndex:
                      direction === "front"
                        ? Math.max(...p.furniture.map((i) => i.zIndex), 0) + 1
                        : Math.min(...p.furniture.map((i) => i.zIndex), 0) - 1,
                  }
                : f,
            ),
          })),
        addOpening: (definitionId, x, y) => {
          const def = getOpeningDefinition(definitionId),
            state = get(),
            project = state.projects.find(
              (p) => p.id === state.activeProjectId,
            );
          if (!def || !project || !project.walls.length)
            return {
              ok: false,
              message: "Desenhe uma parede antes de instalar a abertura.",
            };
          const preferredWall =
            state.selected?.type === "wall"
              ? project.walls.find((w) => w.id === state.selected?.id)
              : undefined;
          let best:
            | { wall: Wall; offset: number; distance: number }
            | undefined;
          for (const wall of preferredWall && x === undefined
            ? [preferredWall]
            : project.walls) {
            const dx = wall.end.x - wall.start.x,
              dy = wall.end.y - wall.start.y,
              lengthSq = dx * dx + dy * dy;
            if (!lengthSq) continue;
            const px = x ?? (wall.start.x + wall.end.x) / 2,
              py = y ?? (wall.start.y + wall.end.y) / 2;
            const offset = Math.max(
              0,
              Math.min(
                1,
                ((px - wall.start.x) * dx + (py - wall.start.y) * dy) /
                  lengthSq,
              ),
            );
            const distance = Math.hypot(
              px - (wall.start.x + dx * offset),
              py - (wall.start.y + dy * offset),
            );
            if (!best || distance < best.distance)
              best = { wall, offset, distance };
          }
          if (!best || (x !== undefined && best.distance > 0.75))
            return { ok: false, message: "Aproxime o item de uma parede." };
          const length = Math.hypot(
            best.wall.end.x - best.wall.start.x,
            best.wall.end.y - best.wall.start.y,
          );
          if (def.width + 0.1 > length)
            return {
              ok: false,
              message: "A parede é menor que a abertura escolhida.",
            };
          const margin = def.width / (2 * length) + 0.025 / length,
            offset = Math.max(margin, Math.min(1 - margin, best.offset));
          const overlap = (project.openings ?? []).some(
            (o) =>
              o.wallId === best!.wall.id &&
              Math.abs(o.offset - offset) * length <
                (o.width + def.width) / 2 + 0.04,
          );
          if (overlap)
            return {
              ok: false,
              message: "Já existe uma abertura nessa posição.",
            };
          const base = {
            id: uid(),
            definitionId,
            wallId: best.wall.id,
            name: def.name,
            model: def.model,
            width: def.width,
            height: def.height,
            depth: best.wall.thickness,
            offset,
            sillHeight: def.sillHeight,
            material: def.material,
            color: def.color,
            leaves: def.leaves,
            price: 0,
            notes: "",
            layerId:
              project.activeLayerId ??
              (def.kind === "door" ? "doors" : "windows"),
          };
          const created: WallOpening =
            def.kind === "door"
              ? ({
                  ...base,
                  kind: "door",
                  openingType: def.model.includes("Desliz")
                    ? "sliding"
                    : def.model.includes("Pivot")
                      ? "pivot"
                      : "swing",
                  openingSide: "left",
                  openingDirection: "inside",
                  openAngle: 0,
                } as Door)
              : ({
                  ...base,
                  kind: "window",
                  openingType: def.model.includes("Fixa")
                    ? "fixed"
                    : def.model.includes("Maxim")
                      ? "awning"
                      : "sliding",
                  glassType: "clear",
                  transparency: 0.38,
                } as Window);
          mutate((p) => ({ ...p, openings: [...(p.openings ?? []), created] }));
          set({
            selected: { type: created.kind, id: created.id },
            tool: "select",
          });
          return { ok: true, message: `${def.name} instalada.` };
        },
        updateOpening: (openingId, patch) => {
          const state = get(),
            project = state.projects.find(
              (p) => p.id === state.activeProjectId,
            ),
            opening = project?.openings.find((item) => item.id === openingId),
            wall =
              opening &&
              project?.walls.find((item) => item.id === opening.wallId);
          if (!project || !opening || !wall) return;
          if (
            isEntityLocked(
              project,
              opening,
              opening.kind === "door" ? "doors" : "windows",
            )
          )
            return;
          const candidate = { ...opening, ...patch } as WallOpening,
            length = wallLength(wall);
          if (
            !Number.isFinite(candidate.width) ||
            candidate.width <= 0 ||
            candidate.width + 0.1 > length
          ) {
            set({
              movementWarning:
                "A abertura não cabe no comprimento disponível da parede.",
            });
            return;
          }
          if (
            !Number.isFinite(candidate.height) ||
            candidate.height <= 0 ||
            candidate.sillHeight < 0 ||
            candidate.sillHeight + candidate.height > wall.height + 0.001
          ) {
            set({
              movementWarning:
                "A altura da abertura ultrapassa os limites da parede.",
            });
            return;
          }
          const offset = clampOpeningOffset(
            candidate.offset,
            candidate.width,
            length,
          );
          if (
            openingOverlap(
              project.openings,
              candidate.wallId,
              offset,
              candidate.width,
              length,
              candidate.id,
            )
          ) {
            set({
              movementWarning:
                "A abertura colidiria com outra porta ou janela.",
            });
            return;
          }
          mutate((p) => ({
            ...p,
            openings: p.openings.map((item) =>
              item.id === openingId ? { ...candidate, offset } : item,
            ),
          }));
        },
        addElectricalPoint: (definitionId, x, y) => {
          const definition = getElectricalDefinition(definitionId),
            state = get(),
            project = state.projects.find(
              (p) => p.id === state.activeProjectId,
            );
          if (!definition || !project || !project.walls.length)
            return {
              ok: false,
              message: "Desenhe uma parede antes de instalar o componente.",
            };
          const selectedWall =
            state.selected?.type === "wall"
              ? project.walls.find((w) => w.id === state.selected?.id)
              : undefined;
          const projection = findNearestWall(
            {
              x:
                x ??
                (selectedWall
                  ? (selectedWall.start.x + selectedWall.end.x) / 2
                  : 2),
              y:
                y ??
                (selectedWall
                  ? (selectedWall.start.y + selectedWall.end.y) / 2
                  : 2),
            },
            selectedWall && x === undefined ? [selectedWall] : project.walls,
          );
          if (!projection || (x !== undefined && projection.distance > 0.75))
            return {
              ok: false,
              message: "Aproxime o componente de uma parede.",
            };
          const offset = Math.max(0.02, Math.min(0.98, projection.offset)),
            world = {
              x:
                projection.wall.start.x +
                (projection.wall.end.x - projection.wall.start.x) * offset,
              y:
                projection.wall.start.y +
                (projection.wall.end.y - projection.wall.start.y) * offset,
            };
          const room = project.rooms.find(
            (r) =>
              shapeContains(r,world),
          );
          const id = uid(),
            created: ElectricalPoint = {
              id,
              definitionId,
              wallId: projection.wall.id,
              roomId: room?.id ?? null,
              circuitId: null,
              name: definition.name,
              category: definition.category,
              kind: definition.kind,
              offset,
              side: "inside",
              elevation: definition.elevation,
              voltage: definition.voltage,
              amperage: definition.amperage,
              modules: definition.modules,
              width: definition.width,
              height: definition.height,
              rotation: 0,
              color: definition.color,
              material: definition.material,
              estimatedPower: 0,
              price: 0,
              notes: "",
              linkedLightIds: [],
              isOn: false,
              layerId:
                project.activeLayerId ??
                (definition.kind === "light" ? "lighting" : "electrical"),
            };
          mutate((p) => ({
            ...p,
            electricalPoints: [...(p.electricalPoints ?? []), created],
          }));
          set({ selected: { type: "electrical", id }, tool: "select" });
          return { ok: true, message: `${definition.name} instalado.` };
        },
        updateElectricalPoint: (id, patch) =>
          mutate((p) => ({
            ...p,
            electricalPoints: (p.electricalPoints ?? []).map((point) =>
              point.id === id &&
              !isEntityLocked(
                p,
                point,
                point.kind === "light" ? "lighting" : "electrical",
              )
                ? {
                    ...point,
                    ...patch,
                    offset: Math.max(
                      0.02,
                      Math.min(0.98, patch.offset ?? point.offset),
                    ),
                    elevation: Math.max(0, patch.elevation ?? point.elevation),
                  }
                : point,
            ),
          })),
        addElectricalCircuit: (name) =>
          mutate((p) => {
            const circuit: ElectricalCircuit = {
              id: uid(),
              name:
                name?.trim() ||
                `C${String((p.electricalCircuits?.length ?? 0) + 1).padStart(2, "0")} — Novo circuito`,
              color: "#2b78c5",
              estimatedLoad: 0,
              notes: "",
              panelId: null,
            };
            return {
              ...p,
              electricalCircuits: [...(p.electricalCircuits ?? []), circuit],
            };
          }),
        updateElectricalCircuit: (id, patch) =>
          mutate((p) => ({
            ...p,
            electricalCircuits: (p.electricalCircuits ?? []).map((circuit) =>
              circuit.id === id ? { ...circuit, ...patch } : circuit,
            ),
          })),
        addMeasurement: (start, end) => {
          const project = get().projects.find(
            (p) => p.id === get().activeProjectId,
          );
          const measurement: ManualMeasurement = {
            id: uid(),
            start,
            end,
            layerId: project?.activeLayerId ?? "dimensions",
          };
          mutate((p) => ({
            ...p,
            measurements: [...(p.measurements ?? []), measurement],
          }));
          set({ selected: { type: "measurement", id: measurement.id } });
        },
        removeSelected: () => {
          const sel = get().selected;
          if (!sel) return;
          if(sel.type==="area"){get().removeArea(sel.id);return;}
          if (sel.type === "room") {
            const project = get().projects.find((p) => p.id === get().activeProjectId);
            const room = project?.rooms.find((r) => r.id === sel.id);
            if (project && room && (room.locked || isEntityLocked(project, room, "floors"))) {
              set({ movementWarning: "Desbloqueie o cômodo antes de excluí-lo." });
              return;
            }
          }
          mutate((p) =>
            sel.type === "wall"
              ? {
                  ...p,
                  walls: p.walls.filter((w) => w.id !== sel.id),
                  openings: p.openings.filter((o) => o.wallId !== sel.id),
                  electricalPoints: (p.electricalPoints ?? []).filter(
                    (point) => point.wallId !== sel.id,
                  ),
                }
              : sel.type === "room"
                ? {
                    ...p,
                    rooms: p.rooms.filter((r) => r.id !== sel.id),
                    furniture: p.furniture.map((f) =>
                      f.roomId === sel.id ? { ...f, roomId: null } : f,
                    ),
                    electricalPoints: (p.electricalPoints ?? []).map((point) =>
                      point.roomId === sel.id
                        ? { ...point, roomId: null }
                        : point,
                    ),
                  }
                : sel.type === "furniture"
                  ? {
                      ...p,
                      furniture: p.furniture.filter((f) => f.id !== sel.id),
                    }
                  : sel.type === "measurement"
                    ? {
                        ...p,
                        measurements: p.measurements.filter(
                          (m) => m.id !== sel.id,
                        ),
                      }
                    : sel.type === "electrical"
                      ? {
                          ...p,
                          electricalPoints: (p.electricalPoints ?? []).filter(
                            (point) => point.id !== sel.id,
                          ),
                        }
                      : {
                          ...p,
                          openings: p.openings.filter((o) => o.id !== sel.id),
                        },
          );
          set({ selected: null });
        },
        duplicateSelected: () => {
          const sel = get().selected;
          if (!sel) return;
          let newSelection: Selection = null;
          mutate((p) => {
            if(sel.type==="area"){const a=p.areas?.find(a=>a.id===sel.id);if(!a||a.locked)return p;const copy={...structuredClone(a),id:uid(),name:a.name+" cópia",x:a.x+.3,y:a.y+.3};newSelection={type:"area",id:copy.id};return {...p,areas:[...(p.areas??[]),copy]};}
            if (sel.type === "electrical") {
              const src = (p.electricalPoints ?? []).find(
                (point) => point.id === sel.id,
              );
              if (!src) return p;
              const copy = {
                ...src,
                id: uid(),
                name: `${src.name} cópia`,
                offset: Math.min(0.98, src.offset + 0.08),
              };
              newSelection = { type: "electrical", id: copy.id };
              return {
                ...p,
                electricalPoints: [...(p.electricalPoints ?? []), copy],
              };
            }
            if (sel.type === "door" || sel.type === "window") {
              const src = p.openings.find((o) => o.id === sel.id);
              if (!src) return p;
              const copy = {
                ...src,
                id: uid(),
                name: `${src.name} cópia`,
                offset: Math.min(0.95, src.offset + 0.12),
              };
              newSelection = { type: copy.kind, id: copy.id };
              return { ...p, openings: [...p.openings, copy] };
            }
            if (sel.type === "furniture") {
              const src = p.furniture.find((f) => f.id === sel.id);
              if (!src) return p;
              const copy = {
                ...src,
                id: uid(),
                name: `${src.name} cópia`,
                x: src.x + 0.25,
                y: src.y + 0.25,
                zIndex: src.zIndex + 1,
              };
              newSelection = { type: "furniture", id: copy.id };
              return { ...p, furniture: [...p.furniture, copy] };
            }
            if (sel.type === "room") {
              const src = p.rooms.find((r) => r.id === sel.id);
              return src
                ? {
                    ...p,
                    rooms: [
                      ...p.rooms,
                      {
                        ...structuredClone(src),
                        locked: false,
                        id: uid(),
                        name: `${src.name} cópia`,
                        x: src.x + 0.3,
                        y: src.y + 0.3,
                      },
                    ],
                  }
                : p;
            }
            const src = p.walls.find((w) => w.id === sel.id);
            return src
              ? {
                  ...p,
                  walls: [
                    ...p.walls,
                    {
                      ...src,
                      id: uid(),
                      name: `${src.name} cópia`,
                      start: { x: src.start.x + 0.3, y: src.start.y + 0.3 },
                      end: { x: src.end.x + 0.3, y: src.end.y + 0.3 },
                    },
                  ],
                }
              : p;
          });
          if (newSelection) set({ selected: newSelection });
        },
        moveSelected: (dx, dy) => {
          const s = get();
          const p = s.projects.find((p) => p.id === s.activeProjectId),
            sel = s.selected;
          if (!p || !sel) return;
          if(sel.type==="area"){const a=p.areas?.find(a=>a.id===sel.id);if(a&&!a.locked)s.updateArea(a.id,{x:a.x+dx,y:a.y+dy});return;}
          if (sel.type === "electrical") {
            const point = (p.electricalPoints ?? []).find(
                (item) => item.id === sel.id,
              ),
              wall = point && p.walls.find((item) => item.id === point.wallId);
            if (point && wall) {
              const length = Math.hypot(
                wall.end.x - wall.start.x,
                wall.end.y - wall.start.y,
              );
              s.updateElectricalPoint(point.id, {
                offset: point.offset + (dx || dy) / length,
              });
            }
          } else if (sel.type === "door" || sel.type === "window") {
            const o = p.openings.find((o) => o.id === sel.id),
              w = o && p.walls.find((w) => w.id === o.wallId);
            if (o && w) {
              const len = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y);
              s.updateOpening(o.id, {
                offset: Math.max(
                  o.width / (2 * len),
                  Math.min(
                    1 - o.width / (2 * len),
                    o.offset + (dx || dy) / len,
                  ),
                ),
              });
            }
          } else if (sel.type === "furniture") {
            const f = p.furniture.find((f) => f.id === sel.id);
            if (f && !f.locked)
              s.updateFurniture(sel.id, { x: f.x + dx, y: f.y + dy });
          } else if (sel.type === "room") {
            const r = p.rooms.find((r) => r.id === sel.id);
            if (r) s.updateRoom(sel.id, { x: r.x + dx, y: r.y + dy });
          } else {
            const w = p.walls.find((w) => w.id === sel.id);
            if (w && s.wallSettings.ortho) {
              const result = planOrthoWallTranslation(p, w.id, dx, dy, s.wallSettings.connectedMode);
              if (result.error) { set({ movementWarning: result.error }); return; }
              mutate(() => result.project);
              set({ movementWarning: "" });
            } else if (w) {
              s.updateWall(sel.id, {
                start: { x: w.start.x + dx, y: w.start.y + dy },
                end: { x: w.end.x + dx, y: w.end.y + dy },
              });
            }
          }
        },
        undo: () =>
          set((s) => {
            const current = s.projects.find((p) => p.id === s.activeProjectId),
              previous = s.history.at(-1);
            if (!current || !previous) return s;
            return {
              projects: s.projects.map((p) =>
                p.id === current.id
                  ? { ...p, ...structuredClone(previous), updatedAt: now() }
                  : p,
              ),
              history: s.history.slice(0, -1),
              future: [snapshot(current), ...s.future],
              selected: null,
              offsetState: emptyOffset(),
            };
          }),
        redo: () =>
          set((s) => {
            const current = s.projects.find((p) => p.id === s.activeProjectId),
              next = s.future[0];
            if (!current || !next) return s;
            return {
              projects: s.projects.map((p) =>
                p.id === current.id
                  ? { ...p, ...structuredClone(next), updatedAt: now() }
                  : p,
              ),
              history: [...s.history, snapshot(current)],
              future: s.future.slice(1),
              selected: null,
              offsetState: emptyOffset(),
            };
          }),
        newProject: () =>
          set((s) => {
            const p = emptyProject(`Projeto ${s.projects.length + 1}`);
            return {
              projects: [...s.projects, syncAutoRooms(p, uid)],
              activeProjectId: p.id,
              selected: null,
              offsetState: emptyOffset(),
              history: [],
              future: [],
            };
          }),
        openProject: (activeProjectId) =>
          set({
            activeProjectId,
            selected: null,
            history: [],
            future: [],
            offsetState: emptyOffset(),
          }),
        renameProject: (name) =>
          set((s) => ({
            projects: s.projects.map((p) =>
              p.id === s.activeProjectId ? { ...p, name, updatedAt: now() } : p,
            ),
          })),
        deleteProject: (projectId) =>
          set((s) => {
            if (s.projects.length === 1) return s;
            const projects = s.projects.filter((p) => p.id !== projectId);
            return {
              projects,
              history: [], future: [],
              activeProjectId:
                s.activeProjectId === projectId
                  ? projects[0].id
                  : s.activeProjectId,
              selected: null,
              offsetState: emptyOffset(),
            };
          }),
        duplicateProject: (projectId) =>
          set((s) => {
            const source = s.projects.find((p) => p.id === projectId);
            if (!source) return s;
            const copy = {
              ...structuredClone(source),
              id: uid(),
              name: `${source.name} — cópia`,
              createdAt: now(),
              updatedAt: now(),
            };
            return {
              projects: [...s.projects, copy],
              activeProjectId: copy.id,
              history: [], future: [],
              selected: null,
              offsetState: emptyOffset(),
            };
          }),
        importProject: (project) => {
          validateVerticalBackup(project);
          if(project.areas!==undefined&&(!Array.isArray(project.areas)||!project.areas.every(validArea)||new Set(project.areas.map(a=>a.id)).size!==project.areas.length))throw Error("Áreas inválidas no backup.");
          set((s) => {
            const p = {
              ...project,
              furniture: project.furniture ?? [],
              openings: project.openings ?? [],
              measurements: project.measurements ?? [],
              electricalPoints: project.electricalPoints ?? [],
              electricalCircuits: project.electricalCircuits ?? [],
              electricalPaths: project.electricalPaths ?? [],
              layers: project.layers?.length
                ? project.layers
                : createDefaultLayers(),
              activeLayerId: project.activeLayerId ?? "walls",
              id: uid(),
              name: `${project.name} — importado`,
              updatedAt: now(),
            };
            return {
              projects: [...s.projects, syncAutoRooms(p, uid)],
              activeProjectId: p.id,
              history: [], future: [],
              selected: null,
              offsetState: emptyOffset(),
            };
          });
        },
        addProject: (project) =>
          set((s) => ({
            projects: [...s.projects, structuredClone(project)],
            activeProjectId: project.id,
            selected: null,
            offsetState: emptyOffset(),
            history: [],
            future: [],
          })),
      };
    },
    {
      name: "arqplan-projects",
      version: 12,
      storage: createJSONStorage(() => localStorage),
      migrate: (persisted: unknown) => {
        const raw = isRecord(persisted) ? persisted : {};
        const state = raw as Partial<Store>;
        const projects = sanitizePersistedProjects(state.projects);
        return {
          ...state,
          graphicsQuality: normalizeGraphicsQuality(state.graphicsQuality),
          transformSnap: state.transformSnap ?? 0.1,
          rotationSnap: state.rotationSnap ?? 15,
          selectedWallFace: null,
          customMaterials: state.customMaterials ?? [],
          recentMaterialIds: state.recentMaterialIds ?? [],
          plannedFurnitureTemplates: state.plannedFurnitureTemplates ?? [],
          pendingPlannedFurniture: null,
          floorBrush: null,
          copiedFloor: null,
          dimensionSettings:
            state.dimensionSettings ?? DEFAULT_DIMENSION_SETTINGS,
          humanizedSettingsByProject: state.humanizedSettingsByProject ?? {},
          wallSettings: state.wallSettings ?? DEFAULT_WALL_SETTINGS,
          projects: projects.map((project) => ({
            ...project,
            rooms: project.rooms.map((room) => ({
              ...room,
              floorFinish: room.floorFinish ?? null,
            })),
            walls: project.walls.map((wall) => ({
              ...wall,
              material: wall.material ?? "Alvenaria",
              faceMaterials: wall.faceMaterials ?? undefined,
            })),
            furniture: project.furniture ?? [],
            openings: project.openings ?? [],
            measurements: project.measurements ?? [],
            electricalPoints: (project.electricalPoints ?? []).map((point) => {
              const definition = getElectricalDefinition(point.definitionId);
              return {
                ...point,
                width: point.width ?? definition?.width ?? 0.1,
                height: point.height ?? definition?.height ?? 0.12,
                isOn: point.isOn ?? false,
                linkedLightIds: point.linkedLightIds ?? [],
              };
            }),
            electricalCircuits: project.electricalCircuits ?? [],
            electricalPaths: project.electricalPaths ?? [],
            layers: project.layers?.length
              ? project.layers
              : createDefaultLayers(),
            activeLayerId: project.activeLayerId ?? "walls",
          })),
        };
      },
      // Validate the saved quality even when the storage version is unchanged.
      merge: (persisted, current) => {
        const raw = isRecord(persisted) ? persisted : {};
        const saved = raw as Partial<Store>;
        const projects = sanitizePersistedProjects(saved.projects);
        const activeProjectId =
          typeof saved.activeProjectId === "string" &&
          projects.some((project) => project.id === saved.activeProjectId)
            ? saved.activeProjectId
            : projects[0]?.id;
        return {
          ...current,
          ...saved,
          projects: projects.length > 0 ? projects.map(p => syncAutoRooms(p, uid)) : current.projects,
          activeProjectId: projects.length > 0
            ? activeProjectId
            : current.activeProjectId,
          graphicsQuality: normalizeGraphicsQuality(saved?.graphicsQuality),
          offsetSettings: { ...DEFAULT_OFFSET_SETTINGS },
          offsetState: emptyOffset(),
        };
      },
      partialize: (state) => ({
        projects: state.projects,
        activeProjectId: state.activeProjectId,
        snap: state.snap,
        gridSize: state.gridSize,
        graphicsQuality: state.graphicsQuality,
        transformSnap: state.transformSnap,
        rotationSnap: state.rotationSnap,
        customMaterials: state.customMaterials,
        recentMaterialIds: state.recentMaterialIds,
        plannedFurnitureTemplates: state.plannedFurnitureTemplates,
        lastSavedAt: state.lastSavedAt,
        dimensionSettings: state.dimensionSettings,
        humanizedSettingsByProject: state.humanizedSettingsByProject,
        wallSettings: state.wallSettings,
      }),
    },
  ),
);

export const activeProject = (s: Store) =>
  s.projects.find((p) => p.id === s.activeProjectId) ?? s.projects[0];
