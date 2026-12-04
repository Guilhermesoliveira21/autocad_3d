import { Arc, Circle, Group, Line, Rect, Text } from 'react-konva'
import type Konva from 'konva'
import { usePlanStore } from '../../store'
import type { Door, Wall, WallOpening } from '../../types'
import { clampOpeningOffset, isRenderableOpening, projectPointToWall, wallLength } from './openingGeometry'

const PPM=80

function DoorDrawing({door,width,thickness}:{door:Door;width:number;thickness:number}){
  if(door.openingType==='sliding')return <>
    <Line points={[-width/2,-thickness*.3,width/2,-thickness*.3]} stroke={door.color} strokeWidth={5}/>
    <Line points={[-width/2,thickness*.3,width/2,thickness*.3]} stroke={door.color} strokeWidth={2}/>
    <Circle x={width*.34} y={-thickness*.3} radius={2} fill="#3b4743"/>
  </>
  const hinge=door.openingSide==='left'?-width/2:width/2
  const direction=door.openingSide==='left'?1:-1
  const vertical=door.openingDirection==='inside'?1:-1
  const arcRotation=door.openingSide==='left'?(vertical>0?0:-90):(vertical>0?90:180)
  return <>
    <Line points={[hinge,0,hinge+direction*width*.72,vertical*width*.7]} stroke={door.color} strokeWidth={5} lineCap="round"/>
    <Circle x={hinge} radius={3} fill={door.color}/>
    <Arc x={hinge} y={0} innerRadius={width-1} outerRadius={width} angle={90} rotation={arcRotation} fill="#71817b" opacity={.72}/>
  </>
}

function WindowDrawing({opening,width,thickness}:{opening:Extract<WallOpening,{kind:'window'}>;width:number;thickness:number}){
  return <>
    <Rect x={-width/2} y={-thickness*.34} width={width} height={thickness*.68} fill="#b9dfe3" opacity={.72}/>
    <Line points={[-width/2,-thickness*.36,width/2,-thickness*.36]} stroke={opening.color} strokeWidth={3}/>
    <Line points={[-width/2,thickness*.36,width/2,thickness*.36]} stroke={opening.color} strokeWidth={3}/>
    {Array.from({length:Math.max(0,opening.leaves-1)},(_,index)=><Line key={`leaf-${index}`} points={[-width/2+width/opening.leaves*(index+1),-thickness/2,-width/2+width/opening.leaves*(index+1),thickness/2]} stroke="#526b6c" strokeWidth={1.5}/>)}
  </>
}

export function Opening2D({opening,wall}:{opening:WallOpening;wall:Wall}){
  const selected=usePlanStore(state=>state.selected?.id===opening.id)
  const setSelected=usePlanStore(state=>state.setSelected)
  const update=usePlanStore(state=>state.updateOpening)
  if(!isRenderableOpening(opening,wall))return null
  const dx=wall.end.x-wall.start.x,dy=wall.end.y-wall.start.y,length=wallLength(wall),angle=Math.atan2(dy,dx)*180/Math.PI
  const offset=clampOpeningOffset(opening.offset,opening.width,length)
  const x=(wall.start.x+dx*offset)*PPM,y=(wall.start.y+dy*offset)*PPM,width=opening.width*PPM,thickness=Math.max(12,wall.thickness*PPM+5)
  const boundToWall=(position:{x:number;y:number})=>{const projection=projectPointToWall({x:position.x/PPM,y:position.y/PPM},wall);if(!projection)return{x,y};const bounded=clampOpeningOffset(projection.offset,opening.width,length);return{x:(wall.start.x+dx*bounded)*PPM,y:(wall.start.y+dy*bounded)*PPM}}
  const finishDrag=(event:Konva.KonvaEventObject<DragEvent>)=>{const position=boundToWall(event.target.position()),projection=projectPointToWall({x:position.x/PPM,y:position.y/PPM},wall);event.target.position(position);if(projection)update(opening.id,{offset:clampOpeningOffset(projection.offset,opening.width,length)})}
  return <Group x={x} y={y} rotation={angle} draggable dragBoundFunc={boundToWall} onClick={event=>{event.cancelBubble=true;setSelected({type:opening.kind,id:opening.id})}} onTap={()=>setSelected({type:opening.kind,id:opening.id})} onDragStart={event=>{event.cancelBubble=true;setSelected({type:opening.kind,id:opening.id})}} onDragEnd={finishDrag}>
    <Rect x={-width/2} y={-thickness/2} width={width} height={thickness} fill="#f8faf9" stroke={selected?'#ef6c32':'#62716c'} strokeWidth={selected?2:1}/>
    {opening.kind==='door'?<DoorDrawing door={opening} width={width} thickness={thickness}/>:<WindowDrawing opening={opening} width={width} thickness={thickness}/>}
    {selected?<Text x={-width/2} y={-thickness/2-18} width={width} align="center" text={`${opening.width.toFixed(2)} m`} fontSize={10} fill="#394944"/>:null}
  </Group>
}
