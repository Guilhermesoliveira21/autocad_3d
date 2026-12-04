import { useCallback, useState } from 'react'
import type { Point, Wall, WallSettings } from '../../types'
import { calculateWallAngle, calculateWallEndpoint, calculateWallLength, nearestConnection, snapWallEndpoint } from './wallGeometry'

export function useWallDrawing({walls,settings,addWall}:{walls:Wall[];settings:WallSettings;addWall:(start:Point,end:Point)=>void}){
  const [start,setStart]=useState<Point|null>(null)
  const [end,setEnd]=useState<Point|null>(null)
  const update=useCallback((point:Point,modifiers:{altKey:boolean;shiftKey:boolean})=>{
    if(!start)return
    const connection=settings.connectedMode&&!modifiers.altKey?nearestConnection(point,walls):undefined
    const target=connection??snapWallEndpoint(start,point,settings.angleIncrement,settings.lengthIncrement,!settings.snapEnabled||modifiers.altKey,modifiers.shiftKey)
    setEnd(target)
  },[start,settings,walls])
  const click=useCallback((point:Point,modifiers:{altKey:boolean;shiftKey:boolean})=>{
    if(!start){const connected=settings.connectedMode&&!modifiers.altKey?nearestConnection(point,walls):undefined;const origin=connected??point;setStart(origin);setEnd(origin);return}
    const connection=settings.connectedMode&&!modifiers.altKey?nearestConnection(point,walls):undefined
    const target=connection??snapWallEndpoint(start,point,settings.angleIncrement,settings.lengthIncrement,!settings.snapEnabled||modifiers.altKey,modifiers.shiftKey)
    if(calculateWallLength({start,end:target})>=.1){addWall(start,target);setStart(target);setEnd(target)}
  },[start,settings,walls,addWall])
  const confirm=useCallback(()=>{if(start&&end&&calculateWallLength({start,end})>=.1){addWall(start,end);setStart(end);setEnd(end)}},[start,end,addWall])
  const cancel=useCallback(()=>{setStart(null);setEnd(null)},[])
  const setLength=useCallback((length:number)=>{if(start&&end)setEnd(calculateWallEndpoint(start,Math.max(.1,length),calculateWallAngle({start,end})))},[start,end])
  const setAngle=useCallback((angle:number)=>{if(start&&end)setEnd(calculateWallEndpoint(start,Math.max(.1,calculateWallLength({start,end})),angle))},[start,end])
  return {start,end,active:!!start,length:start&&end?calculateWallLength({start,end}):0,angle:start&&end?calculateWallAngle({start,end}):0,click,update,confirm,cancel,setLength,setAngle}
}
