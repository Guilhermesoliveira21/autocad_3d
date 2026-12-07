import { ArrowRight, Check, Compass, Eye, Layers3, Palette, Ruler, Sparkles, Target, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PLANS } from '@/app/config/plans'
import { paths } from '@/app/router/paths'
import { brandConfig } from '@/app/config/brand.config'
import { ContactForm } from '@/features/marketing/components/ContactForm'
import { ProductPreview } from '@/features/marketing/components/ProductPreview'

type Kind = 'features' | 'pricing' | 'about' | 'contact' | 'terms' | 'privacy'
const groups = [
  ['Construção', 'Paredes, cômodos, aberturas e medidas para estruturar a planta.', Ruler],
  ['Design de interiores', 'Mobiliário, decoração e organização visual.', Palette],
  ['Móveis planejados', 'Configuração de dimensões, módulos e acabamentos.', Layers3],
  ['Materiais', 'Pisos, revestimentos e materiais personalizados.', Sparkles],
] as const

export default function PublicPage({ kind }: { kind: Kind }) {
  if (kind === 'pricing') return <PricingPage />
  if (kind === 'features') return <FeaturesPage />
  if (kind === 'about') return <AboutPage />
  if (kind === 'contact') return <ContactPage />
  return <LegalPage privacy={kind === 'privacy'} />
}

function FeaturesPage() {
  return <main className="marketing-page"><PageHero eyebrow="Recursos" title="Uma base completa para transformar ideias em espaços." text="Conheça os módulos do ArqPlan Studio e veja o que já está disponível."/><section className="feature-detail-section"><div className="marketing-container feature-detail-list">{groups.map(([title, text, Icon], index) => <article key={title} className={index % 2 ? 'reverse' : ''}><div><span className="detail-icon"><Icon /></span><small>0{index + 1}</small><h2>{title}</h2><p>{text}</p><Link to={paths.demo}>Explorar na demonstração <ArrowRight /></Link></div><div className="detail-preview"><ProductPreview compact /></div></article>)}</div></section></main>
}

function PricingPage() {
  return <main className="marketing-page"><PageHero eyebrow="Planos provisórios" title="Um plano para cada etapa do seu trabalho." text="Nenhuma cobrança está ativa durante a demonstração."/><section className="pricing-page-section"><div className="marketing-container"><div className="marketing-plans pricing-page-grid">{PLANS.map(plan => <article key={plan.id} className={plan.featured ? 'featured' : ''}>{plan.featured && <span className="recommended">Mais completo</span>}<h2>{plan.name}</h2><p>{plan.description}</p><strong>{plan.price}</strong><small>{plan.id === 'free' ? 'sem cobrança' : 'valor mensal provisório'}</small><ul>{plan.features.map(feature => <li key={feature.label}><Check />{feature.label}{feature.availability === 'planned' && <em>Planejado</em>}</li>)}</ul><button className="marketing-button ghost" disabled>Assinaturas ainda indisponíveis</button></article>)}</div></div></section></main>
}

function AboutPage() {
  const items = [{ icon: Compass, title: 'Missão', text: 'Tornar o planejamento de espaços mais claro, visual e acessível.' }, { icon: Eye, title: 'Visão', text: 'Integrar desenho, personalização e visualização em um fluxo confiável.' }, { icon: Target, title: 'Objetivo', text: 'Ajudar pessoas e profissionais a decidir melhor antes da execução.' }]
  return <main className="marketing-page"><PageHero eyebrow={`Sobre o ${brandConfig.name}`} title="Projetar deve ser mais simples, sem perder precisão." text={brandConfig.description}/><section className="about-section"><div className="marketing-container"><div className="about-principles">{items.map(({ icon: Icon, title, text }) => <article key={title}><Icon/><h2>{title}</h2><p>{text}</p></article>)}</div><div className="about-story"><div><span className="marketing-kicker">Evolução do produto</span><h2>Uma base real, construída de forma incremental.</h2></div><div><p>O {brandConfig.name} evolui preservando o editor, os projetos existentes e a geometria criada pelos usuários.</p><p>Recursos comerciais e nuvem serão ativados somente quando possuírem infraestrutura real.</p></div></div><div className="about-audience"><Users/><div><h2>Para quem transforma espaços</h2><p>Arquitetos, engenheiros, designers, estudantes e escritórios.</p></div></div></div></section></main>
}

function ContactPage() {
  return <main className="marketing-page"><section className="contact-section"><div className="marketing-container contact-grid"><div><span className="marketing-kicker">Contato</span><h1>Vamos conversar sobre seu projeto?</h1><p>O envio será ativado quando o atendimento estiver conectado.</p><div className="contact-note"><Sparkles/><span><b>Transparência primeiro</b>Nenhum dado sai do navegador nesta versão.</span></div></div><ContactForm /></div></section></main>
}

function LegalPage({ privacy }: { privacy: boolean }) {
  return <main className="marketing-page legal-page"><div className="marketing-container narrow-container"><span className="marketing-kicker">Legal</span><h1>{privacy ? 'Política de privacidade' : 'Termos de uso'}</h1><p className="page-lead">{privacy ? 'Transparência sobre os dados na demonstração.' : `Condições provisórias para utilizar o ${brandConfig.name}.`}</p><article><h2>{privacy ? 'Dados dos projetos' : 'Versão de demonstração'}</h2><p>{privacy ? 'Os projetos permanecem no armazenamento local do navegador.' : 'A plataforma ainda não oferece contas de servidor, nuvem ou cobrança.'}</p><h2>{privacy ? 'Serviços futuros' : 'Responsabilidade por backups'}</h2><p>{privacy ? 'Uma política completa será publicada antes da ativação de serviços externos.' : 'Exporte backups JSON dos projetos importantes.'}</p></article></div></main>
}

function PageHero({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return <section className="page-hero"><div className="marketing-container"><span className="marketing-kicker">{eyebrow}</span><h1>{title}</h1><p>{text}</p></div></section>
}
