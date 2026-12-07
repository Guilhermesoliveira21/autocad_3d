import { Menu, Moon, Sun, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { footerGroups } from '../constants/content'
import type { MarketingTheme } from '../hooks/useMarketingTheme'
import { Logo } from '@/shared/components/brand/Logo'
import { brandConfig } from '@/app/config/brand.config'

const navigation = [
  [paths.home, 'Início'], [paths.features, 'Recursos'], ['/#como-funciona', 'Como funciona'],
  [paths.pricing, 'Planos'], [paths.about, 'Sobre'], [paths.contact, 'Contato'],
] as const
const CURRENT_YEAR = new Date().getFullYear()

export function MarketingHeader({ theme, onThemeToggle }: { theme: MarketingTheme; onThemeToggle: () => void }) {
  const [open, setOpen] = useState(false)
  return <header className="marketing-header"><div className="marketing-container header-inner"><Link className="marketing-logo" to={paths.home} onClick={() => setOpen(false)}><Logo tone={theme} /></Link><nav className={open ? 'marketing-nav open' : 'marketing-nav'} aria-label="Navegação principal">{navigation.map(([to, label]) => to.startsWith('/#') ? <Link key={to} to={to} onClick={() => setOpen(false)}>{label}</Link> : <NavLink key={to} to={to} end={to === paths.home} onClick={() => setOpen(false)}>{label}</NavLink>)}<div className="mobile-nav-actions"><Link to={paths.login}>Entrar</Link><Link className="marketing-button primary" to={paths.register}>Começar gratuitamente</Link></div></nav><div className="marketing-header-actions"><button className="theme-toggle" type="button" onClick={onThemeToggle} aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}>{theme === 'dark' ? <Sun /> : <Moon />}</button><Link className="login-link" to={paths.login}>Entrar</Link><Link className="marketing-button primary" to={paths.register}>Começar gratuitamente</Link><button className="mobile-menu-button" type="button" onClick={() => setOpen(value => !value)} aria-expanded={open} aria-label={open ? 'Fechar menu' : 'Abrir menu'}>{open ? <X /> : <Menu />}</button></div></div></header>
}

export function MarketingFooter() {
  return <footer className="marketing-footer"><div className="marketing-container footer-grid"><div className="footer-brand"><Link className="marketing-logo" to={paths.home}><Logo tone="dark" /></Link><p>Crie plantas, visualize ambientes e planeje reformas em uma única plataforma.</p><small>{brandConfig.slogan}</small></div>{footerGroups.map(group => <nav key={group.title} aria-label={group.title}><strong>{group.title}</strong>{group.links.map(([label, to]) => <Link key={`${label}-${to}`} to={to}>{label}</Link>)}</nav>)}</div><div className="marketing-container footer-bottom"><span>© {CURRENT_YEAR} {brandConfig.name}.</span><span>Versão de demonstração · sem cobrança ativa</span></div></footer>
}
