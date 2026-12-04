export type Point = { x: number; y: number }

export type Wall = { id: string; name: string; start: Point; end: Point; thickness: number; height: number; color: string; material: string }
export type WallSettings = { snapEnabled: boolean; angleIncrement: 1 | 5 | 15 | 30 | 45 | 90; lengthIncrement: .01 | .05 | .1 | .25 | .5; connectedMode: boolean }
export type Room = { id: string; name: string; x: number; y: number; width: number; length: number; color: string; floor: string }
export type FurnitureKind = 'sofa' | 'bed' | 'table' | 'chair' | 'storage' | 'appliance' | 'sanitary' | 'plant' | 'rug' | 'light' | 'tv' | 'cabinet' | 'wardrobe' | 'sink' | 'stove' | 'refrigerator' | 'washer' | 'desk' | 'shelf' | 'mirror' | 'curtain' | 'electronics' | 'decor'
export type FurnitureCategory = 'Sala' | 'Jantar' | 'Quarto' | 'Cozinha' | 'Banheiro' | 'Lavanderia' | 'Varanda' | 'Escritório' | 'Hall' | 'Decoração' | 'Iluminação' | 'Equipamentos' | 'Planejados'
export type PlacementType = 'floor' | 'wall' | 'ceiling' | 'surface'
export type FurnitureDefinition = {
  id: string; name: string; category: FurnitureCategory; subcategory: string; description: string
  kind: FurnitureKind; style: string; thumbnail: string; icon2D: string; model3D: string
  width: number; depth: number; height: number; defaultWidth: number; defaultDepth: number; defaultHeight: number; defaultElevation: number
  color: string; secondaryColor: string; defaultColor: string; material: string; placementType: PlacementType
  materials: string[]; customizableProperties: string[]; tags: string[]
}
export type FurnitureInstance = { id: string; definitionId: string; roomId: string | null; name: string; category: FurnitureCategory; x: number; y: number; width: number; depth: number; height: number; elevation: number; rotation: number; color: string; secondaryColor: string; material: string; price: number; notes: string; productUrl: string; locked: boolean; lockAspectRatio: boolean; flipX: boolean; flipY: boolean; zIndex: number; placementType?: PlacementType; parentId?: string | null; texture?: string; customProperties?: Record<string, string | number | boolean> }
export type OpeningKind = 'door' | 'window'
export type OpeningDefinition = { id: string; kind: OpeningKind; name: string; model: string; width: number; height: number; sillHeight: number; material: string; color: string; leaves: number }
export type WallOpeningBase = { id: string; definitionId: string; wallId: string; name: string; model: string; width: number; height: number; depth: number; offset: number; sillHeight: number; material: string; color: string; leaves: number; price: number; notes: string }
export type Door = WallOpeningBase & { kind: 'door'; openingType: 'swing' | 'sliding' | 'pivot'; openingSide: 'left' | 'right'; openingDirection: 'inside' | 'outside'; openAngle: number }
export type Window = WallOpeningBase & { kind: 'window'; openingType: 'sliding' | 'casement' | 'fixed' | 'awning'; glassType: 'clear' | 'smoked' | 'frosted' | 'reflective'; transparency: number }
export type WallOpening = Door | Window
export type ManualMeasurement = { id: string; start: Point; end: Point; label?: string }
export type DimensionSettings = { visible: boolean; scope: 'all' | 'selected'; mode: 'internal' | 'external' | 'all'; showArea: boolean; showFurniture: boolean; showOpenings: boolean; show3D: boolean; lineColor: string; textColor: string; fontSize: number; offset: number; decimals: number; unit: 'm' | 'cm' | 'mm' }
export type Project = { id: string; name: string; createdAt: string; updatedAt: string; walls: Wall[]; rooms: Room[]; furniture: FurnitureInstance[]; openings: WallOpening[]; measurements: ManualMeasurement[] }
export type Selection = { type: 'wall' | 'room' | 'furniture' | 'door' | 'window' | 'measurement'; id: string } | null
export type Tool = 'select' | 'wall' | 'room' | 'pan' | 'measure'
