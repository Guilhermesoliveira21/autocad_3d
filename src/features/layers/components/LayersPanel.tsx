import { Box, ChevronDown, ChevronUp, Eye, EyeOff, Lock, Plus, Trash2, Unlock } from 'lucide-react'
import { activeProject, usePlanStore } from '../../../store'
import { countLayerEntities, getProjectLayers } from '../layerModel'

export function LayersPanel() {
  const project=usePlanStore(activeProject)
  const selected=usePlanStore(state=>state.selected)
  const addLayer=usePlanStore(state=>state.addDrawingLayer)
  const updateLayer=usePlanStore(state=>state.updateDrawingLayer)
  const removeLayer=usePlanStore(state=>state.removeDrawingLayer)
  const reorderLayer=usePlanStore(state=>state.reorderDrawingLayer)
  const setActiveLayer=usePlanStore(state=>state.setActiveDrawingLayer)
  const moveSelected=usePlanStore(state=>state.moveSelectedToLayer)
  const layers=[...getProjectLayers(project)].sort((a,b)=>a.order-b.order)
  const activeId=project.activeLayerId??'walls'

  return <section className="layers-panel">
    <header><div><small>ORGANIZAÇÃO DO PROJETO</small><b>Camadas</b></div><button className="layer-add" title="Criar camada" onClick={()=>addLayer()}><Plus size={16}/> Nova</button></header>
    <p className="layers-hint">A camada ativa recebe os novos elementos. A visibilidade é independente nas vistas 2D e 3D.</p>
    <div className="layer-columns"><span>Ativa / nome</span><span>2D</span><span>3D</span><span>Bloq.</span></div>
    <div className="layer-list">
      {layers.map((layer,index)=><div className={`layer-row ${activeId===layer.id?'active':''}`} key={layer.id}>
        <button className="layer-active" title="Definir como camada ativa" aria-label={`Ativar ${layer.name}`} onClick={()=>setActiveLayer(layer.id)}><i/></button>
        <input className="layer-color" type="color" value={layer.color} title="Cor da camada" onChange={event=>updateLayer(layer.id,{color:event.target.value})}/>
        <div className="layer-name"><input value={layer.name} aria-label="Nome da camada" onChange={event=>updateLayer(layer.id,{name:event.target.value})}/><small>{countLayerEntities(project,layer.id)} itens</small></div>
        <button className={layer.visible2D?'enabled':''} title="Alternar visibilidade 2D" onClick={()=>updateLayer(layer.id,{visible2D:!layer.visible2D})}>{layer.visible2D?<Eye size={15}/>:<EyeOff size={15}/>}</button>
        <button className={layer.visible3D?'enabled':''} title="Alternar visibilidade 3D" onClick={()=>updateLayer(layer.id,{visible3D:!layer.visible3D})}><Box size={15}/></button>
        <button className={layer.locked?'locked':''} title="Bloquear edição" onClick={()=>updateLayer(layer.id,{locked:!layer.locked})}>{layer.locked?<Lock size={15}/>:<Unlock size={15}/>}</button>
        <div className="layer-order"><button disabled={index===0} title="Subir" onClick={()=>reorderLayer(layer.id,-1)}><ChevronUp/></button><button disabled={index===layers.length-1} title="Descer" onClick={()=>reorderLayer(layer.id,1)}><ChevronDown/></button></div>
        <button className="layer-delete" disabled={layer.builtIn} title={layer.builtIn?'Camada padrão protegida':'Excluir camada'} onClick={()=>removeLayer(layer.id)}><Trash2 size={14}/></button>
      </div>)}
    </div>
    <div className="layer-selection"><label>Camada do elemento selecionado<select disabled={!selected} value="" onChange={event=>event.target.value&&moveSelected(event.target.value)}><option value="">{selected?'Mover para…':'Nenhum elemento selecionado'}</option>{layers.map(layer=><option key={layer.id} value={layer.id}>{layer.name}</option>)}</select></label></div>
  </section>
}
