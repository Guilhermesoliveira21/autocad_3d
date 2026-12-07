import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { brandConfig } from '@/app/config/brand.config'

const routeTitles: Record<string, string> = {
  '/': brandConfig.slogan,
  '/recursos': 'Recursos', '/planos': 'Planos', '/sobre': 'Sobre', '/contato': 'Contato',
  '/termos': 'Termos de uso', '/privacidade': 'Privacidade', '/login': 'Entrar', '/cadastro': 'Criar conta',
  '/esqueci-minha-senha': 'Recuperar acesso', '/redefinir-senha': 'Redefinir senha', '/app': 'Dashboard',
}

export function PageMetadata() {
  const { pathname } = useLocation()
  useEffect(() => {
    const section = pathname.startsWith('/editor/') ? 'Editor' : pathname.startsWith('/app/projetos') ? 'Projetos' : routeTitles[pathname] ?? brandConfig.name
    document.title = `${section} | ${brandConfig.name}`
  }, [pathname])
  return null
}
