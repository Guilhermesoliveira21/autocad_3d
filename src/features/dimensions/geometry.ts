import type { DimensionSettings, Point, Room } from '../../types'
export const PPM = 80
export const distance = (a: Point,b: Point)=>Math.hypot(b.x-a.x,b.y-a.y)
export const formatMeasure=(meters:number,settings:DimensionSettings)=>{const factor=settings.unit==='m'?1:settings.unit==='cm'?100:1000;return `${(meters*factor).toLocaleString('pt-BR',{minimumFractionDigits:settings.decimals,maximumFractionDigits:settings.decimals})} ${settings.unit}`}
export const roomArea=(room:Pick<Room,'width'|'length'>)=>room.width*room.length
export const roomPerimeter=(room:Pick<Room,'width'|'length'>)=>2*(room.width+room.length)
