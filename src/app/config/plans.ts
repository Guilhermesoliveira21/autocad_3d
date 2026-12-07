export type PlanAvailability = 'available' | 'planned'
export type Plan = { id: string; name: string; price: string; description: string; featured?: boolean; features: { label: string; availability: PlanAvailability }[] }
const features = (labels: string[], planned: string[] = []) => labels.map(label => ({ label, availability: planned.includes(label) ? 'planned' as const : 'available' as const }))
export const PLANS: Plan[] = [
  { id: 'free', name: 'Gratuito', price: 'R$ 0', description: 'Para começar a projetar.', features: features(['Um projeto', 'Editor básico', 'Visualização 3D', 'Catálogo limitado']) },
  { id: 'student', name: 'Estudante', price: 'R$ 19,90/mês', description: 'Para aprender e evoluir.', features: features(['Até dez projetos', 'Editor completo', 'Recursos educacionais', 'Exportações'], ['Recursos educacionais']) },
  { id: 'professional', name: 'Profissional', price: 'R$ 49,90/mês', description: 'Para projetos profissionais.', featured: true, features: features(['Projetos ilimitados*', 'Móveis planejados', 'Materiais personalizados', 'Renderização avançada', 'Orçamentos'], ['Renderização avançada', 'Orçamentos']) },
  { id: 'office', name: 'Escritório', price: 'R$ 129,90/mês', description: 'Para equipes de arquitetura.', features: features(['Recursos profissionais', 'Múltiplos usuários', 'Compartilhamento', 'Gestão de projetos'], ['Recursos profissionais', 'Múltiplos usuários', 'Compartilhamento', 'Gestão de projetos']) },
]
