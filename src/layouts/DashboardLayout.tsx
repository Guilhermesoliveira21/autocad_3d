import { FolderKanban, Grid2X2, Heart, HelpCircle, Images, LayoutDashboard, Library, Menu, Plus, Settings, Sparkles } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { brandConfig } from '@/app/config/brand.config'
import { Logo } from '@/shared/components/brand/Logo'

const nav = [[paths.dashboard, 'Visão geral', LayoutDashboard, true], [paths.projects, 'Meus projetos', FolderKanban], [paths.newProject, 'Novo projeto', Plus], [paths.templates, 'Templates', Grid2X2], [paths.materials, 'Materiais', Library], [paths.favorites, 'Favoritos', Heart], [paths.gallery, 'Galeria', Images], [paths.subscription, 'Minha assinatura', Sparkles], [paths.settings, 'Configurações', Settings], [paths.help, 'Central de ajuda', HelpCircle]] as const

export default function DashboardLayout() {
  return <div className="dashboard-shell"><aside className="dashboard-sidebar"><Link className="dashboard-brand" to={paths.home}><Logo tone="light" /></Link><span className="demo-badge">Modo demonstração</span><nav>{nav.map(([to, label, Icon, end]) => <NavLink key={to} to={to} end={end === true}><Icon />{label}</NavLink>)}</nav><div className="sidebar-plan"><small>Plano atual</small><b>Demonstração local</b><Link to={paths.subscription}>Conhecer planos</Link></div></aside><main className="dashboard-main"><header className="dashboard-header"><button aria-label="Abrir menu"><Menu /></button><div><b>{brandConfig.name}</b><small>{brandConfig.slogan}</small></div><Link className="avatar" to={paths.settings} aria-label="Configurações do perfil">AP</Link></header><Outlet /></main></div>
}
