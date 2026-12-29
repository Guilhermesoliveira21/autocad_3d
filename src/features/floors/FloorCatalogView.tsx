import { useMemo, useState } from 'react'
import { PaintBucket, Search } from 'lucide-react'
import { usePlanStore } from '../../store'
import { FLOOR_CATALOG } from './floorCatalog'

export function FloorCatalog() {
  const [query, setQuery] = useState('')
  const startFloorApplication = usePlanStore((state) => state.startFloorApplication)
  const activeFloor = usePlanStore((state) => state.floorBrush)
  const selected = usePlanStore((state) => state.selected)
  const applyFloorToRoom = usePlanStore((state) => state.applyFloorToRoom)
  const stop = usePlanStore((state) => state.setTool)
  const items = useMemo(
    () => FLOOR_CATALOG.filter((item) => `${item.name} ${item.finish}`.toLowerCase().includes(query.toLowerCase())),
    [query],
  )

  return (
    <div className="floor-catalog">
      <div className="catalog-search">
        <Search />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar porcelanato, madeira, cimento..."
        />
      </div>
      <div className="catalog-count">
        <span>{items.length} pisos</span>
        <small>Clique ou arraste para aplicar</small>
      </div>
      <p className="opening-hint" role="status">{selected?.type === "room" ? "Escolha um piso para aplicar ao cômodo selecionado." : activeFloor ? `Piso escolhido: ${activeFloor.name}. Clique dentro de um cômodo.` : "Escolha um piso e depois clique dentro do cômodo."}</p>
      {activeFloor && <button type="button" onClick={()=>stop("select")}>Concluir aplicação</button>}
      <div className="floor-grid">
        {items.map((item) => (
          <article
            key={item.materialId}
            className={activeFloor?.materialId === item.materialId ? 'active' : ''}
            role="button"
            tabIndex={0}
            aria-label={`Aplicar ${item.name}`}
            onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();selected?.type === "room" ? applyFloorToRoom(selected.id,item) : startFloorApplication(item)}}}
            draggable
            onDragStart={(event) => {
              event.dataTransfer.setData('application/x-arqplan-floor', item.materialId)
              event.dataTransfer.effectAllowed = 'copy'
            }}
            onClick={() => selected?.type === 'room' ? applyFloorToRoom(selected.id, item) : startFloorApplication(item)}
          >
            <div
              className="floor-thumb"
              style={{
                backgroundColor: item.color,
                '--tile-w': `${Math.max(18, item.tileWidth * 45)}px`,
                '--tile-h': `${Math.max(18, item.tileLength * 45)}px`,
              } as React.CSSProperties}
            />
            <div>
              <b>{item.name}</b>
              <span>{Math.round(item.tileWidth * 100)} × {Math.round(item.tileLength * 100)} cm</span>
              <small>{item.finish}</small>
            </div>
            <PaintBucket />
          </article>
        ))}
      </div>
      <p className="opening-hint">
        Após escolher, clique nos cômodos. Pressione Escape para encerrar a aplicação.
      </p>
    </div>
  )
}
