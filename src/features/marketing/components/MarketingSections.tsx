import { ArrowRight, Check, ChevronRight, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { PLANS } from '@/app/config/plans'
import { brandConfig } from '@/app/config/brand.config'
import { audiences, marketingFeatures, showcaseTabs, steps } from '../constants/content'
import { ProductPreview } from './ProductPreview'

export function HeroSection() {
  return <section className="marketing-hero"><div className="marketing-container hero-grid"><div className="hero-content"><span className="marketing-kicker"><Sparkles /> {brandConfig.slogan}</span><h1>Planeje com precisão.<br/><em>Crie projetos incríveis.</em></h1><p>Crie plantas arquitetônicas em 2D, visualize ambientes em 3D, personalize móveis e materiais e planeje reformas em uma única plataforma.</p><div className="hero-buttons"><Link className="marketing-button primary large" to={paths.register}>Começar gratuitamente <ArrowRight /></Link><Link className="marketing-button ghost large" to={paths.demo}>Explorar demonstração</Link></div><small>Conheça a versão de demonstração gratuitamente.</small></div><div className="hero-visual"><div className="preview-glow"/><ProductPreview/><div className="floating-note note-one"><Check /> Projeto salvo localmente</div><div className="floating-note note-two"><span className="tiny-cube"/> 2D e 3D integrados</div></div></div></section>
}

export function AudienceSection() {
  return <section className="marketing-section audience-section" id="publico"><div className="marketing-container"><SectionHeading eyebrow="Feito para quem projeta" title="Uma plataforma, diferentes formas de criar" description="Ferramentas acessíveis para profissionais, equipes e quem está aprendendo."/><div className="audience-grid">{audiences.map(({ icon: Icon, title, text }) => <article key={title}><span><Icon /></span><h3>{title}</h3><p>{text}</p></article>)}</div></div></section>
}

export function FeaturesSection() {
  return <section className="marketing-section feature-section"><div className="marketing-container"><SectionHeading eyebrow="Recursos integrados" title="Tudo o que o projeto precisa, no mesmo fluxo" description="Do desenho técnico à apresentação visual, com recursos futuros identificados com transparência."/><div className="bento-grid">{marketingFeatures.map(({ icon: Icon, title, text, benefit, status, size }) => <article key={title} className={`bento-card ${size ?? ''}`}><div className="feature-card-top"><span className="feature-card-icon"><Icon /></span><small className={status === 'planned' ? 'status planned' : 'status'}>{status === 'planned' ? 'Em desenvolvimento' : 'Disponível'}</small></div><h3>{title}</h3><p>{text}</p><strong>{benefit}</strong></article>)}</div></div></section>
}

export function ProductShowcase() {
  const [active, setActive] = useState<(typeof showcaseTabs)[number]>('Planta 2D')
  return <section className="marketing-section showcase-section"><div className="marketing-container"><SectionHeading eyebrow="Veja o produto" title="Um editor que acompanha cada decisão" description="Navegue por diferentes etapas do projeto sem fragmentar seu trabalho."/><div className="showcase-tabs" role="tablist" aria-label="Demonstrações do editor">{showcaseTabs.map(tab => <button role="tab" aria-selected={active === tab} key={tab} onClick={() => setActive(tab)}>{tab}{tab === 'Hidráulica' && <small>Em desenvolvimento</small>}</button>)}</div><div className="showcase-frame"><ProductPreview mode={active}/>{active === 'Hidráulica' && <div className="showcase-overlay"><span>Planejamento hidráulico</span><b>Interface em desenvolvimento</b><p>O componente está preparado para receber capturas reais quando o módulo estiver disponível.</p></div>}</div></div></section>
}

export function HowItWorksSection() {
  return <section className="marketing-section how-section" id="como-funciona"><div className="marketing-container"><SectionHeading eyebrow="Como funciona" title="Do primeiro traço a uma visão completa" description="Quatro etapas claras para transformar uma ideia em um projeto visual."/><div className="steps-grid">{steps.map(([number, title, text]) => <article key={number}><span>{number}</span><h3>{title}</h3><p>{text}</p></article>)}</div><div className="section-action"><Link className="marketing-button primary large" to={paths.demo}>Iniciar demonstração <ChevronRight /></Link></div></div></section>
}

export function PricingSection() {
  return <section className="marketing-section pricing-section"><div className="marketing-container"><SectionHeading eyebrow="Planos transparentes" title="Comece no seu ritmo" description="Valores provisórios. Nenhuma cobrança está habilitada durante a demonstração."/><div className="marketing-plans">{PLANS.map(plan => <article key={plan.id} className={plan.featured ? 'featured' : ''}>{plan.featured && <span className="recommended">Mais completo</span>}<h3>{plan.name}</h3><p>{plan.description}</p><strong>{plan.price}</strong><ul>{plan.features.map(item => <li key={item.label}><Check /> <span>{item.label}</span>{item.availability === 'planned' && <small>Planejado</small>}</li>)}</ul><Link className={`marketing-button ${plan.featured ? 'primary' : 'ghost'}`} to={paths.pricing}>Conhecer o plano</Link></article>)}</div></div></section>
}

export function CTASection() {
  return <section className="cta-section"><div className="marketing-container"><span className="marketing-kicker">{brandConfig.slogan}</span><h2>Seu próximo projeto pode começar agora.</h2><p>Explore os recursos já disponíveis no modo demonstração.</p><div><Link className="marketing-button light large" to={paths.demo}>Abrir demonstração <ArrowRight /></Link><Link className="marketing-button dark-ghost large" to={paths.features}>Ver todos os recursos</Link></div></div></section>
}

export function SectionHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="marketing-section-heading"><span className="marketing-kicker">{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>
}
