import { useState, type FormEvent } from 'react'
import { Box, Building2, Home, Import, LayoutTemplate, Square } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { usePlanStore } from '@/store'

const choices = [{ id: 'blank', label: 'Projeto em branco', icon: Square }, { id: 'apartment', label: 'Apartamento', icon: Building2 }, { id: 'house', label: 'Casa', icon: Home }, { id: 'office', label: 'Escritório', icon: Box }, { id: 'room', label: 'Ambiente individual', icon: LayoutTemplate }, { id: 'import', label: 'Importar projeto', icon: Import }]
export default function NewProjectPage() {
  const navigate = useNavigate(), create = usePlanStore(state => state.newProject), rename = usePlanStore(state => state.renameProject)
  const [name, setName] = useState('Novo projeto'), [type, setType] = useState('blank')
  const submit = (event: FormEvent) => { event.preventDefault(); create(); const id = usePlanStore.getState().activeProjectId; rename(name.trim() || 'Projeto sem nome'); navigate(paths.editor(id)) }
  return <section className="dashboard-content narrow"><div className="dashboard-title"><div><span className="eyebrow">Novo projeto</span><h1>O que você quer criar?</h1><p>Escolha um ponto de partida. Templates serão conectados em uma etapa futura.</p></div></div><form className="new-project-form" onSubmit={submit}><div className="choice-grid">{choices.map(({ id, label, icon: Icon }) => <button type="button" key={id} disabled={id === 'import'} className={type === id ? 'selected' : ''} onClick={() => setType(id)}><Icon /><b>{label}</b>{id === 'import' && <small>Em preparação</small>}</button>)}</div><label>Nome do projeto<input value={name} onChange={event => setName(event.target.value)} maxLength={80} required /></label><div className="form-row"><label>Unidade de medida<select defaultValue="m"><option value="m">Metros</option><option value="cm">Centímetros</option></select></label><label>Pé-direito padrão<input type="number" min="2" max="10" step="0.05" defaultValue="2.70" /></label></div><button className="button primary" type="submit">Criar e abrir editor</button></form></section>
}
