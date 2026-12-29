import { useMemo, useState } from 'react'
import { AirVent, Cable, Cpu, LampCeiling, PanelTop, PlugZap, Search, ToggleLeft, Wifi } from 'lucide-react'
import type { ElectricalCategory, ElectricalKind } from '../../../types'
import { ELECTRICAL_CATALOG } from '../catalog/electricalCatalog'
import { clearDraggedElectricalId, setDraggedElectricalId } from '../electricalDragState'

const icons: Record<ElectricalKind, typeof PlugZap> = { outlet: PlugZap, switch: ToggleLeft, light: LampCeiling, communication: Wifi, climate: AirVent, panel: PanelTop, equipment: Cpu, infrastructure: Cable }
const categories: Array<'Todos'|ElectricalCategory> = ['Todos','Tomadas','Interruptores','Iluminação','Comunicação','Climatização','Quadros elétricos','Equipamentos','Infraestrutura']

export function ElectricalCatalog({onAdd,initialCategory="Todos"}:{onAdd:(id:string)=>void;initialCategory?: (typeof categories)[number]}){
  const [query,setQuery]=useState(''),[category,setCategory]=useState<(typeof categories)[number]>(initialCategory)
  const items=useMemo(()=>ELECTRICAL_CATALOG.filter(item=>(category==='Todos'||item.category===category)&&`${item.name} ${item.category}`.toLowerCase().includes(query.toLowerCase())),[query,category])
  return <div className="electrical-catalog">
    <div className="catalog-search"><Search/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar componente elétrico..."/></div>
    <div className="electrical-categories">{categories.map(value=><button key={value} className={category===value?'active':''} onClick={()=>setCategory(value)}>{value}</button>)}</div>
    <div className="catalog-count"><span>{items.length} componentes</span><small>Arraste até uma parede</small></div>
    <div className="electrical-list">{items.map(item=>{const Icon=icons[item.kind];return <article key={item.id} draggable onDragStart={event=>{setDraggedElectricalId(item.id);event.dataTransfer.setData('application/x-arqplan-electrical',item.id);event.dataTransfer.setData('text/plain',item.id);event.dataTransfer.effectAllowed='copy'}} onDragEnd={clearDraggedElectricalId}><div className={`electrical-thumb kind-${item.kind}`}><Icon/><b>{item.symbol}</b></div><div><strong>{item.name}</strong><span>{item.voltage ? `${item.voltage} V · ${item.amperage} A` : item.category}</span><small>Altura {item.elevation.toFixed(2)} m</small></div><button aria-label={`Adicionar ${item.name}`} onClick={()=>onAdd(item.id)}>+</button></article>})}</div>
    <p className="electrical-disclaimer">Planejamento visual. Confirme dimensionamento, proteções e instalação com profissional habilitado.</p>
  </div>
}
