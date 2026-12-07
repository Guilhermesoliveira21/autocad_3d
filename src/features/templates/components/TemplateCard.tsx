import { Copy, Eye, Heart, MoreHorizontal, Pencil, Ruler, Sparkles, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import type { ProjectTemplate } from '../types/template.types'
import { calculateProjectArea } from '../services/template.service'
import { TemplatePreview2D } from './TemplatePreview2D'

type Props = { template: ProjectTemplate; favorite: boolean; onFavorite: () => void; onUse: () => void; onRename?: () => void; onDuplicate?: () => void; onDelete?: () => void }
export function TemplateCard({ template, favorite, onFavorite, onUse, onRename, onDuplicate, onDelete }: Props) {
  const access = template.access === 'free' ? 'Gratuito' : template.access === 'academic' ? 'Education' : template.access === 'personal' ? 'Pessoal' : 'Premium'
  return <article className="template-card"><div className="template-thumbnail"><TemplatePreview2D project={template.project} /><span className={`template-access ${template.access}`}>{access}</span><button className={favorite ? 'favorite active' : 'favorite'} onClick={onFavorite} aria-label={favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}><Heart /></button></div><div className="template-card-body"><div className="template-card-heading"><div><small>{template.category}</small><h3>{template.name}</h3></div>{template.personal && <details className="template-menu"><summary aria-label="Ações do template"><MoreHorizontal /></summary><div>{onRename && <button onClick={onRename}><Pencil />Renomear</button>}{onDuplicate && <button onClick={onDuplicate}><Copy />Duplicar</button>}{onDelete && <button className="danger" onClick={onDelete}><Trash2 />Excluir</button>}</div></details>}</div><p>{template.description}</p><div className="template-meta"><span><Ruler />{calculateProjectArea(template.project).toFixed(1)} m²</span><span>{template.project.rooms.length} ambientes</span><span>{template.style}</span></div><div className="template-card-actions"><Link to={paths.template(template.id)}><Eye />Visualizar</Link><button onClick={onUse}><Sparkles />Utilizar</button></div></div></article>
}
