import type { VerticalModel } from "./features/vertical/model";
import type { DocumentationSettings } from "./features/documentation/model";

export type Point = { x: number; y: number };

export type SurfaceMaps = { normalAssetId?: string | null; roughnessAssetId?: string | null };

export type WallSurfaceMaterial = SurfaceMaps & {
  color: string;
  material: string;
  finish: "Fosco" | "Acetinado" | "Semibrilho" | "Brilhante" | "Texturizado";
  roughness: number;
  scale: number;
  rotation: number;
  groutColor: string;
  groutWidth: number;
  // Optional for backward compatibility; dimensions in metres.
  materialId?: string;
  textureAssetId?: string | null;
  pbr?: Partial<PBRSettings>;
  tileWidth?: number;
  tileHeight?: number;
  pattern?: FloorPattern;
  transform?: Partial<TextureTransform>;
};

export type WallBaseboard = {
  enabled: boolean;
  height: number;
  thickness: number;
  color: string;
  material: string;
};

export type WallTopCap = {
  enabled: boolean;
  color: string;
  roughness?: number;
};

export type LayerLineStyle = "solid" | "dashed" | "dotted";
export type DrawingLayer = {
  id: string;
  name: string;
  color: string;
  visible2D: boolean;
  visible3D: boolean;
  locked: boolean;
  order: number;
  lineWidth: number;
  lineStyle: LayerLineStyle;
  parentId: string | null;
  builtIn: boolean;
};
export type LayeredEntity = { layerId?: string };
export type Wall = LayeredEntity & {
  id: string;
  name: string;
  start: Point;
  end: Point;
  thickness: number;
  height: number;
  color: string;
  material: string;
  faceMaterials?: { front?: WallSurfaceMaterial; back?: WallSurfaceMaterial };
  baseboards?: { front?: WallBaseboard; back?: WallBaseboard };
  topCap?: WallTopCap;
};
export type WallSettings = {
  snapEnabled: boolean;
  angleIncrement: 1 | 5 | 15 | 30 | 45 | 90;
  lengthIncrement: 0.01 | 0.05 | 0.1 | 0.25 | 0.5;
  connectedMode: boolean;
  ortho?: boolean;
  osnap?: boolean;
};
export type FloorPattern =
  | "grid"
  | "brick"
  | "diagonal"
  | "alternating"
  | "herringbone"
  | "chevron";
export type FloorFinish = SurfaceMaps & {
  pbr?: Partial<PBRSettings>;
  materialId: string;
  name: string;
  color: string;
  textureAssetId: string | null;
  tileWidth: number;
  tileLength: number;
  thickness: number;
  finish: string;
  groutColor: string;
  groutWidth: number;
  rotation: number;
  pattern: FloorPattern;
  brightness: number;
  roughness: number;
  pricePerSquareMeter: number;
};
export type Room = LayeredEntity & {
  source?: "walls";
  boundaryWallIds?: string[];
  locked?: boolean;
  showDimensions?: boolean;
  cutouts?: import("./features/geometry/roomShape").Cutout[];
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  length: number;
  color: string;
  floor: string;
  floorFinish: FloorFinish | null;
};
export type FurnitureKind =
  | "sofa"
  | "bed"
  | "table"
  | "chair"
  | "storage"
  | "appliance"
  | "sanitary"
  | "plant"
  | "rug"
  | "light"
  | "tv"
  | "cabinet"
  | "wardrobe"
  | "sink"
  | "stove"
  | "refrigerator"
  | "washer"
  | "desk"
  | "shelf"
  | "mirror"
  | "curtain"
  | "electronics"
  | "decor";
export type FurnitureCategory =
  | "Sala"
  | "Jantar"
  | "Quarto"
  | "Cozinha"
  | "Banheiro"
  | "Lavanderia"
  | "Varanda"
  | "Escritório"
  | "Hall"
  | "Decoração"
  | "Iluminação"
  | "Equipamentos"
  | "Planejados"
  | "Cenários";
