import type { Project } from '@/types'

export const TEMPLATE_CATEGORIES = ['Apartamentos', 'Casas térreas', 'Sobrados', 'Studios', 'Cozinhas', 'Dormitórios', 'Salas', 'Banheiros', 'Lavanderias', 'Varandas', 'Escritórios', 'Lojas', 'Restaurantes', 'Clínicas', 'Projetos acadêmicos', 'ArqPlan Education', 'Pessoal'] as const
export type TemplateCategory = typeof TEMPLATE_CATEGORIES[number]
export type ArchitecturalStyle = 'Moderno' | 'Minimalista' | 'Industrial' | 'Escandinavo' | 'Japandi' | 'Contemporâneo' | 'Rústico' | 'Clássico' | 'Luxuoso'
export type TemplateAccess = 'free' | 'premium' | 'academic' | 'personal'
export type TemplateImportMode = 'complete' | 'structure' | 'structure-furniture' | 'structure-finishes' | 'without-decoration' | 'without-installations'

export type ProjectTemplate = {
  id: string; name: string; description: string; category: TemplateCategory; style: ArchitecturalStyle
  access: TemplateAccess; featured: boolean; bedrooms: number; bathrooms: number; floors: number; furnished: boolean
  author: string; license: string; publicationStatus: 'published' | 'draft'; publishedAt: string
  project: Project; personal?: boolean; price?: number | null; usageCount?: number; rating?: number
}

export type TemplateFilters = {
  query: string; category: 'all' | TemplateCategory; access: 'all' | TemplateAccess; furnished: 'all' | 'yes' | 'no'
  style: 'all' | ArchitecturalStyle; bedrooms: 'all' | number; bathrooms: 'all' | number; floors: 'all' | number
  minArea: number; maxArea: number; favoritesOnly: boolean; recentOnly: boolean
  sort: 'recent' | 'used' | 'area-asc' | 'area-desc' | 'name'
}

export type SaveTemplateInput = Pick<ProjectTemplate, 'name' | 'description' | 'category' | 'style'> & {
  visibility: 'private' | 'shared'; includeFurniture: boolean; includeFinishes: boolean; includeInstallations: boolean
}
