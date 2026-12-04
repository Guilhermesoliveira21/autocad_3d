import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, Clock3, Heart, Search } from 'lucide-react'
import { FURNITURE_CATALOG } from './catalog'
import type { FurnitureCategory } from '../../types'
import { FurnitureThumbnail } from './FurnitureThumbnail'

type SortMode = 'alphabetical' | 'smallest' | 'largest'
const categories: Array<'Todos' | 'Favoritos' | 'Recentes' | FurnitureCategory> = ['Todos', 'Favoritos', 'Recentes', ...Array.from(new Set(FURNITURE_CATALOG.map(item => item.category)))]
const readList = (key: string) => { try { return JSON.parse(localStorage.getItem(key) ?? '[]') as string[] } catch { return [] } }

export function FurnitureCatalog({ onAdd }: { onAdd: (definitionId: string) => void }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<(typeof categories)[number]>('Todos')
  const [subcategory, setSubcategory] = useState('Todas')
  const [sort, setSort] = useState<SortMode>('alphabetical')
  const [favorites, setFavorites] = useState<string[]>(() => readList('arqplan-furniture-favorites'))
  const [recent, setRecent] = useState<string[]>(() => readList('arqplan-furniture-recent'))
  useEffect(() => localStorage.setItem('arqplan-furniture-favorites', JSON.stringify(favorites)), [favorites])
  useEffect(() => localStorage.setItem('arqplan-furniture-recent', JSON.stringify(recent)), [recent])
  const subcategories = useMemo(() => ['Todas', ...Array.from(new Set(FURNITURE_CATALOG.filter(item => category === 'Todos' || category === 'Favoritos' || category === 'Recentes' || item.category === category).map(item => item.subcategory)))], [category])
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('pt-BR')
    const list = FURNITURE_CATALOG.filter(item => {
      const categoryMatch = category === 'Todos' || category === 'Favoritos' && favorites.includes(item.id) || category === 'Recentes' && recent.includes(item.id) || item.category === category
      const subcategoryMatch = subcategory === 'Todas' || item.subcategory === subcategory
      const text = `${item.name} ${item.category} ${item.subcategory} ${item.tags.join(' ')}`.toLocaleLowerCase('pt-BR')
      return categoryMatch && subcategoryMatch && (!normalized || text.includes(normalized))
    })
    return list.sort((a,b) => sort === 'alphabetical' ? a.name.localeCompare(b.name, 'pt-BR') : sort === 'smallest' ? a.width*a.depth-b.width*b.depth : b.width*b.depth-a.width*a.depth)
  }, [query, category, subcategory, sort, favorites, recent])
  const groups = useMemo(() => Array.from(new Set(filtered.map(item => item.subcategory))).map(name => ({ name, items: filtered.filter(item => item.subcategory === name) })), [filtered])
  const add = (id: string) => { setRecent(list => [id, ...list.filter(value => value !== id)].slice(0, 16)); onAdd(id) }
  return <div className="furniture-catalog">
    <div className="catalog-search"><Search/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar móveis, racks, armários..."/></div>
    <div className="category-chips">{categories.map(value => <button className={category === value ? 'active' : ''} onClick={() => { setCategory(value); setSubcategory('Todas') }} key={value}>{value === 'Favoritos' && <Heart/>}{value === 'Recentes' && <Clock3/>}{value}</button>)}</div>
    <div className="catalog-filters"><label><span>Subcategoria</span><select value={subcategory} onChange={event => setSubcategory(event.target.value)}>{subcategories.map(value => <option key={value}>{value}</option>)}</select></label><label><span>Ordenar</span><select value={sort} onChange={event => setSort(event.target.value as SortMode)}><option value="alphabetical">A–Z</option><option value="smallest">Menores</option><option value="largest">Maiores</option></select></label></div>
    <div className="catalog-count"><span>{filtered.length} itens</span><small>Arraste ou clique para adicionar</small></div>
    <div className="furniture-groups">{groups.map(group => <details key={group.name} open><summary>{group.name}<small>{group.items.length}</small><ChevronDown/></summary><div className="furniture-grid">{group.items.map(item => <article key={item.id} title={item.description} draggable onDragStart={event => { event.dataTransfer.setData('application/x-arqplan-furniture', item.id); event.dataTransfer.effectAllowed = 'copy'; setRecent(list => [item.id, ...list.filter(value => value !== item.id)].slice(0,16)) }} onDoubleClick={() => add(item.id)}><button aria-label={`Favoritar ${item.name}`} className={`favorite ${favorites.includes(item.id) ? 'active' : ''}`} onClick={() => setFavorites(list => list.includes(item.id) ? list.filter(id => id !== item.id) : [...list, item.id])}><Heart/></button><div className="furniture-thumb"><FurnitureThumbnail item={item}/></div><b>{item.name}</b><span>{item.width.toFixed(2)} × {item.depth.toFixed(2)} × {item.height.toFixed(2)} m</span><em>{item.category} · {item.placementType === 'wall' ? 'Parede' : item.placementType === 'ceiling' ? 'Teto' : item.placementType === 'surface' ? 'Superfície' : 'Piso'}</em><button className="quick-add" onClick={() => add(item.id)}>Adicionar</button></article>)}</div></details>)}</div>
    {!filtered.length && <div className="catalog-empty">Nenhum móvel encontrado.</div>}
  </div>
}
