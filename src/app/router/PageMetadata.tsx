import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { brandConfig } from '@/app/config/brand.config'

const routeTitles: Record<string, string> = {
  '/': 'Software de arquitetura 2D e 3D online',
  '/recursos': 'Recursos', '/planos': 'Planos', '/sobre': 'Sobre', '/contato': 'Contato',
  '/termos': 'Termos de uso', '/privacidade': 'Privacidade', '/login': 'Entrar', '/cadastro': 'Criar conta',
  '/esqueci-minha-senha': 'Recuperar acesso', '/redefinir-senha': 'Redefinir senha', '/app': 'Dashboard',
}

const homeDescription = 'Crie plantas 2D, modele ambientes em 3D e apresente projetos de arquitetura e interiores em uma única plataforma online.'

function setMeta(selector: string, attributes: Record<string, string>) {
  let element = document.head.querySelector<HTMLMetaElement>(selector)
  if (!element) {
    element = document.createElement('meta')
    document.head.appendChild(element)
  }
  Object.entries(attributes).forEach(([key, value]) => element?.setAttribute(key, value))
}

export function PageMetadata() {
  const { pathname } = useLocation()
  useEffect(() => {
    const section = pathname.startsWith('/editor/') ? 'Editor' : pathname.startsWith('/app/projetos') ? 'Projetos' : routeTitles[pathname] ?? brandConfig.name
    document.title = `${section} | ${brandConfig.name}`
    const isHome = pathname === '/'
    const description = isHome ? homeDescription : brandConfig.description
    const canonicalUrl = `${window.location.origin}${pathname}`
    setMeta('meta[name="description"]', { name: 'description', content: description })
    setMeta('meta[property="og:title"]', { property: 'og:title', content: document.title })
    setMeta('meta[property="og:description"]', { property: 'og:description', content: description })
    setMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl })
    setMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
    setMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: document.title })
    setMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description })
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = canonicalUrl

    const schemaId = 'arqplan-structured-data'
    document.getElementById(schemaId)?.remove()
    if (isHome) {
      const schema = document.createElement('script')
      schema.id = schemaId
      schema.type = 'application/ld+json'
      schema.text = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: brandConfig.name,
        applicationCategory: 'DesignApplication',
        operatingSystem: 'Web',
        description: homeDescription,
        url: canonicalUrl,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL', description: 'Plano gratuito; sem cobrança ativa nesta versão.' },
      })
      document.head.appendChild(schema)
    }
  }, [pathname])
  return null
}
