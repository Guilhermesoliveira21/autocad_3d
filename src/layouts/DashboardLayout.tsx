import { useState, useEffect } from 'react'
import { useDialogFocus } from '@/shared/hooks/useDialogFocus'
import { FolderKanban, Grid2X2, Heart, HelpCircle, Images, LayoutDashboard, Library, Menu, Plus, Settings, Sparkles } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { brandConfig } from '@/app/config/brand.config'
import { Logo } from '@/shared/components/brand/Logo'

const nav = [[paths.dashboard, 'Visão geral', LayoutDashboard, true], [paths.projects, 'Meus projetos', FolderKanban], [paths.newProject, 'Novo projeto', Plus], [paths.templates, 'Templates', Grid2X2], [paths.materials, 'Materiais', Library], [paths.favorites, 'Favoritos', Heart], [paths.gallery, 'Galeria', Images], [paths.subscription, 'Minha assinatura', Sparkles], [paths.settings, 'Configurações', Settings], [paths.help, 'Central de ajuda', HelpCircle]] as const

export default function DashboardLayout() {
  const [menuOpen,setMenuOpen] = useState(false)
  const menu = useDialogFocus<HTMLElement>(menuOpen,()=>setMenuOpen(false))
  useEffect(()=>{const media=window.matchMedia('(min-width:641px)');const close=()=>{if(media.matches)setMenuOpen(false)};media.addEventListener('change',close);return()=>media.removeEventListener('change',close)},[])
  return <div className={`dashboard-shell ${menuOpen ? "menu-open" : ""}`}><aside id="dashboard-navigation" ref={menu} tabIndex={-1} className="dashboard-sidebar" role={menuOpen ? "dialog" : undefined} aria-modal={menuOpen ? true : undefined} aria-label="Menu principal"><Link className="dashboard-brand" to={paths.home}><Logo tone="dark" /></Link><span className="demo-badge">Modo demonstração</span><nav onClick={()=>setMenuOpen(false)}>{nav.map(([to, label, Icon, end]) => <NavLink key={to} to={to} end={end === true}><Icon />{label}</NavLink>)}</nav><div className="sidebar-plan"><small>Plano atual</small><b>Demonstração local</b><Link to={paths.subscription}>Conhecer planos</Link></div></aside>{menuOpen&&<button className="dashboard-scrim" aria-label="Fechar menu" onClick={()=>setMenuOpen(false)}/>}<main className="dashboard-main"><header className="dashboard-header"><button aria-label="Abrir menu" aria-controls="dashboard-navigation" aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)}><Menu /></button><div><b>{brandConfig.name}</b><small>{brandConfig.slogan}</small></div><Link className="avatar" to={paths.settings} aria-label="Configurações do perfil">AP</Link></header><Outlet /></main></div>
}
