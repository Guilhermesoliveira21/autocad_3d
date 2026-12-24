import { newPart, partIssues, layoutPositions } from '../utils/freeParts'
import type { PlannedPart } from '../../../types'
import { cabinetInterior, defaultShelves, shelfIssues } from '../utils/interiorLayout'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Canvas } from '@react-three/fiber'
import { Bounds, ContactShadows, OrbitControls, Environment, Lightformer } from '@react-three/drei'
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
  const commit=(raw:string)=>{if(!raw.trim())return;const parsed=Number(raw.replace(',','.'));if(Number.isFinite(parsed))onChange(integer?Math.round(Math.max(min,parsed)):Math.max(min,parsed))}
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
  const layout=cabinetInterior(draft), issues=draft.freeParts===undefined?shelfIssues(draft):partIssues(draft)
  const add=()=>{if(issues.length||draft.freeParts?.length===0)return;if(existingId)updateExisting(existingId,draft);else startPlacement(draft);onClose()}
  useEffect(()=>{
    const root=document.getElementById('root')
    const previous=root?.inert
    if(root)root.inert=true
    return ()=>{if(root)root.inert=previous??false}
  },[])
  return createPortal(<div className="planned-backdrop" onKeyDown={event=>event.stopPropagation()} onMouseDown={event=>event.target===event.currentTarget&&onClose()}>
    <section role="dialog" aria-modal="true" aria-label="Configurador de móveis" className="planned-configurator" onMouseDown={event=>event.stopPropagation()}>
      <header><div><small>CONFIGURADOR PARAMÉTRICO</small><b>{existingId?'Editar móvel planejado':draft.name}</b></div><button aria-label="Fechar configurador" onClick={onClose}><X/></button></header>
      <div className="planned-body">
        <div className="planned-form">
          {!existingId&&<section className="planned-interior"><h3>Montagem de ambiente (beta)</h3><SelectField label="Formato" value={draft.placementLayout?.shape??'Individual'} options={['Individual','I','L','U']} onChange={v=>patch({placementLayout:v==='Individual'?undefined:{shape:v as 'I'|'L'|'U',main:3,left:2,right:2}})}/>{draft.placementLayout&&<><div className="planned-row">{(['main','left','right'] as const).filter(k=>k==='main'||(draft.placementLayout!.shape!=='I'&&(k==='left'||draft.placementLayout!.shape==='U'))).map(k=><NumericField key={k} label={({main:'Principal',left:'Esquerda',right:'Direita'})[k]} value={draft.placementLayout![k]} integer step={1} min={k==='main'?1:0} onChange={v=>patch({placementLayout:{...draft.placementLayout!,[k]:Math.min(20,v)}})}/>)}</div><p>{layoutPositions(draft).length} módulos iguais serão inseridos de uma vez; depois edite cada um na planta. Confira paredes e circulação.</p></>}</section>}
          <TextField label="Nome" value={draft.name} onChange={name=>patch({name})}/>
          <div className="planned-row"><NumericField label="Largura" value={draft.width} min={.2} suffix="m" onChange={width=>patch({width})}/><NumericField label="Altura" value={draft.height} min={.2} suffix="m" onChange={height=>patch({height})}/><NumericField label="Profundidade" value={draft.depth} min={.1} suffix="m" onChange={depth=>patch({depth})}/></div>
          <div className="planned-row"><NumericField label="Portas" value={draft.doors} step={1} integer onChange={doors=>patch({doors})}/><NumericField label="Gavetas" value={draft.drawers} step={1} integer onChange={drawers=>patch({drawers})}/><NumericField label="Prateleiras" value={draft.shelves} step={1} integer onChange={shelves=>patch({shelves,interiorShelves:undefined})}/></div>
          <div className="planned-row"><NumericField label="Divisórias" value={draft.dividers} step={1} integer onChange={dividers=>patch({dividers})}/><NumericField label="Módulos" value={draft.modules} step={1} min={1} integer onChange={modules=>patch({modules})}/><NumericField label="Chapas" value={draft.panelThickness} min={.006} suffix="m" onChange={panelThickness=>patch({panelThickness})}/></div>
          <div className="planned-row"><SelectField label="Material da estrutura" value={draft.material} options={materials} onChange={material=>patch({material})}/><SelectField label="Material das portas" value={draft.doorMaterial??draft.material} options={materials} onChange={doorMaterial=>patch({doorMaterial})}/><NumericField label="Elevação" value={draft.elevation} suffix="m" onChange={elevation=>patch({elevation})}/></div>
          <div className="planned-row"><SelectField label="Puxador" value={draft.handleType} options={handles} onChange={handleType=>patch({handleType})}/><SelectField label="Material do puxador" value={draft.handleMaterial??'Metal preto'} options={handleMaterials} onChange={handleMaterial=>patch({handleMaterial})}/></div>
          <div className="planned-row"><TextField label="Cor da estrutura" value={draft.color} onChange={color=>patch({color})}/><input className="planned-color" type="color" value={draft.color} onChange={event=>patch({color:event.target.value})}/><TextField label="Cor das portas" value={draft.doorColor} onChange={doorColor=>patch({doorColor})}/><input className="planned-color" type="color" value={draft.doorColor} onChange={event=>patch({doorColor:event.target.value})}/></div>
          <section className="planned-interior">
            <h3>Editor livre de peças (beta)</h3>
            <p>Medidas em mm. X e Z a partir do centro; Y a partir do piso. Posição refere-se ao centro da peça.</p>
            {draft.freeParts===undefined?<button type="button" onClick={()=>patch({freeParts:[]})}>Criar estrutura livre do zero</button>:<>
              <button type="button" onClick={()=>patch({freeParts:undefined})}>Voltar ao modelo automático</button>
              <div className="planned-interior-actions">{(['panel','shelf','divider','door','drawer'] as const).map(kind=><button key={kind} type="button" disabled={draft.freeParts!.length>=500} onClick={()=>patch({freeParts:[...draft.freeParts!,newPart(draft,kind)]})}>+ {({panel:'Chapa',shelf:'Prateleira',divider:'Divisória',door:'Porta',drawer:'Frente de gaveta'})[kind]}</button>)}</div>
              {draft.freeParts.map((part,index)=><div key={part.id} className="planned-interior"><TextField label={`Peça ${index+1}`} value={part.name} onChange={name=>patch({freeParts:draft.freeParts!.map(p=>p.id===part.id?{...p,name}:p)})}/>
                {(['width','height','depth','x','y','z'] as const).map(key=><NumericField key={key} label={({width:'Largura',height:'Altura',depth:'Profundidade',x:'X',y:'Y',z:'Z'})[key]} value={Math.round(part[key]*1000)} min={key==='x'||key==='z'?-100000:key==='y'?0:1} step={1} suffix="mm" onChange={v=>patch({freeParts:draft.freeParts!.map(p=>p.id===part.id?{...p,[key]:v/1000}:p)})}/>)}
                <button type="button" onClick={()=>patch({freeParts:draft.freeParts!.filter(p=>p.id!==part.id)})}>Excluir peça</button> <button type="button" disabled={draft.freeParts!.length>=500} onClick={()=>patch({freeParts:[...draft.freeParts!,{...part,id:crypto.randomUUID(),name:part.name+' (cópia)'} as PlannedPart]})}>Duplicar</button></div>)}
              {issues.length>0&&<p role="alert">{issues[0]}</p>}
            </>}
          </section>
          {draft.freeParts===undefined&&<section className="planned-interior">
            <h3>Estrutura interna personalizada</h3>
            <p>Posição em mm a partir da base interna de cada vão. Abra as portas para visualizar.</p>
            {draft.interiorShelves===undefined?<button type="button" onClick={()=>patch({interiorShelves:defaultShelves(draft),doorOpen:110})}>Personalizar prateleiras</button>:<>
              {draft.interiorShelves.map((part,index)=><div className="planned-part" key={part.id}>
                <strong>Prateleira {index+1}</strong>
                <label>Vão <select value={part.bay} onChange={e=>patch({interiorShelves:draft.interiorShelves!.map(p=>p.id===part.id?{...p,bay:Number(e.target.value)}:p)})}>{Array.from({length:layout.bays},(_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label>
                <NumericField label="Altura" value={Math.round(part.height*1000)} step={1} integer suffix="mm" onChange={height=>patch({interiorShelves:draft.interiorShelves!.map(p=>p.id===part.id?{...p,height:height/1000}:p)})}/>
                <button type="button" onClick={()=>patch({interiorShelves:draft.interiorShelves!.filter(p=>p.id!==part.id)})}>Excluir</button>
              </div>)}
              <div className="planned-interior-actions"><button type="button" disabled={draft.interiorShelves.length>=420} onClick={()=>patch({interiorShelves:[...draft.interiorShelves!,{id:crypto.randomUUID(),bay:0,height:Math.max(0,(layout.top-layout.bottom)/2)}],doorOpen:110})}>+ Prateleira</button><button type="button" onClick={()=>patch({interiorShelves:undefined})}>Distribuição automática</button></div>
              {issues.length>0&&<p role="alert" className="planned-error">{issues[0]} Ajuste antes de salvar.</p>}
            </>}
          </section>}
          <div className="planned-row"><label className="planned-range"><span>Abertura das portas <b>{draft.doorOpen}°</b></span><input type="range" min="0" max="110" value={draft.doorOpen} onChange={event=>patch({doorOpen:+event.target.value})}/></label><label className="planned-range"><span>Abertura das gavetas <b>{Math.round(draft.drawerOpen*100)}%</b></span><input type="range" min="0" max="1" step=".05" value={draft.drawerOpen} onChange={event=>patch({drawerOpen:+event.target.value})}/></label></div>
        </div>
        <div className="planned-preview"><Canvas shadows dpr={2} gl={{antialias:true,powerPreference:"high-performance"}} camera={{position:[3.6,2.8,4.2],fov:42}}><color attach="background" args={['#f1f2f4']}/><ambientLight intensity={.45}/><directionalLight castShadow position={[4,6,4]} intensity={2} shadow-mapSize-width={2048} shadow-mapSize-height={2048}/><Environment resolution={128}><Lightformer position={[3,4,4]} scale={[5,5,1]} intensity={2}/><Lightformer position={[-3,2,-2]} scale={[4,4,1]} intensity={1}/></Environment><OrbitControls makeDefault enableDamping minDistance={.1} maxDistance={50}/><Bounds key={`${draft.width}-${draft.height}-${draft.depth}`} fit clip observe margin={1.35}><PlannedFurnitureGeometry config={draft}/></Bounds><ContactShadows position={[0,-.002,0]} opacity={.4} scale={Math.max(draft.width,draft.depth)*4} blur={2.4}/></Canvas><div><b>Prévia 3D em tempo real</b><span>{draft.width.toFixed(2)} × {draft.depth.toFixed(2)} × {draft.height.toFixed(2)} m</span></div>
      </div>
      </div>
      <footer>{(issues.length>0||draft.freeParts?.length===0)&&<p className="planned-save-error" role="alert">{issues[0]??"Adicione pelo menos uma peça antes de salvar."}</p>}<button onClick={restore}><RotateCcw/>Restaurar configurações</button><span/><button onClick={onClose}>Cancelar</button>{!existingId&&<button disabled={issues.length>0||draft.freeParts?.length===0} onClick={()=>saveTemplate(draft)}><Save/>Salvar no catálogo pessoal</button>}<button className="primary" disabled={issues.length>0||draft.freeParts?.length===0} onClick={add}>{existingId?'Atualizar móvel':'Adicionar à planta'}</button></footer>
    </section>
  </div>,document.body)
}
