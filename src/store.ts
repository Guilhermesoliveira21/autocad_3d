import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { CustomMaterial, DimensionSettings, Door, ElectricalCircuit, ElectricalPoint, FloorFinish, FurnitureInstance, ManualMeasurement, PlannedFurnitureConfig, PlannedFurnitureTemplate, Point, Project, Room, Selection, Tool, Wall, WallOpening, WallSettings, WallSurfaceMaterial, Window } from './types'
import { getDefinition } from './features/furniture/catalog'
import { getOpeningDefinition } from './features/construction/openingsCatalog'
import { clampOpeningOffset, openingOverlap, wallLength } from './features/construction/openingGeometry'
import { moveRoom, movementWarning, moveWallPerpendicular, resizeRoomSide, type RoomSide } from './features/movement/planMovement'
import { replaceWallEndpoint, translateWall, updateConnectedWalls, validateWallGeometry, wallFromLengthAndAngle, type FixedEndpoint, type WallEndpoint } from './features/walls/wallGeometry'
import { getElectricalDefinition } from './features/electrical/catalog/electricalCatalog'
import { findNearestWall } from './features/construction/openingGeometry'

const uid = () => crypto.randomUUID()
const now = () => new Date().toISOString()
const plannedProperties=(config:PlannedFurnitureConfig):Record<string,string|number|boolean>=>({planned:true,doors:config.doors,drawers:config.drawers,shelves:config.shelves,dividers:config.dividers,modules:config.modules,panelThickness:config.panelThickness,handleType:config.handleType,doorOpen:config.doorOpen,drawerOpen:config.drawerOpen})
const emptyProject = (name = 'Projeto sem nome'): Project => ({ id: uid(), name, createdAt: now(), updatedAt: now(), walls: [], rooms: [], furniture: [], openings: [], measurements: [], electricalPoints: [], electricalCircuits: [], electricalPaths: [] })
type Snapshot = Pick<Project, 'walls' | 'rooms' | 'furniture' | 'openings' | 'measurements' | 'electricalPoints' | 'electricalCircuits' | 'electricalPaths'>
export const DEFAULT_DIMENSION_SETTINGS: DimensionSettings = { visible: true, scope: 'all', mode: 'internal', showArea: true, showFurniture: true, showOpenings: true, show3D: true, lineColor: '#64736e', textColor: '#34443e', fontSize: 11, offset: .28, decimals: 2, unit: 'm' }
export const DEFAULT_WALL_SETTINGS: WallSettings = { snapEnabled: true, angleIncrement: 15, lengthIncrement: .05, connectedMode: true }
type Store = {
  projects: Project[]; activeProjectId: string; selected: Selection; selectedWallFace: 'front' | 'back' | null; tool: Tool; snap: boolean; gridSize: number
  graphicsQuality: 'performance' | 'balanced' | 'high'; transformSnap: 0 | .01 | .05 | .1 | .25 | .5; rotationSnap: 0 | 5 | 15 | 30 | 45
  editor3DTool: 'select' | 'translate' | 'rotate' | 'scale' | 'navigate' | 'paint' | 'floor'; wallPaintBrush: WallSurfaceMaterial | null
  customMaterials: CustomMaterial[]; recentMaterialIds: string[]
  plannedFurnitureTemplates: PlannedFurnitureTemplate[]; pendingPlannedFurniture: PlannedFurnitureConfig | null; floorBrush: FloorFinish | null; copiedFloor: FloorFinish | null
  dimensionSettings: DimensionSettings
  wallSettings: WallSettings
  history: Snapshot[]; future: Snapshot[]; lastSavedAt: string
  interactionSnapshot: Snapshot | null; movementWarning: string
  setTool: (tool: Tool) => void; setSelected: (selected: Selection) => void; setSnap: (snap: boolean) => void
  setSelectedWallFace: (face: 'front' | 'back' | null) => void; setGraphicsQuality: (quality: Store['graphicsQuality']) => void; setTransformSnap: (snap: Store['transformSnap']) => void; setRotationSnap: (snap: Store['rotationSnap']) => void
  setEditor3DTool: (tool: Store['editor3DTool']) => void; setWallPaintBrush: (brush: WallSurfaceMaterial | null) => void
  updateWallSettings: (patch: Partial<WallSettings>) => void
  addWall: (start: Point, end: Point) => void; addRoom: (room: Omit<Room, 'id' | 'name' | 'color' | 'floor' | 'floorFinish'>) => void
  updateWall: (id: string, patch: Partial<Wall>) => void; updateRoom: (id: string, patch: Partial<Room>) => void
  updateWalls: (ids: string[], patch: Partial<Wall>) => void
  updateWallFace: (id: string, face: 'front' | 'back', patch: Partial<WallSurfaceMaterial>) => void
  addFurniture: (definitionId: string, x?: number, y?: number) => void; updateFurniture: (id: string, patch: Partial<FurnitureInstance>) => void
  bringFurniture: (id: string, direction: 'front' | 'back') => void
  addOpening: (definitionId: string, x?: number, y?: number) => { ok: boolean; message: string }; updateOpening: (id: string, patch: Partial<WallOpening>) => void
  addElectricalPoint: (definitionId: string, x?: number, y?: number) => { ok: boolean; message: string }; updateElectricalPoint: (id: string, patch: Partial<ElectricalPoint>) => void
  addElectricalCircuit: (name?: string) => void; updateElectricalCircuit: (id: string, patch: Partial<ElectricalCircuit>) => void
  addMeasurement: (start: Point, end: Point) => void; updateDimensionSettings: (patch: Partial<DimensionSettings>) => void
  removeSelected: () => void; duplicateSelected: () => void; moveSelected: (dx: number, dy: number) => void
  beginInteraction: () => void; previewRoomMove: (id: string, x: number, y: number) => void
  previewRoomResize: (id: string, side: RoomSide, coordinate: number) => void
  previewWallMove: (id: string, dx: number, dy: number) => void
  previewWallEndpoint: (id: string, endpoint: WallEndpoint, point: Point, connected: boolean) => void
  previewWallTranslate: (id: string, dx: number, dy: number, connected: boolean) => void
  previewFurnitureTransform: (id: string, patch: Pick<Partial<FurnitureInstance>, 'x' | 'y' | 'elevation' | 'rotation' | 'width' | 'depth' | 'height'>) => void
  setWallMetrics: (id: string, length: number, angle: number, fixed: FixedEndpoint, connected: boolean) => boolean
  commitInteraction: () => void; cancelInteraction: () => void; clearMovementWarning: () => void
  undo: () => void; redo: () => void; newProject: () => void; openProject: (id: string) => void
  renameProject: (name: string) => void; deleteProject: (id: string) => void; duplicateProject: (id: string) => void
  importProject: (project: Project) => void
  addProject: (project: Project) => void
  saveCustomMaterial: (material: CustomMaterial) => void; removeCustomMaterial: (id: string) => void
  duplicateCustomMaterial: (id: string) => void; toggleMaterialFavorite: (id: string) => void; markMaterialRecent: (id: string) => void
  startPlannedFurniturePlacement: (config: PlannedFurnitureConfig) => void; placePendingPlannedFurniture: (x: number, y: number) => void
  savePlannedFurnitureTemplate: (config: PlannedFurnitureConfig) => void; updatePlannedFurniture: (id: string, config: PlannedFurnitureConfig) => void
  startFloorApplication: (floor: FloorFinish) => void; applyFloorToRoom: (roomId: string, floor?: FloorFinish) => void; updateRoomFloor: (roomId: string, patch: Partial<FloorFinish>) => void
  applyFloorToAllRooms: (floor: FloorFinish) => void; copyRoomFloor: (roomId: string) => void; removeRoomFloor: (roomId: string) => void
}
const initial = emptyProject('Casa dos sonhos')
const snapshot = (p: Project): Snapshot => structuredClone({ walls: p.walls, rooms: p.rooms, furniture: p.furniture ?? [], openings: p.openings ?? [], measurements: p.measurements ?? [], electricalPoints: p.electricalPoints ?? [], electricalCircuits: p.electricalCircuits ?? [], electricalPaths: p.electricalPaths ?? [] })