export type PlacementType = "floor" | "wall" | "ceiling" | "surface";
export type FurnitureDefinition = {
  id: string;
  name: string;
  category: FurnitureCategory;
  subcategory: string;
  description: string;
  kind: FurnitureKind;
  style: string;
  thumbnail: string;
  icon2D: string;
  model3D: string;
  width: number;
  depth: number;
  height: number;
  defaultWidth: number;
  defaultDepth: number;
  defaultHeight: number;
  defaultElevation: number;
  color: string;
  image2D?: string;
  secondaryColor: string;
  defaultColor: string;
  material: string;
  placementType: PlacementType;
  materials: string[];
  customizableProperties: string[];
  tags: string[];
  modelFormat?: "procedural" | "gltf" | "glb";
  modelLicense?: string;
  modelSource?: string;
  origin?: "center-floor" | "center" | "wall";
  defaultRotation?: number;
  assetAuthor?: string;
  assetSourceUrl?: string;
  redistributable?: boolean;
  attributionRequired?: boolean;
  geometrySignature?: string;
};
export type FurnitureInstance = LayeredEntity & {
  id: string;
  definitionId: string;
  roomId: string | null;
  name: string;
  category: FurnitureCategory;
  x: number;
  y: number;
  width: number;
  depth: number;
  height: number;
  elevation: number;
  rotation: number;
  color: string;
  secondaryColor: string;
  material: string;
  price: number;
  notes: string;
  productUrl: string;
  locked: boolean;
  lockAspectRatio: boolean;
  flipX: boolean;
  flipY: boolean;
  zIndex: number;
  placementType?: PlacementType;
  parentId?: string | null;
  texture?: string;
  customProperties?: Record<string, string | number | boolean>;
};
export type PlannedShelf = { id: string; bay: number; height: number };
export type PlannedPart = { id: string; name: string; kind: "panel" | "shelf" | "divider" | "door" | "drawer"; x: number; y: number; z: number; width: number; height: number; depth: number };
export type PlannedFurnitureConfig = {
  freeParts?: PlannedPart[];
  placementLayout?: { shape: "I" | "L" | "U"; main: number; left: number; right: number; overrides?: Record<string, { width?: number; height?: number; doors?: number; drawers?: number; shelves?: number }> };
  interiorShelves?: PlannedShelf[];
  definitionId: string;
  name: string;
  width: number;
  depth: number;
  height: number;
  elevation: number;
  doors: number;
  drawers: number;
  shelves: number;
  dividers: number;
  modules: number;
  panelThickness: number;
  material: string;
  doorMaterial?: string;
  handleMaterial?: string;
  color: string;
  doorColor: string;
  handleType: string;
  doorOpen: number;
  drawerOpen: number;
};
export type PlannedFurnitureTemplate = PlannedFurnitureConfig & {
  id: string;
  createdAt: string;
  updatedAt: string;
};
export type OpeningKind = "door" | "window";
export type OpeningDefinition = {
  id: string;
  kind: OpeningKind;
  name: string;
  model: string;
  width: number;
  height: number;
  sillHeight: number;
  material: string;
  color: string;
  leaves: number;
};
export type WallOpeningBase = LayeredEntity & {
  id: string;
  definitionId: string;
  wallId: string;
  name: string;
  model: string;
  width: number;
  height: number;
  depth: number;
  offset: number;
  sillHeight: number;
  material: string;
  color: string;
  leaves: number;
  price: number;
  notes: string;
};
export type Door = WallOpeningBase & {
  kind: "door";
  openingType: "swing" | "sliding" | "pivot";
  openingSide: "left" | "right";
  openingDirection: "inside" | "outside";
  openAngle: number;
};
export type Window = WallOpeningBase & {
  kind: "window";
  openingType: "sliding" | "casement" | "fixed" | "awning";
  glassType: "clear" | "smoked" | "frosted" | "reflective";
  transparency: number;
};
export type WallOpening = Door | Window;
export type ManualMeasurement = LayeredEntity & {
  id: string;
  start: Point;
  end: Point;
  label?: string;
};
export type ElectricalCategory =
  | "Tomadas"
  | "Interruptores"
  | "Iluminação"
  | "Comunicação"
  | "Climatização"
  | "Quadros elétricos"
  | "Equipamentos"
  | "Infraestrutura";
export type ElectricalKind =
  | "outlet"
  | "switch"
  | "light"
  | "communication"
  | "climate"
  | "panel"
  | "equipment"
  | "infrastructure";
export type ElectricalDefinition = {
  id: string;
  name: string;
  category: ElectricalCategory;
  kind: ElectricalKind;
  symbol: string;
  voltage: number;
  amperage: number;
  modules: number;
  elevation: number;
  width: number;
  height: number;
  color: string;
  material: string;
};
export type ElectricalPoint = LayeredEntity & {
  id: string;
  definitionId: string;
  wallId: string;
  roomId: string | null;
  circuitId: string | null;
  name: string;
  category: ElectricalCategory;
  kind: ElectricalKind;
  offset: number;
  side: "inside" | "outside";
  elevation: number;
  voltage: number;
  amperage: number;
  modules: number;
  width: number;
  height: number;
  rotation: number;
  color: string;
  material: string;
  estimatedPower: number;
  price: number;
  notes: string;
  linkedLightIds: string[];
  isOn: boolean;
};
export type ElectricalCircuit = {
  id: string;
  name: string;
  color: string;
  estimatedLoad: number;
  notes: string;
  panelId: string | null;
};
export type ElectricalPath = LayeredEntity & {
  id: string;
  name: string;
  circuitId: string | null;
  color: string;
  elevation: number;
  points: Point[];
};
export type MaterialCategory =
  | "Porcelanatos"
  | "Cerâmicas"
  | "Pisos vinílicos"
  | "Pisos laminados"
  | "Madeiras"
  | "MDF"
  | "Mármore"
  | "Granito"
  | "Quartzo"
  | "Pedras naturais"
  | "Tintas"
  | "Papel de parede"
  | "Revestimentos"
  | "Concreto"
  | "Cimento queimado"
  | "Vidros"
  | "Metais"
  | "Tecidos"
  | "Couro"
  | "Materiais personalizados";
