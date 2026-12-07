import { useNavigate } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { usePlanStore } from '@/store'
import { templateRepository } from '../repositories/template.repository'
import { createProjectFromTemplate } from '../services/template.service'
import type { ProjectTemplate, TemplateImportMode } from '../types/template.types'

export function useCreateFromTemplate() {
  const addProject = usePlanStore(state => state.addProject), navigate = useNavigate()
  return (template: ProjectTemplate, name: string, mode: TemplateImportMode) => {
    const project = createProjectFromTemplate(template, name, mode)
    addProject(project); templateRepository.markRecent(template.id); navigate(paths.editor(project.id))
  }
}
