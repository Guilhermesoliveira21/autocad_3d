import { useCallback } from 'react'
import { templateRepository } from '../repositories/template.repository'
import { createPersonalTemplate } from '../services/template.service'
import type { Project } from '@/types'
import type { SaveTemplateInput } from '../types/template.types'

export function useSaveAsTemplate(project: Project) {
  return useCallback((input: SaveTemplateInput) => { const template = createPersonalTemplate(project, input); templateRepository.savePersonal(template); return template }, [project])
}
