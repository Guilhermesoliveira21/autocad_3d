export type Point = { x: number; y: number }

export type WallSurfaceMaterial = { color: string; material: string; finish: 'Fosco' | 'Acetinado' | 'Semibrilho' | 'Brilhante' | 'Texturizado'; roughness: number; scale: number; rotation: number; groutColor: string; groutWidth: number }
export type Wall = { id: string; name: string; start: Point; end: Point; thickness: number; height: number; color: string; material: string; faceMaterials?: { front?: WallSurfaceMaterial; back?: WallSurfaceMaterial } }
export type WallSettings = { snapEnabled: boolean; angleIncrement: 1 | 5 | 15 | 30 | 45 | 90; lengthIncrement: .01 | .05 | .1 | .25 | .5; connectedMode: boolean }
export type FloorPattern = 'grid' | 'brick' | 'diagonal' | 'alternating' | 'herringbone' | 'chevron'
export type FloorFinish = { materialId: string; name: string; color: string; textureAssetId: string | null; tileWidth: number; tileLength: number; thickness: number; finish: string; groutColor: string; groutWidth: number; rotation: number; pattern: FloorPattern; brightness: number; roughness: number; pricePerSquareMeter: number }
export type Room = { id: string; name: string; x: number; y: number; width: number; length: number; color: string; floor: string; floorFinish: FloorFinish | null }
export type FurnitureKind = 'sofa' | 'bed' | 'table' | 'chair' | 'storage' | 'appliance' | 'sanitary' | 'plant' | 'rug' | 'light' | 'tv' | 'cabinet' | 'wardrobe' | 'sink' | 'stove' | 'refrigerator' | 'washer' | 'desk' | 'shelf' | 'mirror' | 'curtain' | 'electronics' | 'decor'
export type FurnitureCategory = 'Sala' | 'Jantar' | 'Quarto' | 'Cozinha' | 'Banheiro' | 'Lavanderia' | 'Varanda' | 'Escritório' | 'Hall' | 'Decoração' | 'Iluminação' | 'Equipamentos' | 'Planejados'
export type PlacementType = 'floor' | 'wall' | 'ceiling' | 'surface'
export type FurnitureDefinition = {
  id: string; name: string; category: FurnitureCategory; subcategory: string; description: string
  kind: FurnitureKind; style: string; thumbnail: string; icon2D: string; model3D: string
  width: number; depth: number; height: number; defaultWidth: number; defaultDepth: number; defaultHeight: number; defaultElevation: number
  color: string; secondaryColor: string; defaultColor: string; material: string; placementType: PlacementType
  materials: string[]; customizableProperties: string[]; tags: string[]
  modelFormat?: 'procedural' | 'gltf'; modelLicense?: string; modelSource?: string; origin?: 'center-floor' | 'center' | 'wall'; defaultRotation?: number
}
export type FurnitureInstance = { id: string; definitionId: string; roomId: string | null; name: string; category: FurnitureCategory; x: number; y: number; width: number; depth: number; height: number; elevation: number; rotation: number; color: string; secondaryColor: string; material: string; price: number; notes: string; productUrl: string; locked: boolean; lockAspectRatio: boolean; flipX: boolean; flipY: boolean; zIndex: number; placementType?: PlacementType; parentId?: string | null; texture?: string; customProperties?: Record<string, string | number | boolean> }
export type PlannedFurnitureConfig = { definitionId: string; name: string; width: number; depth: number; height: number; elevation: number; doors: number; drawers: number; shelves: number; dividers: number; modules: number; panelThickness: number; material: string; color: string; doorColor: string; handleType: string; doorOpen: number; drawerOpen: number }
export type PlannedFurnitureTemplate = PlannedFurnitureConfig & { id: string; createdAt: string; updatedAt: string }
export type OpeningKind = 'door' | 'window'
export type OpeningDefinition = { id: string; kind: OpeningKind; name: string; model: string; width: number; height: number; sillHeight: number; material: string; color: string; leaves: number }
export type WallOpeningBase = { id: string; definitionId: string; wallId: string; name: string; model: string; width: number; height: number; depth: number; offset: number; sillHeight: number; material: string; color: string; leaves: number; price: number; notes: string }
export type Door = WallOpeningBase & { kind: 'door'; openingType: 'swing' | 'sliding' | 'pivot'; openingSide: 'left' | 'right'; openingDirection: 'inside' | 'outside'; openAngle: number }
export type Window = WallOpeningBase & { kind: 'window'; openingType: 'sliding' | 'casement' | 'fixed' | 'awning'; glassType: 'clear' | 'smoked' | 'frosted' | 'reflective'; transparency: number }
export type WallOpening = Door | Window
export type ManualMeasurement = { id: string; start: Point; end: Point; label?: string }
export type ElectricalCategory = 'Tomadas' | 'Interruptores' | 'Iluminação' | 'Comunicação' | 'Climatização' | 'Quadros elétricos' | 'Equipamentos' | 'Infraestrutura'
export type ElectricalKind = 'outlet' | 'switch' | 'light' | 'communication' | 'climate' | 'panel' | 'equipment' | 'infrastructure'
export type ElectricalDefinition = { id: string; name: string; category: ElectricalCategory; kind: ElectricalKind; symbol: string; voltage: number; amperage: number; modules: number; elevation: number; width: number; height: number; color: string; material: string }
export type ElectricalPoint = { id: string; definitionId: string; wallId: string; roomId: string | null; circuitId: string | null; name: string; category: ElectricalCategory; kind: ElectricalKind; offset: number; side: 'inside' | 'outside'; elevation: number; voltage: number; amperage: number; modules: number; width: number; height: number; rotation: number; color: string; material: string; estimatedPower: number; price: number; notes: string; linkedLightIds: string[]; isOn: boolean }
export type ElectricalCircuit = { id: string; name: string; color: string; estimatedLoad: number; notes: string; panelId: string | null }
export type ElectricalPath = { id: string; name: string; circuitId: string | null; color: string; elevation: number; points: Point[] }
export type MaterialCategory = 'Porcelanatos' | 'Cerâmicas' | 'Pisos vinílicos' | 'Pisos laminados' | 'Madeiras' | 'MDF' | 'Mármore' | 'Granito' | 'Quartzo' | 'Pedras naturais' | 'Tintas' | 'Papel de parede' | 'Revestimentos' | 'Concreto' | 'Cimento queimado' | 'Vidros' | 'Metais' | 'Tecidos' | 'Couro' | 'Materiais personalizados'
export type PBRSettings = { roughness: number; metalness: number; normalScale: number; bumpScale: number; opacity: number; transmission: number; clearcoat: number; clearcoatRoughness: number; ior: number; emissiveColor: string; emissiveIntensity: number; aoIntensity: number }
export type TextureTransform = { repeatX: number; repeatY: number; rotation: number; flipX: boolean; flipY: boolean; brightness: number; contrast: number; saturation: number; cropX: number; cropY: number; cropWidth: number; cropHeight: number }
export type AssetReference = { id: string; mimeType: string; fileName: string; size: number; hash: string; width: number; height: number; createdAt: string }
export type CustomMaterial = { id: string; name: string; category: MaterialCategory; brand: string; manufacturer: string; model: string; color: string; finish: string; width: number; length: number; thickness: number; pricePerSquareMeter: number; pricePerUnit: number; areaPerBox: number; storeName: string; productUrl: string; description: string; notes: string; groutWidth: number; groutColor: string; textureAssetId: string | null; thumbnailAssetId: string | null; pbr: PBRSettings; transform: TextureTransform; favorite: boolean; builtIn: boolean; createdAt: string; updatedAt: string }
export type DimensionSettings = { visible: boolean; scope: 'all' | 'selected'; mode: 'internal' | 'external' | 'all'; showArea: boolean; showFurniture: boolean; showOpenings: boolean; show3D: boolean; lineColor: string; textColor: string; fontSize: number; offset: number; decimals: number; unit: 'm' | 'cm' | 'mm' }
export type Project = { id: string; name: string; createdAt: string; updatedAt: string; walls: Wall[]; rooms: Room[]; furniture: FurnitureInstance[]; openings: WallOpening[]; measurements: ManualMeasurement[]; electricalPoints: ElectricalPoint[]; electricalCircuits: ElectricalCircuit[]; electricalPaths: ElectricalPath[] }
export type Selection = { type: 'wall' | 'room' | 'furniture' | 'door' | 'window' | 'measurement' | 'electrical'; id: string } | null
export type Tool = 'select' | 'wall' | 'room' | 'pan' | 'measure' | 'place-furniture' | 'apply-floor'
