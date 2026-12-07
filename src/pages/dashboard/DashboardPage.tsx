import { ArrowRight, FolderKanban, Plus, Ruler } from 'lucide-react'
import { Link } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { usePlanStore } from '@/store'

export default function DashboardPage() {
  const projects = usePlanStore(state => state.projects)
  const recent = [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4)
  const totalRooms = projects.reduce((sum, project) => sum + project.rooms.length, 0)
  return <section className="dashboard-content"><div className="dashboard-title"><div><span className="eyebrow">Visão geral</span><h1>Continue criando.</h1><p>Gerencie seus projetos locais e retome de onde parou.</p></div><Link className="button primary" to={paths.newProject}><Plus /> Criar projeto</Link></div><div className="stat-grid"><article><span><FolderKanban /></span><div><small>Projetos neste navegador</small><strong>{projects.length}</strong></div></article><article><span><Ruler /></span><div><small>Ambientes desenhados</small><strong>{totalRooms}</strong></div></article></div><div className="panel-heading"><div><h2>Projetos recentes</h2><p>Dados reais armazenados localmente.</p></div><Link to={paths.projects}>Ver todos <ArrowRight /></Link></div>{recent.length ? <div className="project-grid">{recent.map(project => <article className="project-card" key={project.id}><div className="project-thumb"><span>{project.rooms.length} ambientes</span></div><h3>{project.name}</h3><p>{project.walls.length} paredes · atualizado em {new Date(project.updatedAt).toLocaleDateString('pt-BR')}</p><Link className="button secondary" to={paths.editor(project.id)}>Abrir editor</Link></article>)}</div> : <div className="empty-state"><FolderKanban /><h2>Nenhum projeto ainda</h2><p>Crie seu primeiro projeto para começar.</p><Link className="button primary" to={paths.newProject}>Criar projeto</Link></div>}</section>
}