export type PBRSettings = {
  roughness: number;
  metalness: number;
  normalScale: number;
  bumpScale: number;
  opacity: number;
  transmission: number;
  clearcoat: number;
  clearcoatRoughness: number;
  ior: number;
  emissiveColor: string;
  emissiveIntensity: number;
  aoIntensity: number;
};
export type TextureTransform = {
  repeatX: number;
  repeatY: number;
  rotation: number;
  flipX: boolean;
  flipY: boolean;
  brightness: number;
  contrast: number;
  saturation: number;
  cropX: number;
  cropY: number;
  cropWidth: number;
  cropHeight: number;
};
export type AssetReference = {
  id: string;
  mimeType: string;
  fileName: string;
  size: number;
  hash: string;
  width: number;
  height: number;
  createdAt: string;
};
export type CustomMaterial = SurfaceMaps & {
  id: string;
  name: string;
  category: MaterialCategory;
  brand: string;
  manufacturer: string;
  model: string;
  color: string;
  finish: string;
  width: number;
  length: number;
  thickness: number;
  pricePerSquareMeter: number;
  pricePerUnit: number;
  areaPerBox: number;
  storeName: string;
  productUrl: string;
  description: string;
  notes: string;
  groutWidth: number;
  groutColor: string;
  textureAssetId: string | null;
  thumbnailAssetId: string | null;
  pbr: PBRSettings;
  transform: TextureTransform;
  favorite: boolean;
  builtIn: boolean;
  createdAt: string;
  updatedAt: string;
};
export type DimensionSettings = {
  visible: boolean;
  scope: "all" | "selected";
  mode: "internal" | "external" | "all";
  showArea: boolean;
  showFurniture: boolean;
  showOpenings: boolean;
  show3D: boolean;
  lineColor: string;
  textColor: string;
  fontSize: number;
  offset: number;
  decimals: number;
  unit: "m" | "cm" | "mm";
};
export type Area = {
  id: string;
  name: string;
  kind: "terrain" | "construction" | "external" | "garden" | "reference";
  x: number; y: number; width: number; length: number;
  cutouts?: import("./features/geometry/roomShape").Cutout[];
  locked: boolean; showDimensions: boolean; showBoundary: boolean; warnOutside: boolean;
};
export type Project = {
  areas?: Area[];
  vertical?: VerticalModel;
  documentation?: DocumentationSettings;
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  walls: Wall[];
  rooms: Room[];
  furniture: FurnitureInstance[];
  openings: WallOpening[];
  measurements: ManualMeasurement[];
  electricalPoints: ElectricalPoint[];
  electricalCircuits: ElectricalCircuit[];
  electricalPaths: ElectricalPath[];
  layers?: DrawingLayer[];
  activeLayerId?: string;
};
export type Selection = {
  type:
    | "wall"
    | "room"
    | "area"
    | "furniture"
    | "door"
    | "window"
    | "measurement"
    | "electrical";
  id: string;
} | null;
export type Tool =
  | "select"
  | "wall"
  | "room"
  | "pan"
  | "measure"
  | "place-furniture"
  | "apply-floor"
  | "offset"
  | "cad"
  | "room-cut"
  | "area"
  | "area-cut";

/* =========================================
   CAD OFFSET TOOL
========================================= */

export type OffsetMode = "wall" | "contour";

export type OffsetSide = "left" | "right";

export type OffsetReference = "center" | "face";

export type OffsetStep = "select-source" | "select-side";

export type OffsetSettings = {
  distance: number;
  mode: OffsetMode;
  reference: OffsetReference;
  repeat: boolean;
  copyOpenings: boolean;
  distanceMode?: "fixed" | "through";
  eraseSource?: boolean;
  layerMode?: "source" | "current";
};

export type OffsetPreview = {
  sourceWallId: string;
  start: Point;
  end: Point;
  distance: number;
  side: OffsetSide;
  valid: boolean;
  error?: string;
};

export type OffsetState = {
  step: OffsetStep;
  sourceWallId: string | null;
  preview: OffsetPreview | null;
};
