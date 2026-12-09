import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, OrbitControls } from '@react-three/drei'
import { RotateCcw, Save, X } from 'lucide-react'
import { usePlanStore } from '../../../store'
import type { PlannedFurnitureConfig } from '../../../types'
import { getPlannedDefinition } from '../catalog/plannedCatalog'
import { PlannedFurnitureGeometry } from '../models/PlannedFurnitureModel'

const materials=['MDF branco','MDF preto','MDF cinza','MDF grafite','MDF bege','MDF amadeirado','Freijó','Carvalho','Nogueira','Madeira natural','Laca fosca','Laca brilhante','Vidro transparente','Vidro fumê','Vidro fosco','Espelho','Metal escovado','Granito','Mármore']
const handleMaterials=['Metal preto','Alumínio','Aço inox','Latão','Madeira']
const handles=['Barra','Alça','Concha','Botão','Embutido','Cava','Perfil','Sem puxador','Sistema toque']

function TextField({label,value,onChange}:{label:string;value:string;onChange:(value:string)=>void}) {
  return <label className="planned-field"><span>{label}</span><div><input value={value} onChange={event=>onChange(event.target.value)}/></div></label>
}

function NumericField({label,value,onChange,min=0,step=.01,suffix,integer=false}:{label:string;value:number;onChange:(value:number)=>void;min?:number;step?:number;suffix?:string;integer?:boolean}) {
  const [editing,setEditing]=useState<string|null>(null)
  const commit=(raw:string)=>{const parsed=Number(raw.replace(',','.'));if(Number.isFinite(parsed))onChange(integer?Math.round(Math.max(min,parsed)):Math.max(min,parsed))}
  const displayed=editing??String(value)
  return <label className="planned-field"><span>{label}</span><div><input type="number" min={min} step={step} value={displayed} onFocus={()=>setEditing(String(value))} onChange={event=>{setEditing(event.target.value);if(event.target.value!==''&&event.target.value!=='-'&&event.target.value!=='.')commit(event.target.value)}} onBlur={()=>{commit(displayed);setEditing(null)}}/>{suffix&&<em>{suffix}</em>}</div></label>
}

function SelectField({label,value,options,onChange}:{label:string;value:string;options:string[];onChange:(value:string)=>void}) {
  return <label className="planned-field"><span>{label}</span><div><select value={value} onChange={event=>onChange(event.target.value)}>{options.map(option=><option key={option}>{option}</option>)}</select></div></label>
}

