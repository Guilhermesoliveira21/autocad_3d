import { useMemo, useState } from 'react'
import { DoorOpen, Search, PanelsTopLeft } from 'lucide-react'
import type { OpeningKind } from '../../types'
import { OPENINGS_CATALOG } from './openingsCatalog'
import { clearDraggedOpeningId, setDraggedOpeningId } from './openingDragState'

export function OpeningsCatalog({ kind, onAdd }: { kind: OpeningKind; onAdd: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const items = useMemo(() => OPENINGS_CATALOG.filter(item => item.kind === kind && item.name.toLowerCase().includes(query.toLowerCase())), [kind, query])
  return <div className="openings-catalog"><div className="catalog-search"><Search/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={`Buscar ${kind === 'door' ? 'portas' : 'janelas'}...`}/></div><div className="catalog-count"><span>{items.length} modelos</span><small>Arraste até uma parede</small></div><div className="openings-list">{items.map(item=><article key={item.id} draggable onDragStart={e=>{setDraggedOpeningId(item.id);e.dataTransfer.setData('application/x-arqplan-opening',item.id);e.dataTransfer.setData('text/plain',item.id);e.dataTransfer.effectAllowed='copy'}} onDragEnd={clearDraggedOpeningId}><div className={`opening-thumb ${kind}`}>{kind === 'door' ? <DoorOpen/> : <PanelsTopLeft/>}<span style={{borderColor:item.color}}/></div><div><b>{item.name}</b><span>{Math.round(item.width*100)} × {Math.round(item.height*100)} cm</span><small>{item.material}</small></div><button onClick={()=>onAdd(item.id)}>+</button></article>)}</div><p className="opening-hint">Solte o item próximo a uma parede. O alinhamento e a rotação serão automáticos.</p></div>
}
