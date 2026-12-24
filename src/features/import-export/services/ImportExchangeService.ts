import type { ImportContext, ProjectImporter } from '../domain/types'
import { ImportExchangeError } from '../domain/errors'
import { JsonProjectImporter } from '../importers/JsonProjectImporter'

export class ImporterFactory {
  private readonly importers: ProjectImporter[]
  constructor(importers: ProjectImporter[] = [new JsonProjectImporter()]) {
    this.importers = importers
  }
  resolve(file: File): ProjectImporter {
    if (!file.name.toLowerCase().endsWith('.json')) {
      throw new ImportExchangeError('Apenas backups JSON são aceitos.', 'FORMAT_NOT_IMPLEMENTED')
    }
    const importer = this.importers.find(candidate => candidate.canImport(file))
    if (!importer) throw new ImportExchangeError('Backup JSON incompatível.', 'UNKNOWN_FORMAT')
    return importer
  }
}

export class ImportExchangeService {
  private readonly factory: ImporterFactory
  constructor(factory = new ImporterFactory()) {
    this.factory = factory
  }
  async importProject(file: File, context?: ImportContext) {
    return this.factory.resolve(file).import(file, context)
  }
}

export const importExchangeService = new ImportExchangeService()