export function PlannedFurnitureConfigurator({initial,existingId,onClose}:{initial:PlannedFurnitureConfig;existingId?:string;onClose:()=>void}) {
  const [draft,setDraft]=useState(()=>structuredClone(initial))
  const startPlacement=usePlanStore(state=>state.startPlannedFurniturePlacement)
  const saveTemplate=usePlanStore(state=>state.savePlannedFurnitureTemplate)
  const updateExisting=usePlanStore(state=>state.updatePlannedFurniture)
  const patch=(value:Partial<PlannedFurnitureConfig>)=>setDraft(current=>({...current,...value}))
  const restore=()=>{const definition=getPlannedDefinition(initial.definitionId);setDraft(structuredClone(definition?.defaults??initial))}
  const add=()=>{if(existingId)updateExisting(existingId,draft);else startPlacement(draft);onClose()}
  return <div className="planned-backdrop" onMouseDown={event=>event.target===event.currentTarget&&onClose()}>
    <section className="planned-configurator" onMouseDown={event=>event.stopPropagation()}>
      <header><div><small>CONFIGURADOR PARAMÉTRICO</small><b>{existingId?'Editar móvel planejado':draft.name}</b></div><button onClick={onClose}><X/></button></header>
      <div className="planned-body">
        <div className="planned-form">
          <TextField label="Nome" value={draft.name} onChange={name=>patch({name})}/>
          <div className="planned-row"><NumericField label="Largura" value={draft.width} min={.2} suffix="m" onChange={width=>patch({width})}/><NumericField label="Altura" value={draft.height} min={.2} suffix="m" onChange={height=>patch({height})}/><NumericField label="Profundidade" value={draft.depth} min={.1} suffix="m" onChange={depth=>patch({depth})}/></div>
          <div className="planned-row"><NumericField label="Portas" value={draft.doors} step={1} integer onChange={doors=>patch({doors})}/><NumericField label="Gavetas" value={draft.drawers} step={1} integer onChange={drawers=>patch({drawers})}/><NumericField label="Prateleiras" value={draft.shelves} step={1} integer onChange={shelves=>patch({shelves})}/></div>
          <div className="planned-row"><NumericField label="Divisórias" value={draft.dividers} step={1} integer onChange={dividers=>patch({dividers})}/><NumericField label="Módulos" value={draft.modules} step={1} min={1} integer onChange={modules=>patch({modules})}/><NumericField label="Chapas" value={draft.panelThickness} min={.006} suffix="m" onChange={panelThickness=>patch({panelThickness})}/></div>
          <div className="planned-row"><SelectField label="Material da estrutura" value={draft.material} options={materials} onChange={material=>patch({material})}/><SelectField label="Material das portas" value={draft.doorMaterial??draft.material} options={materials} onChange={doorMaterial=>patch({doorMaterial})}/><NumericField label="Elevação" value={draft.elevation} suffix="m" onChange={elevation=>patch({elevation})}/></div>
          <div className="planned-row"><SelectField label="Puxador" value={draft.handleType} options={handles} onChange={handleType=>patch({handleType})}/><SelectField label="Material do puxador" value={draft.handleMaterial??'Metal preto'} options={handleMaterials} onChange={handleMaterial=>patch({handleMaterial})}/></div>
          <div className="planned-row"><TextField label="Cor da estrutura" value={draft.color} onChange={color=>patch({color})}/><input className="planned-color" type="color" value={draft.color} onChange={event=>patch({color:event.target.value})}/><TextField label="Cor das portas" value={draft.doorColor} onChange={doorColor=>patch({doorColor})}/><input className="planned-color" type="color" value={draft.doorColor} onChange={event=>patch({doorColor:event.target.value})}/></div>
          <div className="planned-row"><label className="planned-range"><span>Abertura das portas <b>{draft.doorOpen}°</b></span><input type="range" min="0" max="110" value={draft.doorOpen} onChange={event=>patch({doorOpen:+event.target.value})}/></label><label className="planned-range"><span>Abertura das gavetas <b>{Math.round(draft.drawerOpen*100)}%</b></span><input type="range" min="0" max="1" step=".05" value={draft.drawerOpen} onChange={event=>patch({drawerOpen:+event.target.value})}/></label></div>
        </div>
        <div className="planned-preview"><Canvas shadows camera={{position:[3.6,2.8,4.2],fov:42}}><color attach="background" args={['#e9eeeb']}/><ambientLight intensity={.8}/><directionalLight castShadow position={[4,6,4]} intensity={1.7}/><PlannedFurnitureGeometry config={draft}/><ContactShadows position={[0,0,0]} opacity={.3} scale={7} blur={2.4}/><OrbitControls makeDefault target={[0,draft.height/2,0]} minDistance={2} maxDistance={10}/></Canvas><div><b>Prévia 3D em tempo real</b><span>{draft.width.toFixed(2)} × {draft.depth.toFixed(2)} × {draft.height.toFixed(2)} m</span></div>
      </div>
      </div>
      <footer><button onClick={restore}><RotateCcw/>Restaurar configurações</button><span/><button onClick={onClose}>Cancelar</button>{!existingId&&<button onClick={()=>saveTemplate(draft)}><Save/>Salvar no catálogo pessoal</button>}<button className="primary" onClick={add}>{existingId?'Atualizar móvel':'Adicionar à planta'}</button></footer>
    </section>
  </div>
}
