import type { ImportContext, ProjectImporter } from '../domain/types'
import { ImportExchangeError } from '../domain/errors'
import { ArqPlanImporter } from '../importers/ArqPlanImporter'
import { JsonProjectImporter } from '../importers/JsonProjectImporter'
import { detectImportFormat, formatGuidance } from './fileFormat'

export class ImporterFactory {
  constructor(private readonly importers: ProjectImporter[]) {}

  resolve(file: File) {
    const format = detectImportFormat(file)
    const importer = this.importers.find(candidate => candidate.canImport(file))
    if (importer) return importer
    if (format) throw new ImportExchangeError(`${formatGuidance[format].label}: ${formatGuidance[format].guidance}`, 'FORMAT_NOT_IMPLEMENTED')
    throw new ImportExchangeError('Não foi possível identificar o formato do arquivo.', 'UNKNOWN_FORMAT')
  }
}

export class ImportExchangeService {
  constructor(private readonly factory = new ImporterFactory([new ArqPlanImporter(), new JsonProjectImporter()])) {}
  importProject(file: File, context?: ImportContext) { return this.factory.resolve(file).import(file, context) }
}

export const importExchangeService = new ImportExchangeService()
