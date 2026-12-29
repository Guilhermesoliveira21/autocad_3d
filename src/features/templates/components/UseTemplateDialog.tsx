import { useDialogFocus } from '@/shared/hooks/useDialogFocus'
import { useState } from 'react'
import { X } from 'lucide-react'
import { useCreateFromTemplate } from '../hooks/useCreateFromTemplate'
import type { ProjectTemplate, TemplateImportMode } from '../types/template.types'

const options: [TemplateImportMode, string, string][] = [
  ['complete', 'Projeto completo', 'Estrutura, acabamentos, móveis e instalações'],
  ['structure', 'Somente estrutura', 'Paredes, ambientes e aberturas'],
  ['structure-furniture', 'Estrutura e móveis', 'Sem acabamentos e instalações'],
  ['structure-finishes', 'Estrutura e acabamentos', 'Sem móveis e instalações'],
  ['without-decoration', 'Sem decoração', 'Mantém acabamentos e instalações'],
  ['without-installations', 'Sem instalações', 'Mantém móveis e acabamentos'],
]

export function UseTemplateDialog({ template, onClose }: { template: ProjectTemplate; onClose: () => void }) {
  const dialog = useDialogFocus(true, onClose)
  const [name, setName] = useState(`${template.name} — novo projeto`), [mode, setMode] = useState<TemplateImportMode>('complete'), createFromTemplate = useCreateFromTemplate()
  return <div className="template-dialog-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}><div className="template-dialog" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="use-template-title"><header><div><small>CRIAR A PARTIR DO MODELO</small><h2 id="use-template-title">{template.name}</h2></div><button onClick={onClose} aria-label="Fechar"><X /></button></header><label>Nome do novo projeto<input value={name} onChange={event => setName(event.target.value)} maxLength={90} autoFocus /></label><fieldset><legend>Elementos incluídos</legend>{options.map(([value, label, description]) => <label key={value}><input type="radio" name="mode" value={value} checked={mode === value} onChange={() => setMode(value)} /><span><b>{label}</b><small>{description}</small></span></label>)}</fieldset><p>Uma cópia independente com novos identificadores será criada. O template original não será modificado.</p><div className="dialog-actions"><button onClick={onClose}>Cancelar</button><button className="primary" onClick={() => createFromTemplate(template, name, mode)} disabled={!name.trim()}>Criar projeto</button></div></div></div>
}
