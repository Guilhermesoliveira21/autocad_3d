import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { paths } from './paths'

const PublicLayout = lazy(() => import('@/layouts/PublicLayout'))
const DashboardLayout = lazy(() => import('@/layouts/DashboardLayout'))
const LandingPage = lazy(() => import('@/pages/public/LandingPage'))
const PublicPage = lazy(() => import('@/pages/public/PublicPage'))
const AuthPage = lazy(() => import('@/pages/auth/AuthPage'))
const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage'))
const ProjectsPage = lazy(() => import('@/pages/dashboard/ProjectsPage'))
const NewProjectPage = lazy(() => import('@/pages/dashboard/NewProjectPage'))
const PlaceholderPage = lazy(() => import('@/pages/dashboard/PlaceholderPage'))
const TemplatesPage = lazy(() => import('@/pages/dashboard/TemplatesPage'))
const TemplateDetailsPage = lazy(() => import('@/pages/dashboard/TemplateDetailsPage'))
const EditorPage = lazy(() => import('@/pages/editor/EditorPage'))
const NotFoundPage = lazy(() => import('@/pages/errors/NotFoundPage'))

export function AppRouter() {
  return <Routes>
    <Route element={<PublicLayout />}>
      <Route path={paths.home} element={<LandingPage />} />
      <Route path={paths.features} element={<PublicPage kind="features" />} />
      <Route path={paths.pricing} element={<PublicPage kind="pricing" />} />
      <Route path={paths.about} element={<PublicPage kind="about" />} />
      <Route path={paths.contact} element={<PublicPage kind="contact" />} />
      <Route path={paths.terms} element={<PublicPage kind="terms" />} />
      <Route path={paths.privacy} element={<PublicPage kind="privacy" />} />
    </Route>
    <Route path={paths.login} element={<AuthPage mode="login" />} />
    <Route path={paths.register} element={<AuthPage mode="register" />} />
    <Route path={paths.forgotPassword} element={<AuthPage mode="forgot" />} />
    <Route path={paths.resetPassword} element={<AuthPage mode="reset" />} />
    <Route path={paths.demo} element={<DemoRedirect />} />
    <Route path="/app" element={<DashboardLayout />}>
      <Route index element={<DashboardPage />} />
      <Route path="projetos" element={<ProjectsPage />} />
      <Route path="projetos/novo" element={<NewProjectPage />} />
      <Route path="projetos/:projectId" element={<ProjectsPage />} />
      <Route path="templates" element={<TemplatesPage />} />
      <Route path="templates/:templateId" element={<TemplateDetailsPage />} />
      <Route path="materiais" element={<PlaceholderPage title="Biblioteca de materiais" />} />
      <Route path="favoritos" element={<PlaceholderPage title="Favoritos" />} />
      <Route path="galeria" element={<PlaceholderPage title="Galeria" />} />
      <Route path="assinatura" element={<PlaceholderPage title="Minha assinatura" />} />
      <Route path="configuracoes/*" element={<PlaceholderPage title="Configurações" />} />
      <Route path="ajuda" element={<PlaceholderPage title="Central de ajuda" />} />
    </Route>
    <Route path="/editor/:projectId/*" element={<EditorPage />} />
    <Route path="/projeto/:projectId/visualizar" element={<EditorPage preview />} />
    <Route path="*" element={<NotFoundPage />} />
  </Routes>
}

function DemoRedirect() {
  const id = readDemoProjectId()
  return <Navigate replace to={id ? paths.editor(id) : paths.dashboard} />
}

function readDemoProjectId() {
  const raw = localStorage.getItem('arqplan-projects')
  try {
    const parsed = raw ? JSON.parse(raw) as { state?: { activeProjectId?: string } } : null
    return parsed?.state?.activeProjectId
  } catch { return undefined }
}
