import { useState, type FormEvent } from 'react'
import { Import, LayoutTemplate, Square } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { usePlanStore } from '@/store'

export default function NewProjectPage() {
  const navigate = useNavigate(), create = usePlanStore(state => state.newProject), rename = usePlanStore(state => state.renameProject)
  const [name, setName] = useState('Novo projeto')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    create(); const id = usePlanStore.getState().activeProjectId; rename(name.trim()); navigate(paths.editor(id))
  }
  return <section className="dashboard-content narrow">
    <div className="dashboard-title"><div><span className="eyebrow">Novo projeto</span><h1>Como você quer começar?</h1><p>Crie uma planta vazia ou use um modelo existente.</p></div></div>
    <div className="choice-grid ux-start-options">
      <div className="ux-start-card"><Square/><b>Projeto em branco</b><span>Defina o nome abaixo e desenhe no editor.</span></div>
      <Link className="ux-start-card" to={paths.templates}><LayoutTemplate/><b>Usar um template</b><span>Escolha um projeto pronto para editar.</span></Link>
      <Link className="ux-start-card" to={paths.projects}><Import/><b>Abrir projeto existente</b><span>Acesse os projetos deste navegador.</span></Link>
    </div>
    <form className="new-project-form" onSubmit={submit}>
      <label>Nome do projeto<input value={name} onChange={event => setName(event.target.value)} maxLength={80} required /></label>
      <p>O desenho usa metros. Ajuste medidas e alturas nas propriedades do editor. Para importar um backup JSON, use Projeto → Importar no editor.</p>
      <button className="button primary" type="submit" disabled={!name.trim()}>Criar e abrir editor</button>
    </form>
  </section>
}
