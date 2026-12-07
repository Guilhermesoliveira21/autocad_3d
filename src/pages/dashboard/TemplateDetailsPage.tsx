import { lazy, Suspense, useState } from 'react'
import { ArrowLeft, Box, Ruler, Sparkles } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useTemplates } from '@/features/templates/hooks/useTemplates'
import { calculateProjectArea } from '@/features/templates/services/template.service'
import { TemplatePreview2D } from '@/features/templates/components/TemplatePreview2D'
import { UseTemplateDialog } from '@/features/templates/components/UseTemplateDialog'
import { paths } from '@/app/router/paths'
import '@/features/templates/templates.css'

const Preview3D = lazy(() => import('@/features/templates/components/TemplatePreview3D'))
export default function TemplateDetailsPage() {
  const { templateId } = useParams(), { templates } = useTemplates(), template = templates.find(item => item.id === templateId), [view, setView] = useState<'2d' | '3d'>('2d'), [using, setUsing] = useState(false)
  if (!template) return <Navigate replace to={paths.templates}/>
  const project = template.project, width = Math.max(...project.walls.flatMap(wall => [wall.start.x, wall.end.x])), length = Math.max(...project.walls.flatMap(wall => [wall.start.y, wall.end.y]))
  return <section className="dashboard-content template-details-page"><Link className="back-link" to={paths.templates}><ArrowLeft/>Voltar para templates</Link><div className="template-details-header"><div><span className={`template-access ${template.access}`}>{template.access}</span><h1>{template.name}</h1><p>{template.description}</p><div className="template-meta large"><span><Ruler/>{calculateProjectArea(project).toFixed(1)} m²</span><span>{project.rooms.length} ambientes</span><span>{template.style}</span></div></div><button className="button primary" onClick={() => setUsing(true)}><Sparkles/>Utilizar template</button></div><div className="template-preview-panel"><div className="preview-tabs"><button className={view === '2d' ? 'active' : ''} onClick={() => setView('2d')}>Planta 2D</button><button className={view === '3d' ? 'active' : ''} onClick={() => setView('3d')}><Box/>Visualização 3D</button></div>{view === '2d' ? <TemplatePreview2D project={project} interactive/> : <Suspense fallback={<div className="preview-loading">Carregando prévia 3D…</div>}><Preview3D project={project}/></Suspense>}</div><div className="template-info-grid"><article><h2>Dimensões</h2><p>{width.toFixed(2)} × {length.toFixed(2)} m</p><h2>Ambientes</h2><ul>{project.rooms.map(room => <li key={room.id}>{room.name}<span>{(room.width * room.length).toFixed(1)} m²</span></li>)}</ul></article><article><h2>Conteúdo editável</h2><ul><li>Paredes <span>{project.walls.length}</span></li><li>Portas e janelas <span>{project.openings.length}</span></li><li>Móveis <span>{project.furniture.length}</span></li><li>Pontos elétricos <span>{project.electricalPoints.length}</span></li></ul><h2>Materiais</h2><p>{[...new Set(project.rooms.map(room => room.floor))].join(', ')}</p></article></div>{using && <UseTemplateDialog template={template} onClose={() => setUsing(false)}/>}</section>
}
