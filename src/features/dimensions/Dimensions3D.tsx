import { memo, useEffect, useMemo } from 'react'
import { CanvasTexture, LinearFilter, SRGBColorSpace } from 'three'
import type { DimensionSettings, Room, Wall } from '../../types'
import { formatMeasure } from './geometry'

function DimensionSprite({ position, title, detail, compact = false }: { position:[number,number,number];title:string;detail?:string;compact?:boolean }) {
  const texture=useMemo(()=>{const canvas=document.createElement('canvas'),context=canvas.getContext('2d');canvas.width=compact?768:512;canvas.height=128;if(!context)return null;context.fillStyle='#173d32e8';context.beginPath();context.roundRect(4,4,canvas.width-8,canvas.height-8,24);context.fill();context.strokeStyle='#73d7b5';context.lineWidth=3;context.stroke();context.fillStyle='#f8fafc';context.textAlign='center';context.textBaseline='middle';context.font=`700 ${detail?38:42}px Inter, Arial, sans-serif`;context.fillText(title,canvas.width/2,detail?43:64);if(detail){context.fillStyle='#cddbd6';context.font='500 28px Inter, Arial, sans-serif';context.fillText(detail,canvas.width/2,91)}const value=new CanvasTexture(canvas);value.colorSpace=SRGBColorSpace;value.minFilter=LinearFilter;value.magFilter=LinearFilter;value.needsUpdate=true;return value},[compact,detail,title])
  useEffect(()=>()=>texture?.dispose(),[texture])
  if(!texture)return null
  return <sprite position={position} scale={[compact?2.6:1.85,.46,1]} renderOrder={20}><spriteMaterial map={texture} transparent depthTest={false} depthWrite={false}/></sprite>
}

export const Dimensions3D = memo(function Dimensions3D({rooms,walls,settings}:{rooms:Room[];walls:Wall[];settings:DimensionSettings}) {
  if(!settings.visible||!settings.show3D)return null
  const showRooms=settings.mode!=='external',showWalls=settings.mode!=='internal'
  return <>{showRooms&&rooms.map(room=><DimensionSprite key={room.id} position={[room.x+room.width/2,.22,room.y+room.length/2]} title={room.name} detail={`${formatMeasure(room.width,settings)} × ${formatMeasure(room.length,settings)}`}/>)}{showWalls&&walls.map(wall=>{const length=Math.hypot(wall.end.x-wall.start.x,wall.end.y-wall.start.y);return <DimensionSprite key={wall.id} compact position={[(wall.start.x+wall.end.x)/2,wall.height+.18,(wall.start.y+wall.end.y)/2]} title={`${formatMeasure(length,settings)} · h ${formatMeasure(wall.height,settings)}`}/>})}</>
})
