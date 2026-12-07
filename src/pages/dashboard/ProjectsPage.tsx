import { Copy, FolderKanban, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { usePlanStore } from '@/store'

export default function ProjectsPage() {
  const projects = usePlanStore(state => state.projects), duplicate = usePlanStore(state => state.duplicateProject), remove = usePlanStore(state => state.deleteProject), open = usePlanStore(state => state.openProject), rename = usePlanStore(state => state.renameProject)
  const [query, setQuery] = useState('')
  const filtered = useMemo(() => projects.filter(project => project.name.toLowerCase().includes(query.toLowerCase())).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [projects, query])
  return <section className="dashboard-content"><div className="dashboard-title"><div><span className="eyebrow">Projetos</span><h1>Meus projetos</h1><p>{projects.length} {projects.length === 1 ? 'projeto salvo' : 'projetos salvos'} neste navegador.</p></div><Link className="button primary" to={paths.newProject}><Plus /> Novo projeto</Link></div><label className="search-input"><Search /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Pesquisar projetos" /></label>{filtered.length ? <div className="project-grid">{filtered.map(project => <article className="project-card" key={project.id}><div className="project-thumb"><span>{project.rooms.length} ambientes</span></div><h3>{project.name}</h3><p>{project.walls.length} paredes · {new Date(project.updatedAt).toLocaleDateString('pt-BR')}</p><div className="card-actions"><Link className="button secondary" to={paths.editor(project.id)} onClick={() => open(project.id)}>Abrir</Link><button title="Renomear" onClick={() => { const name = window.prompt('Novo nome do projeto', project.name); if (name?.trim()) { open(project.id); rename(name.trim()) } }}><Pencil /></button><button title="Duplicar" onClick={() => duplicate(project.id)}><Copy /></button><button title="Excluir" disabled={projects.length === 1} onClick={() => window.confirm(`Excluir ${project.name}? Esta ação não pode ser desfeita.`) && remove(project.id)}><Trash2 /></button></div></article>)}</div> : <div className="empty-state"><FolderKanban /><h2>Nenhum resultado</h2><p>Tente outro termo de pesquisa.</p></div>}</section>
}
