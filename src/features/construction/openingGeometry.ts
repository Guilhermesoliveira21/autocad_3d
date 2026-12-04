import type { OpeningDefinition, Point, Wall, WallOpening } from '../../types'

export type WallProjection = { wall: Wall; offset: number; distance: number; point: Point; length: number }

export const wallLength = (wall: Wall) => Math.hypot(wall.end.x-wall.start.x,wall.end.y-wall.start.y)

export function projectPointToWall(point: Point, wall: Wall): WallProjection | null {
  const dx=wall.end.x-wall.start.x,dy=wall.end.y-wall.start.y,lengthSq=dx*dx+dy*dy
  if(!Number.isFinite(lengthSq)||lengthSq<=1e-8)return null
  const offset=Math.max(0,Math.min(1,((point.x-wall.start.x)*dx+(point.y-wall.start.y)*dy)/lengthSq))
  const projected={x:wall.start.x+dx*offset,y:wall.start.y+dy*offset}
  return {wall,offset,distance:Math.hypot(point.x-projected.x,point.y-projected.y),point:projected,length:Math.sqrt(lengthSq)}
}

export function findNearestWall(point: Point, walls: Wall[]) {
  let best:WallProjection|undefined
  for(const wall of walls){const projection=projectPointToWall(point,wall);if(projection&&(!best||projection.distance<best.distance))best=projection}
  return best
}

export const openingMargin=(width:number,length:number)=>width/(2*length)+.025/length
export const clampOpeningOffset=(offset:number,width:number,length:number)=>{const margin=openingMargin(width,length);return Math.max(margin,Math.min(1-margin,offset))}

export function openingOverlap(openings:WallOpening[],wallId:string,offset:number,width:number,length:number,excludeId?:string){return openings.some(opening=>opening.id!==excludeId&&opening.wallId===wallId&&Math.abs(opening.offset-offset)*length<(opening.width+width)/2+.04)}

export function validateOpeningPlacement(definition:Pick<OpeningDefinition,'width'|'height'>,projection:WallProjection,openings:WallOpening[],excludeId?:string){
  if(!Number.isFinite(definition.width)||!Number.isFinite(definition.height)||definition.width<=0||definition.height<=0)return {valid:false,message:'As dimensões da abertura são inválidas.',offset:projection.offset}
  if(definition.width+.1>projection.length)return {valid:false,message:'A parede é menor que a abertura escolhida.',offset:projection.offset}
  const offset=clampOpeningOffset(projection.offset,definition.width,projection.length)
  if(openingOverlap(openings,projection.wall.id,offset,definition.width,projection.length,excludeId))return {valid:false,message:'Já existe uma abertura nessa posição.',offset}
  return {valid:true,message:'',offset}
}

export function isRenderableOpening(opening:WallOpening|undefined,wall:Wall|undefined){
  if(!opening||!wall||!opening.id||opening.wallId!==wall.id)return false
  const length=wallLength(wall)
  return Number.isFinite(length)&&length>.01&&Number.isFinite(opening.offset)&&opening.offset>=0&&opening.offset<=1&&Number.isFinite(opening.width)&&opening.width>0&&Number.isFinite(opening.height)&&opening.height>0&&Number.isFinite(wall.start.x)&&Number.isFinite(wall.start.y)&&Number.isFinite(wall.end.x)&&Number.isFinite(wall.end.y)
}
