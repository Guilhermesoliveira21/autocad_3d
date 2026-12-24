import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, Clock3, Heart, Search } from 'lucide-react'
import { FURNITURE_CATALOG } from './catalog'
import type { FurnitureCategory, PlacementType } from '../../types'
import { FurnitureThumbnail } from './FurnitureThumbnail'

type Category = 'Todos' | 'Favoritos' | 'Recentes' | FurnitureCategory
type SortMode = 'alphabetical' | 'smallest' | 'largest' | 'recent'
const PAGE = 60
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR')
const readList = (key: string): string[] => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []
  } catch { return [] }
}
const saveList = (key: string, value: string[]) => {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage may be unavailable */ }
}
const placementLabels: Record<PlacementType, string> = { floor: 'Piso', wall: 'Parede', ceiling: 'Teto', surface: 'Superfície' }
const formatSize = (value: number) => value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function FurnitureCatalog({ onAdd, scenariosOnly = false }: { onAdd: (definitionId: string) => void; scenariosOnly?: boolean }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category>('Todos')
  const [subcategory, setSubcategory] = useState('Todas')
  const [sort, setSort] = useState<SortMode>('alphabetical')
  const [style, setStyle] = useState('Todos')
  const [material, setMaterial] = useState('Todos')
  const [placement, setPlacement] = useState<'Todos' | PlacementType>('Todos')
  const [format, setFormat] = useState('Todos')
  const [visibleCount, setVisibleCount] = useState(PAGE)
  const [favorites, setFavorites] = useState(() => readList('arqplan-furniture-favorites'))
  const [recent, setRecent] = useState(() => readList('arqplan-furniture-recent'))
  useEffect(() => saveList('arqplan-furniture-favorites', favorites), [favorites])
  useEffect(() => saveList('arqplan-furniture-recent', recent), [recent])
  const catalog = useMemo(() => FURNITURE_CATALOG.filter(item => item.id !== 'local-model-imported' && (scenariosOnly ? item.category === 'Cenários' : item.category !== 'Cenários')), [scenariosOnly])
  const categories = useMemo<Category[]>(() => ['Todos', 'Favoritos', 'Recentes', ...new Set(catalog.map(item => item.category))], [catalog])
  const activeCategory = categories.includes(category) ? category : 'Todos'
  const categoryItems = useMemo(() => catalog.filter(item => activeCategory === 'Todos' || (activeCategory === 'Favoritos' ? favorites.includes(item.id) : activeCategory === 'Recentes' ? recent.includes(item.id) : item.category === activeCategory)), [catalog, activeCategory, favorites, recent])
  const subcategories = useMemo(() => ['Todas', ...new Set(categoryItems.map(item => item.subcategory))], [categoryItems])
  const styles = useMemo(() => ['Todos', ...Array.from(new Set(catalog.map(item => item.style))).sort()], [catalog])
  const materials = useMemo(() => ['Todos', ...Array.from(new Set(catalog.map(item => item.material))).sort()], [catalog])
  const isExternal = (item: (typeof FURNITURE_CATALOG)[number]) => item.modelFormat === 'gltf' || item.modelFormat === 'glb'
  const filtered = useMemo(() => {
    const terms = normalize(query.trim()).split(/\s+/).filter(Boolean)
    const list = categoryItems.filter(item => {
      const text = normalize(`${item.name} ${item.category} ${item.subcategory} ${item.style} ${item.material} ${item.tags.join(' ')}`)
      return (subcategory === 'Todas' || !subcategories.includes(subcategory) || item.subcategory === subcategory)
        && (style === 'Todos' || item.style === style)
        && (material === 'Todos' || item.material === material)
        && (placement === 'Todos' || item.placementType === placement)
        && (format === 'Todos' || (format === 'external' ? isExternal(item) : !isExternal(item)))
        && terms.every(term => text.includes(term))
    })
    return list.sort((a, b) => {
      if (sort === 'recent' || activeCategory === 'Recentes') {
        const rank = (id: string) => recent.includes(id) ? recent.indexOf(id) : Infinity
        const difference = rank(a.id) - rank(b.id)
        if (difference) return difference
      }
      const area = a.width * a.depth - b.width * b.depth
      return (sort === 'smallest' ? area : sort === 'largest' ? -area : 0) || a.name.localeCompare(b.name, 'pt-BR')
    })
  }, [query, categoryItems, activeCategory, subcategory, subcategories, style, material, placement, format, sort, recent])
  const visible = filtered.slice(0, visibleCount)
  const groups = Array.from(new Set(visible.map(item => item.subcategory))).map(name => ({ name, items: visible.filter(item => item.subcategory === name), total: filtered.filter(item => item.subcategory === name).length }))
  const remember = (id: string) => setRecent(list => [id, ...list.filter(value => value !== id)].slice(0, 16))
  const add = (id: string) => { remember(id); onAdd(id) }
  const reset = () => { setQuery(''); setCategory('Todos'); setSubcategory('Todas'); setStyle('Todos'); setMaterial('Todos'); setPlacement('Todos'); setFormat('Todos'); setSort('alphabetical'); setVisibleCount(PAGE) }
  const activeFilters = [subcategory !== 'Todas', style !== 'Todos', material !== 'Todos', placement !== 'Todos', format !== 'Todos'].filter(Boolean).length
  return <div className="furniture-catalog catalog-professional">
    <header className="catalog-pro-header"><strong>{scenariosOnly ? 'Cenários e paisagismo' : 'Biblioteca de móveis'}</strong><small>{catalog.length} objetos no catálogo</small></header>
    <div className="catalog-search"><Search aria-hidden="true"/><input aria-label="Buscar objetos" value={query} onChange={e => { setQuery(e.target.value); setVisibleCount(PAGE) }} placeholder={scenariosOnly ? 'Buscar árvores, carros...' : 'Buscar sofá, armário, cama...'}/></div>
    <div className="category-chips">{categories.map(value => <button type="button" aria-pressed={activeCategory === value} className={activeCategory === value ? 'active' : ''} onClick={() => { setCategory(value); setSubcategory('Todas'); setVisibleCount(PAGE) }} key={value}>{value === 'Favoritos' && <Heart/>}{value === 'Recentes' && <Clock3/>}{value}</button>)}</div>
    <details className="catalog-pro-filter-panel"><summary>Filtros {activeFilters > 0 ? `(${activeFilters})` : ''}<ChevronDown/></summary>
      <div className="catalog-filters">
        <label><span>Subcategoria</span><select value={subcategories.includes(subcategory) ? subcategory : 'Todas'} onChange={e => { setSubcategory(e.target.value); setVisibleCount(PAGE) }}>{subcategories.map(value => <option key={value}>{value}</option>)}</select></label>
        <label><span>Estilo</span><select value={style} onChange={e => { setStyle(e.target.value); setVisibleCount(PAGE) }}>{styles.map(value => <option key={value}>{value}</option>)}</select></label>
        <label><span>Material</span><select value={material} onChange={e => { setMaterial(e.target.value); setVisibleCount(PAGE) }}>{materials.map(value => <option key={value}>{value}</option>)}</select></label>
        <label><span>Instalação</span><select value={placement} onChange={e => { setPlacement(e.target.value as 'Todos' | PlacementType); setVisibleCount(PAGE) }}><option>Todos</option>{Object.entries(placementLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label><span>Tipo de modelo</span><select value={format} onChange={e => { setFormat(e.target.value); setVisibleCount(PAGE) }}><option>Todos</option><option value="external">GLB / glTF</option><option value="procedural">Paramétrico / procedural</option></select></label>
        <label><span>Ordenar</span><select value={sort} onChange={e => { setSort(e.target.value as SortMode); setVisibleCount(PAGE) }}><option value="alphabetical">A–Z</option><option value="smallest">Menores</option><option value="largest">Maiores</option><option value="recent">Usados recentemente</option></select></label>
      </div>
      <button type="button" className="catalog-pro-reset" onClick={reset}>Limpar filtros</button>
    </details>
    <div className="catalog-count" aria-live="polite"><span>{visible.length} de {filtered.length} itens</span><small>Arraste ou adicione</small></div>
    <div className="furniture-groups">{groups.map(group => <details key={group.name} open><summary>{group.name}<small>{group.total}</small><ChevronDown/></summary><div className="furniture-grid">{group.items.map(item => <article key={item.id} title={`${item.name} — ${item.description}`} draggable onDragStart={event => { event.dataTransfer.setData('application/x-arqplan-furniture', item.id); event.dataTransfer.effectAllowed = 'copy'; remember(item.id) }} onDoubleClick={() => add(item.id)}>
      <button type="button" aria-label={`${favorites.includes(item.id) ? 'Remover dos favoritos' : 'Favoritar'} ${item.name}`} aria-pressed={favorites.includes(item.id)} className={`favorite ${favorites.includes(item.id) ? 'active' : ''}`} onDoubleClick={e => e.stopPropagation()} onClick={() => setFavorites(list => list.includes(item.id) ? list.filter(id => id !== item.id) : [...list, item.id])}><Heart/></button>
      <div className="furniture-thumb"><FurnitureThumbnail item={item}/></div>
      <b title={item.name}>{item.name}</b>
      <span className="catalog-pro-dimensions" title="Largura × profundidade × altura">{formatSize(item.width)} × {formatSize(item.depth)} × {formatSize(item.height)} m</span>
      <em>{item.category} · {placementLabels[item.placementType]}</em>
      {isExternal(item) && <span className="catalog-pro-model" title="Referência a modelo externo; disponibilidade do arquivo não verificada">GLB / glTF</span>}
      <button type="button" className="quick-add" onDoubleClick={e => e.stopPropagation()} onClick={() => add(item.id)}>+ Adicionar</button>
    </article>)}</div></details>)}</div>
    {visibleCount < filtered.length && <button type="button" className="catalog-load-more" onClick={() => setVisibleCount(count => count + PAGE)}>Carregar mais {Math.min(PAGE, filtered.length - visibleCount)} itens</button>}
    {!filtered.length && <div className="catalog-empty">Nenhum objeto encontrado.<button type="button" className="catalog-pro-reset" onClick={reset}>Limpar busca e filtros</button></div>}
  </div>
}