export const usePlanStore = create<Store>()(persist((set, get) => {
  const mutate = (fn: (p: Project) => Project) => set((s) => {
    const current = s.projects.find((p) => p.id === s.activeProjectId)
    if (!current) return s
    const updated = { ...fn(current), updatedAt: now() }
    return { projects: s.projects.map((p) => p.id === updated.id ? updated : p), history: [...s.history.slice(-49), snapshot(current)], future: [], lastSavedAt: now() }
  })
  return {
    projects: [initial], activeProjectId: initial.id, selected: null, selectedWallFace: null, tool: 'select', snap: true, gridSize: 40, graphicsQuality: 'balanced', transformSnap: .1, rotationSnap: 15, editor3DTool:'select',wallPaintBrush:null,customMaterials: [], recentMaterialIds: [], plannedFurnitureTemplates: [], pendingPlannedFurniture: null, floorBrush: null, copiedFloor: null, dimensionSettings: DEFAULT_DIMENSION_SETTINGS, wallSettings: DEFAULT_WALL_SETTINGS,
    history: [], future: [], lastSavedAt: now(), interactionSnapshot: null, movementWarning: '',
    setTool: (tool) => set(state=>({tool,pendingPlannedFurniture:tool==='place-furniture'?state.pendingPlannedFurniture:null,floorBrush:tool==='apply-floor'?state.floorBrush:null})), setSelected: (selected) => set({ selected, ...(!selected || selected.type !== 'wall' ? { selectedWallFace: null } : {}) }), setSnap: (snap) => set({ snap }),
    setSelectedWallFace: (selectedWallFace) => set({ selectedWallFace }), setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }), setTransformSnap: (transformSnap) => set({ transformSnap }), setRotationSnap: (rotationSnap) => set({ rotationSnap }),
    setEditor3DTool: (editor3DTool) => set({editor3DTool}),setWallPaintBrush:(wallPaintBrush)=>set({wallPaintBrush}),
    updateDimensionSettings: (patch) => set(s => ({ dimensionSettings: { ...s.dimensionSettings, ...patch } })),
    updateWallSettings: (patch) => set(s => ({ wallSettings: { ...s.wallSettings, ...patch } })),
    beginInteraction: () => set(s => {
      if (s.interactionSnapshot) return s
      const current = s.projects.find(p => p.id === s.activeProjectId)
      return current ? { interactionSnapshot: snapshot(current), movementWarning: '' } : s
    }),
    previewRoomMove: (roomId, x, y) => set(s => {
      const current = s.projects.find(p => p.id === s.activeProjectId)
      if (!current) return s
      const updated = moveRoom(current, roomId, x, y)
      return { projects: s.projects.map(p => p.id === updated.id ? updated : p) }
    }),
    previewRoomResize: (roomId, side, coordinate) => set(s => {
      const current = s.projects.find(p => p.id === s.activeProjectId)
      if (!current) return s
      const updated = resizeRoomSide(current, roomId, side, coordinate)
      return { projects: s.projects.map(p => p.id === updated.id ? updated : p) }
    }),
    previewWallMove: (wallId, dx, dy) => set(s => {
      const current = s.projects.find(p => p.id === s.activeProjectId)
      if (!current) return s
      const updated = moveWallPerpendicular(current, wallId, dx, dy)
      return { projects: s.projects.map(p => p.id === updated.id ? updated : p) }
    }),
    previewWallEndpoint: (wallId, endpoint, point, connected) => set(s => {
      const current = s.projects.find(p => p.id === s.activeProjectId)
      if (!current) return s
      const updated = replaceWallEndpoint(current, wallId, endpoint, point, connected)
      return { projects: s.projects.map(p => p.id === updated.id ? updated : p) }
    }),
    previewWallTranslate: (wallId, dx, dy, connected) => set(s => {
      const current = s.projects.find(p => p.id === s.activeProjectId)
      if (!current) return s
      const updated = translateWall(current, wallId, dx, dy, connected)
      return { projects: s.projects.map(p => p.id === updated.id ? updated : p) }
    }),
    previewFurnitureTransform: (furnitureId, patch) => set(s => {
      const current = s.projects.find(p => p.id === s.activeProjectId)
      if (!current) return s
      const x = patch.x, y = patch.y
      const rooms = current.rooms
      return { projects: s.projects.map(project => project.id !== current.id ? project : { ...project, furniture: project.furniture.map(item => { if (item.id !== furnitureId) return item; const nextX = x ?? item.x, nextY = y ?? item.y, room = rooms.find(value => nextX >= value.x && nextX <= value.x + value.width && nextY >= value.y && nextY <= value.y + value.length); return { ...item, ...patch, elevation: Math.max(0, patch.elevation ?? item.elevation), roomId: room?.id ?? null } }) }) }
    }),
    setWallMetrics: (wallId, length, angle, fixed, connected) => {
      const state = get(), project = state.projects.find(p => p.id === state.activeProjectId), wall = project?.walls.find(item => item.id === wallId)
      if (!project || !wall) return false
      const nextWall = wallFromLengthAndAngle(wall, length, angle, fixed)
      const error = validateWallGeometry(project, nextWall)
      if (error) { set({ movementWarning: error }); return false }
      mutate(p => {
        const oldPoint = fixed === 'start' ? wall.end : wall.start
        const newPoint = fixed === 'start' ? nextWall.end : nextWall.start
        let next = { ...p, walls: p.walls.map(item => item.id === wallId ? nextWall : item) }
        if (connected) next = updateConnectedWalls(next, wallId, oldPoint, newPoint)
        return next
      })
      return true
    },
    commitInteraction: () => set(s => {
      const before = s.interactionSnapshot
      const current = s.projects.find(p => p.id === s.activeProjectId)
      if (!before || !current) return { interactionSnapshot: null }
      const changed = JSON.stringify(before) !== JSON.stringify(snapshot(current))
      const timestamp = now()
      return {
        interactionSnapshot: null,
        movementWarning: movementWarning(current),
        ...(changed ? {
          projects: s.projects.map(p => p.id === current.id ? { ...p, updatedAt: timestamp } : p),
          history: [...s.history.slice(-49), before],
          future: [],
          lastSavedAt: timestamp,
        } : {}),
      }
    }),
    cancelInteraction: () => set(s => {
      const before = s.interactionSnapshot
      if (!before) return s
      return {
        interactionSnapshot: null,
        movementWarning: '',
        projects: s.projects.map(p => p.id === s.activeProjectId ? { ...p, ...structuredClone(before) } : p),
      }
    }),
    clearMovementWarning: () => set({ movementWarning: '' }),
    saveCustomMaterial: (material) => set(state=>({customMaterials:state.customMaterials.some(item=>item.id===material.id)?state.customMaterials.map(item=>item.id===material.id?{...material,builtIn:false,updatedAt:now()}:item):[...state.customMaterials,{...material,builtIn:false,createdAt:material.createdAt||now(),updatedAt:now()}],recentMaterialIds:[material.id,...state.recentMaterialIds.filter(id=>id!==material.id)].slice(0,12),lastSavedAt:now()})),
    removeCustomMaterial: (id) => set(state=>({customMaterials:state.customMaterials.filter(item=>item.id!==id),recentMaterialIds:state.recentMaterialIds.filter(item=>item!==id),lastSavedAt:now()})),
    duplicateCustomMaterial: (id) => set(state=>{const source=state.customMaterials.find(item=>item.id===id);if(!source)return state;const timestamp=now(),copy={...structuredClone(source),id:uid(),name:`${source.name} cópia`,favorite:false,createdAt:timestamp,updatedAt:timestamp};return{customMaterials:[...state.customMaterials,copy],recentMaterialIds:[copy.id,...state.recentMaterialIds].slice(0,12),lastSavedAt:timestamp}}),
    toggleMaterialFavorite: (id) => set(state=>({customMaterials:state.customMaterials.map(item=>item.id===id?{...item,favorite:!item.favorite,updatedAt:now()}:item)})),
    markMaterialRecent: (id) => set(state=>({recentMaterialIds:[id,...state.recentMaterialIds.filter(item=>item!==id)].slice(0,12)})),
    startPlannedFurniturePlacement: (config) => set({pendingPlannedFurniture:structuredClone(config),tool:'place-furniture',selected:null}),
    placePendingPlannedFurniture: (x,y) => {const state=get(),config=state.pendingPlannedFurniture,project=state.projects.find(p=>p.id===state.activeProjectId);if(!config||!project)return;const room=project.rooms.find(item=>x>=item.x&&x<=item.x+item.width&&y>=item.y&&y<=item.y+item.length);if(!room){set({movementWarning:'Posicione o móvel dentro de um cômodo.'});return}const id=uid();mutate(p=>{const furniture:FurnitureInstance={id,definitionId:config.definitionId,roomId:room.id,name:config.name,category:'Planejados',x,y,width:config.width,depth:config.depth,height:config.height,elevation:config.elevation,rotation:0,color:config.color,secondaryColor:config.doorColor,material:config.material,price:0,notes:'',productUrl:'',locked:false,lockAspectRatio:false,flipX:false,flipY:false,zIndex:p.furniture.length,placementType:'floor',parentId:null,texture:'',customProperties:plannedProperties(config)};return{...p,furniture:[...p.furniture,furniture]}});set({pendingPlannedFurniture:null,tool:'select',selected:{type:'furniture',id}})},
    savePlannedFurnitureTemplate: (config) => set(state=>{const timestamp=now(),template:PlannedFurnitureTemplate={...structuredClone(config),id:uid(),createdAt:timestamp,updatedAt:timestamp};return{plannedFurnitureTemplates:[...state.plannedFurnitureTemplates,template],lastSavedAt:timestamp}}),
    updatePlannedFurniture: (id,config) => mutate(p=>({...p,furniture:p.furniture.map(item=>item.id===id?{...item,definitionId:config.definitionId,name:config.name,width:config.width,depth:config.depth,height:config.height,elevation:config.elevation,color:config.color,secondaryColor:config.doorColor,material:config.material,lockAspectRatio:false,customProperties:plannedProperties(config)}:item)})),
    startFloorApplication: (floor) => set({floorBrush:structuredClone(floor),tool:'apply-floor',selected:null}),
    applyFloorToRoom: (roomId,floor) => {const selected=floor??get().floorBrush;if(!selected)return;mutate(p=>({...p,rooms:p.rooms.map(room=>room.id===roomId?{...room,floor:selected.name,color:selected.color,floorFinish:structuredClone(selected)}:room)}));set({selected:{type:'room',id:roomId}})},
    updateRoomFloor: (roomId,patch) => mutate(p=>({...p,rooms:p.rooms.map(room=>room.id===roomId&&room.floorFinish?{...room,color:patch.color??room.color,floor:patch.name??room.floor,floorFinish:{...room.floorFinish,...patch}}:room)})),
    applyFloorToAllRooms: (floor) => mutate(p=>({...p,rooms:p.rooms.map(room=>({...room,floor:floor.name,color:floor.color,floorFinish:structuredClone(floor)}))})),
    copyRoomFloor: (roomId) => {const project=get().projects.find(p=>p.id===get().activeProjectId),floor=project?.rooms.find(room=>room.id===roomId)?.floorFinish;if(floor)set({copiedFloor:structuredClone(floor),floorBrush:structuredClone(floor),tool:'apply-floor'})},
    removeRoomFloor: (roomId) => mutate(p=>({...p,rooms:p.rooms.map(room=>room.id===roomId?{...room,floor:'Padrão',color:'#dce8e5',floorFinish:null}:room)})),
    addWall: (start, end) => mutate((p) => ({ ...p, walls: [...p.walls, { id: uid(), name: `Parede ${p.walls.length + 1}`, start, end, thickness: .15, height: 2.7, color: '#d8d5cd', material: 'Alvenaria' }] })),
    addRoom: (room) => mutate((p) => ({ ...p, rooms: [...p.rooms, { ...room, id: uid(), name: `Cômodo ${p.rooms.length + 1}`, color: '#dce8e5', floor: 'Madeira natural', floorFinish: null }] })),
    updateWall: (wallId, patch) => mutate((p) => ({ ...p, walls: p.walls.map((w) => w.id === wallId ? { ...w, ...patch } : w) })),
    updateWalls: (wallIds, patch) => { const ids = new Set(wallIds); mutate(project => ({ ...project, walls: project.walls.map(wall => ids.has(wall.id) ? { ...wall, ...patch } : wall) })) },
    updateWallFace: (wallId, face, patch) => { const state=get(),project=state.projects.find(item=>item.id===state.activeProjectId),wall=project?.walls.find(item=>item.id===wallId),current=wall?.faceMaterials?.[face]??(wall?{color:wall.color,material:wall.material,finish:'Fosco' as const,roughness:.86,scale:1,rotation:0,groutColor:'#d8d2c8',groutWidth:.002}:null);mutate(value => ({ ...value, walls: value.walls.map(item => item.id===wallId&&current?{...item,faceMaterials:{...item.faceMaterials,[face]:{...current,...patch}}}:item) }));if(current&&state.editor3DTool==='paint'&&state.selected?.type==='wall'&&state.selected.id===wallId&&state.selectedWallFace===face)set({wallPaintBrush:{...current,...patch}}) },
    updateRoom: (roomId, patch) => mutate((p) => ({ ...p, rooms: p.rooms.map((r) => r.id === roomId ? { ...r, ...patch } : r) })),
    addFurniture: (definitionId, px, py) => { const def = getDefinition(definitionId); if (!def) return; let createdId = ''; mutate((p) => { const selectedRoom = get().selected?.type === 'room' ? p.rooms.find(r => r.id === get().selected?.id) : undefined; const x = px ?? (selectedRoom ? selectedRoom.x + selectedRoom.width / 2 : 2), y = py ?? (selectedRoom ? selectedRoom.y + selectedRoom.length / 2 : 2); const room = p.rooms.find(r => x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.length); createdId = uid(); const furniture: FurnitureInstance = { id: createdId, definitionId, roomId: room?.id ?? null, name: def.name, category: def.category, x, y, width: def.defaultWidth, depth: def.defaultDepth, height: def.defaultHeight, elevation: def.defaultElevation, rotation: 0, color: def.defaultColor, secondaryColor: def.secondaryColor, material: def.material, price: 0, notes: '', productUrl: '', locked: false, lockAspectRatio: true, flipX: false, flipY: false, zIndex: p.furniture.length, placementType: def.placementType, parentId: null, texture: '', customProperties: {} }; return { ...p, furniture: [...p.furniture, furniture] } }); set({ selected: { type: 'furniture', id: createdId }, tool: 'select' }) },
    updateFurniture: (furnitureId, patch) => mutate((p) => ({ ...p, furniture: p.furniture.map((f) => { if (f.id !== furnitureId) return f; const x = patch.x ?? f.x, y = patch.y ?? f.y; const room = (patch.x !== undefined || patch.y !== undefined) ? p.rooms.find(r => x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.length) : undefined; return { ...f, ...patch, ...(patch.x !== undefined || patch.y !== undefined ? { roomId: room?.id ?? null } : {}) } }) })),
    bringFurniture: (furnitureId, direction) => mutate((p) => ({ ...p, furniture: p.furniture.map((f) => f.id === furnitureId ? { ...f, zIndex: direction === 'front' ? Math.max(...p.furniture.map(i => i.zIndex), 0) + 1 : Math.min(...p.furniture.map(i => i.zIndex), 0) - 1 } : f) })),
    addOpening: (definitionId, x, y) => {
      const def = getOpeningDefinition(definitionId), state = get(), project = state.projects.find(p => p.id === state.activeProjectId)
      if (!def || !project || !project.walls.length) return { ok: false, message: 'Desenhe uma parede antes de instalar a abertura.' }
      const preferredWall = state.selected?.type === 'wall' ? project.walls.find(w => w.id === state.selected?.id) : undefined
      let best: { wall: Wall; offset: number; distance: number } | undefined
      for (const wall of preferredWall && x === undefined ? [preferredWall] : project.walls) {
        const dx = wall.end.x-wall.start.x, dy = wall.end.y-wall.start.y, lengthSq = dx*dx+dy*dy
        if (!lengthSq) continue
        const px = x ?? (wall.start.x+wall.end.x)/2, py = y ?? (wall.start.y+wall.end.y)/2
        const offset = Math.max(0,Math.min(1,((px-wall.start.x)*dx+(py-wall.start.y)*dy)/lengthSq))
        const distance = Math.hypot(px-(wall.start.x+dx*offset),py-(wall.start.y+dy*offset))
        if (!best || distance < best.distance) best = { wall, offset, distance }
      }
      if (!best || (x !== undefined && best.distance > .75)) return { ok: false, message: 'Aproxime o item de uma parede.' }
      const length = Math.hypot(best.wall.end.x-best.wall.start.x,best.wall.end.y-best.wall.start.y)
      if (def.width+.1 > length) return { ok: false, message: 'A parede é menor que a abertura escolhida.' }
      const margin = def.width/(2*length)+.025/length, offset = Math.max(margin,Math.min(1-margin,best.offset))
      const overlap = (project.openings??[]).some(o => o.wallId === best!.wall.id && Math.abs(o.offset-offset)*length < (o.width+def.width)/2+.04)
      if (overlap) return { ok: false, message: 'Já existe uma abertura nessa posição.' }
      const base = { id: uid(), definitionId, wallId: best.wall.id, name: def.name, model: def.model, width: def.width, height: def.height, depth: best.wall.thickness, offset, sillHeight: def.sillHeight, material: def.material, color: def.color, leaves: def.leaves, price: 0, notes: '' }
      const created: WallOpening = def.kind === 'door' ? { ...base, kind: 'door', openingType: def.model.includes('Desliz') ? 'sliding' : def.model.includes('Pivot') ? 'pivot' : 'swing', openingSide: 'left', openingDirection: 'inside', openAngle: 0 } as Door : { ...base, kind: 'window', openingType: def.model.includes('Fixa') ? 'fixed' : def.model.includes('Maxim') ? 'awning' : 'sliding', glassType: 'clear', transparency: .38 } as Window
      mutate(p => ({ ...p, openings: [...(p.openings??[]), created] })); set({ selected: { type: created.kind, id: created.id }, tool: 'select' })
      return { ok: true, message: `${def.name} instalada.` }
    },
    updateOpening: (openingId, patch) => {
      const state=get(),project=state.projects.find(p=>p.id===state.activeProjectId),opening=project?.openings.find(item=>item.id===openingId),wall=opening&&project?.walls.find(item=>item.id===opening.wallId)
      if(!project||!opening||!wall)return
      const candidate={...opening,...patch} as WallOpening,length=wallLength(wall)
      if(!Number.isFinite(candidate.width)||candidate.width<=0||candidate.width+.1>length){set({movementWarning:'A abertura não cabe no comprimento disponível da parede.'});return}
      if(!Number.isFinite(candidate.height)||candidate.height<=0||candidate.sillHeight<0||candidate.sillHeight+candidate.height>wall.height+.001){set({movementWarning:'A altura da abertura ultrapassa os limites da parede.'});return}
      const offset=clampOpeningOffset(candidate.offset,candidate.width,length)
      if(openingOverlap(project.openings,candidate.wallId,offset,candidate.width,length,candidate.id)){set({movementWarning:'A abertura colidiria com outra porta ou janela.'});return}
      mutate(p=>({...p,openings:p.openings.map(item=>item.id===openingId?{...candidate,offset}:item)}))
    },
    addElectricalPoint: (definitionId, x, y) => {
      const definition=getElectricalDefinition(definitionId),state=get(),project=state.projects.find(p=>p.id===state.activeProjectId)
      if(!definition||!project||!project.walls.length)return{ok:false,message:'Desenhe uma parede antes de instalar o componente.'}
      const selectedWall=state.selected?.type==='wall'?project.walls.find(w=>w.id===state.selected?.id):undefined
      const projection=findNearestWall({x:x??(selectedWall?(selectedWall.start.x+selectedWall.end.x)/2:2),y:y??(selectedWall?(selectedWall.start.y+selectedWall.end.y)/2:2)},selectedWall&&x===undefined?[selectedWall]:project.walls)
      if(!projection||(x!==undefined&&projection.distance>.75))return{ok:false,message:'Aproxime o componente de uma parede.'}
      const offset=Math.max(.02,Math.min(.98,projection.offset)),world={x:projection.wall.start.x+(projection.wall.end.x-projection.wall.start.x)*offset,y:projection.wall.start.y+(projection.wall.end.y-projection.wall.start.y)*offset}
      const room=project.rooms.find(r=>world.x>=r.x&&world.x<=r.x+r.width&&world.y>=r.y&&world.y<=r.y+r.length)
      const id=uid(),created:ElectricalPoint={id,definitionId,wallId:projection.wall.id,roomId:room?.id??null,circuitId:null,name:definition.name,category:definition.category,kind:definition.kind,offset,side:'inside',elevation:definition.elevation,voltage:definition.voltage,amperage:definition.amperage,modules:definition.modules,width:definition.width,height:definition.height,rotation:0,color:definition.color,material:definition.material,estimatedPower:0,price:0,notes:'',linkedLightIds:[],isOn:false}
      mutate(p=>({...p,electricalPoints:[...(p.electricalPoints??[]),created]}));set({selected:{type:'electrical',id},tool:'select'});return{ok:true,message:`${definition.name} instalado.`}
    },
    updateElectricalPoint: (id, patch) => mutate(p=>({...p,electricalPoints:(p.electricalPoints??[]).map(point=>point.id===id?{...point,...patch,offset:Math.max(.02,Math.min(.98,patch.offset??point.offset)),elevation:Math.max(0,patch.elevation??point.elevation)}:point)})),
    addElectricalCircuit: (name) => mutate(p=>{const circuit:ElectricalCircuit={id:uid(),name:name?.trim()||`C${String((p.electricalCircuits?.length??0)+1).padStart(2,'0')} — Novo circuito`,color:'#2b78c5',estimatedLoad:0,notes:'',panelId:null};return{...p,electricalCircuits:[...(p.electricalCircuits??[]),circuit]}}),
    updateElectricalCircuit: (id, patch) => mutate(p=>({...p,electricalCircuits:(p.electricalCircuits??[]).map(circuit=>circuit.id===id?{...circuit,...patch}:circuit)})),
    addMeasurement: (start, end) => { const measurement: ManualMeasurement = { id: uid(), start, end }; mutate(p => ({ ...p, measurements: [...(p.measurements??[]), measurement] })); set({ selected: { type: 'measurement', id: measurement.id } }) },
    removeSelected: () => { const sel = get().selected; if (!sel) return; mutate((p) => sel.type === 'wall' ? { ...p, walls: p.walls.filter((w) => w.id !== sel.id), openings: p.openings.filter(o => o.wallId !== sel.id), electricalPoints: (p.electricalPoints??[]).filter(point=>point.wallId!==sel.id) } : sel.type === 'room' ? { ...p, rooms: p.rooms.filter((r) => r.id !== sel.id), furniture: p.furniture.map(f => f.roomId === sel.id ? { ...f, roomId: null } : f), electricalPoints:(p.electricalPoints??[]).map(point=>point.roomId===sel.id?{...point,roomId:null}:point) } : sel.type === 'furniture' ? { ...p, furniture: p.furniture.filter(f => f.id !== sel.id) } : sel.type === 'measurement' ? { ...p, measurements: p.measurements.filter(m=>m.id!==sel.id) } : sel.type === 'electrical' ? { ...p, electricalPoints:(p.electricalPoints??[]).filter(point=>point.id!==sel.id) } : { ...p, openings: p.openings.filter(o => o.id !== sel.id) }); set({ selected: null }) },
    duplicateSelected: () => { const sel = get().selected; if (!sel) return; let newSelection: Selection = null; mutate((p) => {
      if(sel.type==='electrical'){const src=(p.electricalPoints??[]).find(point=>point.id===sel.id);if(!src)return p;const copy={...src,id:uid(),name:`${src.name} cópia`,offset:Math.min(.98,src.offset+.08)};newSelection={type:'electrical',id:copy.id};return{...p,electricalPoints:[...(p.electricalPoints??[]),copy]}}
      if (sel.type === 'door' || sel.type === 'window') { const src = p.openings.find(o => o.id === sel.id); if (!src) return p; const copy = { ...src, id: uid(), name: `${src.name} cópia`, offset: Math.min(.95,src.offset+.12) }; newSelection = { type: copy.kind, id: copy.id }; return { ...p, openings: [...p.openings,copy] } }
      if (sel.type === 'furniture') { const src = p.furniture.find(f => f.id === sel.id); if (!src) return p; const copy = { ...src, id: uid(), name: `${src.name} cópia`, x: src.x + .25, y: src.y + .25, zIndex: src.zIndex + 1 }; newSelection = { type: 'furniture', id: copy.id }; return { ...p, furniture: [...p.furniture, copy] } }
      if (sel.type === 'room') { const src = p.rooms.find((r) => r.id === sel.id); return src ? { ...p, rooms: [...p.rooms, { ...src, id: uid(), name: `${src.name} cópia`, x: src.x + .3, y: src.y + .3 }] } : p }
      const src = p.walls.find((w) => w.id === sel.id); return src ? { ...p, walls: [...p.walls, { ...src, id: uid(), name: `${src.name} cópia`, start: { x: src.start.x + .3, y: src.start.y + .3 }, end: { x: src.end.x + .3, y: src.end.y + .3 } }] } : p
    }); if (newSelection) set({ selected: newSelection }) },
    moveSelected: (dx, dy) => { const s = get(); const p = s.projects.find(p => p.id === s.activeProjectId), sel = s.selected; if (!p || !sel) return; if(sel.type==='electrical'){const point=(p.electricalPoints??[]).find(item=>item.id===sel.id),wall=point&&p.walls.find(item=>item.id===point.wallId);if(point&&wall){const length=Math.hypot(wall.end.x-wall.start.x,wall.end.y-wall.start.y);s.updateElectricalPoint(point.id,{offset:point.offset+(dx||dy)/length})}} else if (sel.type === 'door' || sel.type === 'window') { const o=p.openings.find(o=>o.id===sel.id),w=o&&p.walls.find(w=>w.id===o.wallId); if(o&&w){const len=Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y);s.updateOpening(o.id,{offset:Math.max(o.width/(2*len),Math.min(1-o.width/(2*len),o.offset+(dx||dy)/len))})} } else if (sel.type === 'furniture') { const f = p.furniture.find(f => f.id === sel.id); if (f && !f.locked) s.updateFurniture(sel.id, { x: f.x + dx, y: f.y + dy }) } else if (sel.type === 'room') { const r = p.rooms.find(r => r.id === sel.id); if (r) s.updateRoom(sel.id, { x: r.x + dx, y: r.y + dy }) } else { const w = p.walls.find(w => w.id === sel.id); if (w) s.updateWall(sel.id, { start: { x: w.start.x + dx, y: w.start.y + dy }, end: { x: w.end.x + dx, y: w.end.y + dy } }) } },
    undo: () => set((s) => { const current = s.projects.find(p => p.id === s.activeProjectId), previous = s.history.at(-1); if (!current || !previous) return s; return { projects: s.projects.map(p => p.id === current.id ? { ...p, ...structuredClone(previous), updatedAt: now() } : p), history: s.history.slice(0, -1), future: [snapshot(current), ...s.future], selected: null } }),
    redo: () => set((s) => { const current = s.projects.find(p => p.id === s.activeProjectId), next = s.future[0]; if (!current || !next) return s; return { projects: s.projects.map(p => p.id === current.id ? { ...p, ...structuredClone(next), updatedAt: now() } : p), history: [...s.history, snapshot(current)], future: s.future.slice(1), selected: null } }),
    newProject: () => set((s) => { const p = emptyProject(`Projeto ${s.projects.length + 1}`); return { projects: [...s.projects, p], activeProjectId: p.id, selected: null, history: [], future: [] } }),
    openProject: (activeProjectId) => set({ activeProjectId, selected: null, history: [], future: [] }),
    renameProject: (name) => set((s) => ({ projects: s.projects.map(p => p.id === s.activeProjectId ? { ...p, name, updatedAt: now() } : p) })),
    deleteProject: (projectId) => set((s) => { if (s.projects.length === 1) return s; const projects = s.projects.filter(p => p.id !== projectId); return { projects, activeProjectId: s.activeProjectId === projectId ? projects[0].id : s.activeProjectId, selected: null } }),
    duplicateProject: (projectId) => set((s) => { const source = s.projects.find(p => p.id === projectId); if (!source) return s; const copy = { ...structuredClone(source), id: uid(), name: `${source.name} — cópia`, createdAt: now(), updatedAt: now() }; return { projects: [...s.projects, copy], activeProjectId: copy.id, selected: null } }),
    importProject: (project) => set((s) => { const p = { ...project, furniture: project.furniture ?? [], openings: project.openings ?? [], measurements: project.measurements ?? [], electricalPoints: project.electricalPoints ?? [], electricalCircuits: project.electricalCircuits ?? [], electricalPaths: project.electricalPaths ?? [], id: uid(), name: `${project.name} — importado`, updatedAt: now() }; return { projects: [...s.projects, p], activeProjectId: p.id, selected: null } }),
    addProject: (project) => set((s) => ({ projects: [...s.projects, structuredClone(project)], activeProjectId: project.id, selected: null, history: [], future: [] })),
  }
}, {
  name: 'arqplan-projects', version: 10, storage: createJSONStorage(() => localStorage),
  migrate: (persisted: unknown) => { const state = persisted as Store; return { ...state, graphicsQuality:state.graphicsQuality??'balanced',transformSnap:state.transformSnap??.1,rotationSnap:state.rotationSnap??15,selectedWallFace:null,customMaterials:state.customMaterials??[],recentMaterialIds:state.recentMaterialIds??[],plannedFurnitureTemplates:state.plannedFurnitureTemplates??[],pendingPlannedFurniture:null,floorBrush:null,copiedFloor:null,dimensionSettings:state.dimensionSettings??DEFAULT_DIMENSION_SETTINGS,wallSettings:state.wallSettings??DEFAULT_WALL_SETTINGS,projects:state.projects.map(project=>({...project,rooms:project.rooms.map(room=>({...room,floorFinish:room.floorFinish??null})),walls:project.walls.map(wall=>({...wall,material:wall.material??'Alvenaria',faceMaterials:wall.faceMaterials??undefined})),furniture:project.furniture??[],openings:project.openings??[],measurements:project.measurements??[],electricalPoints:(project.electricalPoints??[]).map(point=>{const definition=getElectricalDefinition(point.definitionId);return{...point,width:point.width??definition?.width??.1,height:point.height??definition?.height??.12,isOn:point.isOn??false,linkedLightIds:point.linkedLightIds??[]}}),electricalCircuits:project.electricalCircuits??[],electricalPaths:project.electricalPaths??[]})) } },
  partialize: (state) => ({ projects:state.projects,activeProjectId:state.activeProjectId,snap:state.snap,gridSize:state.gridSize,graphicsQuality:state.graphicsQuality,transformSnap:state.transformSnap,rotationSnap:state.rotationSnap,customMaterials:state.customMaterials,recentMaterialIds:state.recentMaterialIds,plannedFurnitureTemplates:state.plannedFurnitureTemplates,lastSavedAt:state.lastSavedAt,dimensionSettings:state.dimensionSettings,wallSettings:state.wallSettings }),
}))

export const activeProject = (s: Store) => s.projects.find((p) => p.id === s.activeProjectId) ?? s.projects[0]
