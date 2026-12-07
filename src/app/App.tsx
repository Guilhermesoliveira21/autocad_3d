import { Suspense } from 'react'
import { AppProviders } from './providers/AppProviders'
import { AppRouter } from './router'
import { AppErrorBoundary } from '@/shared/components/feedback/AppErrorBoundary'
import '@/styles/platform.css'
import '@/styles/marketing.css'
import '@/styles/brand.css'
import { brandConfig } from './config/brand.config'
import { PageMetadata } from './router/PageMetadata'

export default function App() {
  return <AppErrorBoundary><AppProviders><PageMetadata /><Suspense fallback={<div className="route-loading" role="status">Carregando {brandConfig.name}…</div>}><AppRouter /></Suspense></AppProviders></AppErrorBoundary>
}
