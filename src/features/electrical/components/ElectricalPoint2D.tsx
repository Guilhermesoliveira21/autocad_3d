import { Circle, Group, Line, Rect, Text } from 'react-konva'
import type Konva from 'konva'
import { usePlanStore } from '../../../store'
import type { ElectricalPoint, Wall } from '../../../types'
import { projectPointToWall, wallLength } from '../../construction/openingGeometry'

const PPM=80
const clamp=(value:number)=>Math.max(.02,Math.min(.98,value))

function Symbol({point,selected}:{point:ElectricalPoint;selected:boolean}){
  const color=selected?'#ef6c32':'#1f5684'
  if(point.kind==='switch')return <><Rect x={-8} y={-8} width={16} height={16} fill="#fff" stroke={color} strokeWidth={2}/><Line points={[-4,4,4,-4]} stroke={color} strokeWidth={2}/></>
  if(point.kind==='panel')return <><Rect x={-15} y={-12} width={30} height={24} fill="#fff" stroke={color} strokeWidth={2}/><Line points={[-10,-5,10,-5,-10,2,10,2,-10,8,10,8]} stroke={color} strokeWidth={1}/></>
  if(point.kind==='light')return <><Circle radius={10} fill="#fff" stroke={color} strokeWidth={2}/><Line points={[-7,-7,7,7]} stroke={color}/><Line points={[-7,7,7,-7]} stroke={color}/></>
  return <><Circle radius={10} fill="#fff" stroke={color} strokeWidth={2}/><Line points={[-5,-3,-5,3]} stroke={color} strokeWidth={2}/><Line points={[5,-3,5,3]} stroke={color} strokeWidth={2}/></>
}

export function ElectricalPoint2D({point,wall}:{point:ElectricalPoint;wall:Wall}){
  const selected=usePlanStore(state=>state.selected?.type==='electrical'&&state.selected.id===point.id),setSelected=usePlanStore(state=>state.setSelected),update=usePlanStore(state=>state.updateElectricalPoint)
  if(!point.id||point.wallId!==wall.id||!Number.isFinite(point.offset))return null
  const dx=wall.end.x-wall.start.x,dy=wall.end.y-wall.start.y,length=wallLength(wall)
  if(length<.01)return null
  const offset=clamp(point.offset),x=(wall.start.x+dx*offset)*PPM,y=(wall.start.y+dy*offset)*PPM,angle=Math.atan2(dy,dx)*180/Math.PI
  const bound=(position:{x:number;y:number})=>{const projection=projectPointToWall({x:position.x/PPM,y:position.y/PPM},wall);const value=clamp(projection?.offset??offset);return{x:(wall.start.x+dx*value)*PPM,y:(wall.start.y+dy*value)*PPM}}
  const finish=(event:Konva.KonvaEventObject<DragEvent>)=>{const position=bound(event.target.position()),projection=projectPointToWall({x:position.x/PPM,y:position.y/PPM},wall);event.target.position(position);if(projection)update(point.id,{offset:clamp(projection.offset)})}
  return <Group x={x} y={y} rotation={angle} draggable dragBoundFunc={bound} onClick={event=>{event.cancelBubble=true;setSelected({type:'electrical',id:point.id})}} onTap={()=>setSelected({type:'electrical',id:point.id})} onDragStart={event=>{event.cancelBubble=true;setSelected({type:'electrical',id:point.id})}} onDragEnd={finish}>
    <Symbol point={point} selected={selected}/>
    <Text x={-25} y={14} width={50} align="center" text={point.voltage?`${point.voltage} V`:'COM'} fontSize={8} fill="#315068" listening={false}/>
    {selected?<Text x={-40} y={25} width={80} align="center" text={`${(offset*length).toFixed(2)} m · h ${point.elevation.toFixed(2)} m`} fontSize={8} fill="#ef6c32" listening={false}/>:null}
  </Group>
}
