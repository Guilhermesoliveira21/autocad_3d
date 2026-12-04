import { useState } from 'react'
import { usePlanStore } from '../../store'
import type { Point, Wall } from '../../types'
import { WallAngleEditor } from './WallAngleEditor'
import { WallLengthEditor } from './WallLengthEditor'
import { calculateWallAngle, calculateWallLength, relativeWallAngle, type FixedEndpoint } from './wallGeometry'

function CoordinateField({label,value,onCommit}:{label:string;value:number;onCommit:(value:number)=>void}){const[draft,setDraft]=useState(''),[editing,setEditing]=useState(false),formatted=value.toFixed(2);const commit=()=>{const parsed=Number(draft.replace(',','.'));setEditing(false);if(Number.isFinite(parsed))onCommit(parsed)};return <label className="wall-coordinate"><span>{label}</span><div><input type="number" step=".01" value={editing?draft:formatted} onFocus={()=>{setDraft(formatted);setEditing(true)}} onChange={event=>{setDraft(event.target.value);setEditing(true)}} onBlur={commit}/><em>m</em></div></label>}

export function WallProperties({wall,walls}:{wall:Wall;walls:Wall[]}){
  const updateWall=usePlanStore(state=>state.updateWall),setMetrics=usePlanStore(state=>state.setWallMetrics),settings=usePlanStore(state=>state.wallSettings),updateSettings=usePlanStore(state=>state.updateWallSettings)
  const[fixed,setFixed]=useState<FixedEndpoint>('start'),length=calculateWallLength(wall),angle=calculateWallAngle(wall),relative=relativeWallAngle(wall,walls),area=length*wall.height
  const setPoint=(endpoint:'start'|'end',patch:Partial<Point>)=>updateWall(wall.id,{[endpoint]:{...wall[endpoint],...patch}})
  return <div className="wall-geometry-properties">
    <div className="wall-section-title"><small>GEOMETRIA</small><label>Extremidade fixa <select value={fixed} onChange={event=>setFixed(event.target.value as FixedEndpoint)}><option value="start">Início</option><option value="end">Final</option></select></label></div>
    <WallLengthEditor value={length} onChange={value=>setMetrics(wall.id,value,angle,fixed,settings.connectedMode)}/>
    <WallAngleEditor value={angle} onChange={value=>setMetrics(wall.id,length,value,fixed,settings.connectedMode)}/>
    <div className="wall-relative">Ângulo relativo à parede conectada <b>{relative.toFixed(1)}°</b></div>
    <div className="wall-coordinate-grid"><CoordinateField label="Início X" value={wall.start.x} onCommit={x=>setPoint('start',{x})}/><CoordinateField label="Início Y" value={wall.start.y} onCommit={y=>setPoint('start',{y})}/><CoordinateField label="Final X" value={wall.end.x} onCommit={x=>setPoint('end',{x})}/><CoordinateField label="Final Y" value={wall.end.y} onCommit={y=>setPoint('end',{y})}/></div>
    <div className="wall-summary"><span>Área bruta <b>{area.toFixed(2)} m²</b></span><span>Material <b>{wall.material??'Alvenaria'}</b></span></div>
    <label className="select-field"><span>Material</span><select value={wall.material??'Alvenaria'} onChange={event=>updateWall(wall.id,{material:event.target.value})}><option>Alvenaria</option><option>Drywall</option><option>Concreto</option><option>Madeira</option><option>Vidro</option></select></label>
    <div className="wall-snap-settings"><label><input type="checkbox" checked={settings.snapEnabled} onChange={event=>updateSettings({snapEnabled:event.target.checked})}/>Alinhamento automático</label><label><input type="checkbox" checked={settings.connectedMode} onChange={event=>updateSettings({connectedMode:event.target.checked})}/>Editar paredes conectadas</label><div><label>Ângulo<select value={settings.angleIncrement} onChange={event=>updateSettings({angleIncrement:+event.target.value as 1|5|15|30|45|90})}>{[1,5,15,30,45,90].map(value=><option key={value} value={value}>{value}°</option>)}</select></label><label>Comprimento<select value={settings.lengthIncrement} onChange={event=>updateSettings({lengthIncrement:+event.target.value as .01|.05|.1|.25|.5})}><option value=".01">1 cm</option><option value=".05">5 cm</option><option value=".1">10 cm</option><option value=".25">25 cm</option><option value=".5">50 cm</option></select></label></div></div>
  </div>
}
