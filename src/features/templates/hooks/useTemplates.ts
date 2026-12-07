import { useMemo, useState } from 'react'
import { BUILT_IN_TEMPLATES } from '../catalog'
import { templateRepository } from '../repositories/template.repository'
import type { ProjectTemplate, TemplateFilters } from '../types/template.types'
import { calculateProjectArea } from '../services/template.service'

export function useTemplates() {
  const [personal, setPersonal] = useState(templateRepository.personal)
  const [favorites, setFavorites] = useState(templateRepository.favorites)
  const templates = useMemo(() => [...BUILT_IN_TEMPLATES, ...personal], [personal])
  const refreshPersonal = () => setPersonal(templateRepository.personal())
  return {
    templates, favorites, recent: templateRepository.recent(),
    toggleFavorite: (id: string) => setFavorites(templateRepository.toggleFavorite(id)),
    removePersonal: (id: string) => { templateRepository.removePersonal(id); refreshPersonal() },
    duplicatePersonal: (id: string) => { templateRepository.duplicatePersonal(id); refreshPersonal() },
    renamePersonal: (id: string, name: string) => { templateRepository.renamePersonal(id, name); refreshPersonal() },
    refreshPersonal,
  }
}

export function filterTemplates(templates: ProjectTemplate[], filters: TemplateFilters, favorites: string[] = [], recent: string[] = []) {
  const query = filters.query.toLocaleLowerCase('pt-BR').trim()
  return templates.filter(item => {
    const area = calculateProjectArea(item.project)
    return (!query || `${item.name} ${item.description} ${item.style} ${item.category}`.toLocaleLowerCase('pt-BR').includes(query))
      && (filters.category === 'all' || item.category === filters.category)
      && (filters.access === 'all' || item.access === filters.access)
      && (filters.furnished === 'all' || item.furnished === (filters.furnished === 'yes'))
      && (filters.style === 'all' || item.style === filters.style)
      && (filters.bedrooms === 'all' || item.bedrooms === filters.bedrooms)
      && (filters.bathrooms === 'all' || item.bathrooms === filters.bathrooms)
      && (filters.floors === 'all' || item.floors === filters.floors)
      && (!filters.favoritesOnly || favorites.includes(item.id))
      && (!filters.recentOnly || recent.includes(item.id))
      && area >= filters.minArea && area <= filters.maxArea
  }).sort((a, b) => filters.sort === 'area-asc' ? calculateProjectArea(a.project) - calculateProjectArea(b.project) : filters.sort === 'area-desc' ? calculateProjectArea(b.project) - calculateProjectArea(a.project) : filters.sort === 'name' ? a.name.localeCompare(b.name, 'pt-BR') : filters.sort === 'used' ? (b.usageCount ?? 0) - (a.usageCount ?? 0) : b.publishedAt.localeCompare(a.publishedAt))
}
