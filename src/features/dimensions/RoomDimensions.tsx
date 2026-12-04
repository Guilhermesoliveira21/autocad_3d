import type { DimensionSettings, Room } from '../../types'
import { DimensionLine } from './DimensionLine'
import { formatMeasure, PPM } from './geometry'

export type RoomSide='top'|'bottom'|'left'|'right'
export function RoomDimensions({room,scale,settings,onEdit}:{room:Room;scale:number;settings:DimensionSettings;onEdit:(side:RoomSide)=>void}){
  const x=room.x*PPM,y=room.y*PPM,w=room.width*PPM,h=room.length*PPM,o=settings.offset*PPM
  return <><DimensionLine start={{x,y}} end={{x:x+w,y}} normal={{x:0,y:-1}} offset={o} label={formatMeasure(room.width,settings)} scale={scale} color={settings.lineColor} textColor={settings.textColor} fontSize={settings.fontSize} onEdit={()=>onEdit('top')}/><DimensionLine start={{x,y:y+h}} end={{x:x+w,y:y+h}} normal={{x:0,y:1}} offset={o} label={formatMeasure(room.width,settings)} scale={scale} color={settings.lineColor} textColor={settings.textColor} fontSize={settings.fontSize} onEdit={()=>onEdit('bottom')}/><DimensionLine start={{x,y}} end={{x,y:y+h}} normal={{x:-1,y:0}} offset={o} label={formatMeasure(room.length,settings)} scale={scale} color={settings.lineColor} textColor={settings.textColor} fontSize={settings.fontSize} onEdit={()=>onEdit('left')}/><DimensionLine start={{x:x+w,y}} end={{x:x+w,y:y+h}} normal={{x:1,y:0}} offset={o} label={formatMeasure(room.length,settings)} scale={scale} color={settings.lineColor} textColor={settings.textColor} fontSize={settings.fontSize} onEdit={()=>onEdit('right')}/></>
}
