import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Box, Check, ChevronRight, CircuitBoard, Cuboid, Download, Expand, Layers3, Library, Palette, PenTool, Ruler, Sofa, Sparkles, X } from 'lucide-react'
import { useEffect, useId, useState, type CSSProperties } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation } from 'react-router-dom'
import { z } from 'zod'
import { PLANS } from '@/app/config/plans'
import { paths } from '@/app/router/paths'
import { trackMarketingEvent } from '@/features/marketing/analytics'
import './LandingPage.css'

const demoViews = [
  { id: 'technical', label: 'Planta técnica 2D', image: '/marketing/planta-tecnica.webp', alt: 'Planta técnica 2D de apartamento criada no ArqPlan Studio', note: 'Desenho técnico do projeto-piloto de 45 m².' },
  { id: 'humanized', label: 'Planta humanizada', image: '/marketing/planta-humanizada.webp', alt: 'Planta humanizada do mesmo apartamento criada no ArqPlan Studio', note: 'O mesmo projeto com mobiliário e materiais.' },
  { id: 'model', label: 'Modelagem 3D', image: '/marketing/editor-3d.webp', alt: 'Apartamento em modelagem no editor 3D do ArqPlan Studio', note: 'Edição tridimensional do projeto-piloto.' },
  { id: 'model-preview', label: 'Maquete arquitetônica', image: '/marketing/maquete-3d.webp', alt: 'Prévia da maquete arquitetônica do apartamento no ArqPlan Studio', note: 'Prévia arquitetônica gerada pelo editor.' },
  { id: 'interior', label: 'Render de interiores', image: '/marketing/editor-3d-realista.webp', alt: 'Editor 3D do ArqPlan Studio em modo de qualidade equilibrada', note: 'Prévia em tempo real no editor 3D — não é um render final.' },
  { id: 'exterior', label: 'Render externo', image: null, alt: '', note: 'Ainda não há uma captura externa publicada pelo produto.' },
] as const

const galleries = [
  { src: '/marketing/planta-humanizada.webp', title: 'Apartamento de 45 m²', type: 'Planta humanizada' },
  { src: '/marketing/planta-tecnica.webp', title: 'Apartamento de 45 m²', type: 'Planta técnica' },
  { src: '/marketing/editor-2d.webp', title: 'Projeto-piloto', type: 'Editor 2D' },
  { src: '/marketing/editor-3d.webp', title: 'Projeto-piloto', type: 'Editor 3D' },
  { src: '/marketing/maquete-3d.webp', title: 'Apartamento de 45 m²', type: 'Maquete 3D' },
  { src: '/marketing/editor-3d-realista.webp', title: 'Ambiente residencial', type: 'Prévia 3D em tempo real' },
  { src: '/marketing/casa-planta-humanizada.webp', title: 'Casa dos sonhos', type: 'Planta humanizada' },
]

const audiences = [
  ['Arquitetos', 'Apresente alternativas em 2D e 3D no mesmo fluxo.'],
  ['Engenheiros civis', 'Organize o estudo espacial antes do detalhamento executivo.'],
  ['Designers de interiores', 'Teste layout, mobiliário, cores e materiais.'],
  ['Estudantes', 'Pratique do desenho da planta à leitura tridimensional.'],
  ['Marceneiros', 'Posicione e dimensione módulos planejados no ambiente.'],
  ['Profissionais de reformas', 'Comunique intervenções com uma referência visual comum.'],
  ['Quem planeja o próprio imóvel', 'Explore ideias antes de decidir a configuração do espaço.'],
] as const

const landingFaqs = [
  ['Preciso instalar algum programa?', 'Não. A demonstração funciona no navegador. O editor 3D requer um navegador moderno com suporte a WebGL2.'],
  ['Posso utilizar gratuitamente?', 'Sim. O plano Gratuito e a demonstração estão disponíveis sem cobrança ativa nesta versão.'],
  ['Quais computadores são compatíveis?', 'O editor funciona em navegadores modernos. A qualidade do modo 3D depende da GPU e dos recursos disponíveis no computador.'],
  ['Posso exportar minhas plantas?', 'O projeto oferece backup em JSON e ferramentas de exportação. Os formatos disponíveis variam conforme o módulo utilizado.'],
  ['Posso utilizar em projetos profissionais?', 'O ArqPlan auxilia estudos, planejamento e apresentações. Ele não substitui documentação técnica assinada nem a validação de um profissional habilitado.'],
  ['Como funciona a renderização?', 'A visualização atual é gerada em tempo real com WebGL. Perfis de qualidade ajustam iluminação, sombras e efeitos conforme o dispositivo. A renderização avançada ainda consta como planejada.'],
  ['Quando a plataforma estará disponível?', 'A demonstração local já pode ser explorada. Não há uma data pública confirmada para o lançamento comercial.'],
  ['Quais recursos cada plano oferece?', 'A comparação abaixo usa a configuração oficial do projeto e identifica explicitamente os recursos ainda planejados. Os valores também são provisórios.'],
] as const

const waitlistSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.'),
  email: z.email('Informe um e-mail válido.'),
  role: z.string().min(1, 'Selecione sua área de atuação.'),
  whatsapp: z.string().trim().refine(value => !value || value.replace(/\D/g, '').length >= 10, 'Informe um WhatsApp válido ou deixe o campo vazio.'),
})
type WaitlistData = z.infer<typeof waitlistSchema>

function SectionHeading({ eyebrow, title, text, id }: { eyebrow: string; title: string; text?: string; id?: string }) {
  return <div className="lp-heading"><span>{eyebrow}</span><h2 id={id}>{title}</h2>{text && <p>{text}</p>}</div>
}

function BeforeAfter() {
  const [position, setPosition] = useState(50)
  const controlId = useId()
  return <div className="lp-compare-wrap"><div><span className="lp-kicker">Comparação interativa</span><h3>Da planta 2D à leitura 3D</h3><p>Arraste o controle para comparar duas visualizações reais do mesmo apartamento.</p></div><div className="lp-compare" style={{ '--compare': `${position}%` } as CSSProperties}>
    <img src="/marketing/maquete-3d.webp" alt="Visualização 3D do apartamento" width="764" height="485" loading="lazy" />
    <div className="lp-compare-before"><img src="/marketing/planta-tecnica.webp" alt="Planta técnica 2D do mesmo apartamento" width="1920" height="1080" loading="lazy" /></div>
    <span className="lp-compare-label before">Planta 2D</span><span className="lp-compare-label after">Visualização 3D</span><span className="lp-compare-line" aria-hidden="true" />
    <label className="sr-only" htmlFor={controlId}>Porcentagem visível da planta 2D sobre a visualização 3D</label><input id={controlId} type="range" min="0" max="100" value={position} onChange={event => setPosition(Number(event.target.value))} />
  </div></div>
}

function InteractiveDemo() {
  const [active, setActive] = useState<(typeof demoViews)[number]>(demoViews[0])
  return <section className="lp-section lp-demo" id="projetos" aria-labelledby="demo-title"><div className="lp-container">
    <SectionHeading id="demo-title" eyebrow="Um projeto, várias leituras" title="Veja a ideia ganhar espaço." text="Capturas reais do projeto-piloto, sem carregar o motor 3D na página." />
    <div className="lp-tabs" role="tablist" aria-label="Visualizações do projeto">{demoViews.map(view => <button key={view.id} role="tab" type="button" aria-selected={active.id === view.id} aria-controls="demo-panel" onClick={() => { setActive(view); trackMarketingEvent('demo_view_changed', { view: view.id }) }}>{view.label}</button>)}</div>
    <div className="lp-demo-frame" id="demo-panel" role="tabpanel" tabIndex={0}>{active.image ? <img key={active.image} src={active.image} alt={active.alt} width="1920" height="1080" loading="lazy" /> : <div className="lp-unavailable"><Sparkles aria-hidden="true" /><strong>Visual ainda não publicado</strong><p>Não usamos imagens conceituais para representar um resultado que o produto ainda não demonstrou.</p></div>}<p className="lp-caption">{active.note}</p></div>
    <BeforeAfter />
  </div></section>
}

function Features() {
  const groups = [
    { eyebrow: 'Precisão para começar', title: 'Desenhe com contexto, não no escuro.', text: 'Paredes, ambientes, aberturas, medidas, planejamento elétrico e documentação de apoio permanecem conectados ao projeto.', image: '/marketing/editor-2d.webp', alt: 'Editor 2D do ArqPlan Studio', icons: [Ruler, PenTool, CircuitBoard] },
    { eyebrow: 'Decisões visuais', title: 'Transforme linhas em ambientes compreensíveis.', text: 'Modele em 3D, distribua móveis, configure planejados e experimente materiais antes de apresentar a proposta.', image: '/marketing/editor-3d.webp', alt: 'Editor 3D do ArqPlan Studio', icons: [Cuboid, Sofa, Palette] },
    { eyebrow: 'Apresentação e continuidade', title: 'Mostre, revise e preserve o projeto.', text: 'A visualização em tempo real ajuda a comunicar escolhas. Biblioteca de materiais, paisagismo e exportação apoiam a evolução do estudo; quantitativos e renderização avançada seguem planejados.', image: '/marketing/editor-3d-realista.webp', alt: 'Visualização em tempo real no editor 3D', icons: [Library, Layers3, Download] },
  ]
  return <section className="lp-section lp-features" id="recursos" aria-labelledby="features-title"><div className="lp-container"><SectionHeading id="features-title" eyebrow="Recursos conectados" title="Da planta à apresentação, no mesmo projeto." text="Uma visão objetiva do que existe hoje — e do que ainda está no roadmap." />{groups.map(group => <article className="lp-feature" key={group.title}><div className="lp-feature-copy"><span>{group.eyebrow}</span><h3>{group.title}</h3><p>{group.text}</p><div className="lp-icon-row">{group.icons.map((Icon, iconIndex) => <Icon key={iconIndex} aria-hidden="true" />)}</div></div><img src={group.image} alt={group.alt} width="1584" height="849" loading="lazy" /></article>)}</div></section>
}

function ProjectGallery() {
  const [selected, setSelected] = useState<(typeof galleries)[number] | null>(null)
  useEffect(() => {
    if (!selected) return
    const close = (event: KeyboardEvent) => event.key === 'Escape' && setSelected(null)
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [selected])
  return <section className="lp-section lp-gallery" aria-labelledby="gallery-title"><div className="lp-container"><SectionHeading id="gallery-title" eyebrow="Galeria real" title="Projetos vistos por mais de um ângulo." text="A galeria reúne apenas capturas produzidas no ArqPlan. Outras tipologias serão adicionadas quando houver material verificável." /><div className="lp-gallery-grid">{galleries.map((item, index) => <button type="button" key={`${item.src}-${index}`} onClick={() => setSelected(item)} aria-label={`Ampliar ${item.title}, ${item.type}`}><img src={item.src} alt="" width="764" height="485" loading="lazy" /><span><small>{item.type}</small><strong>{item.title}</strong></span><Expand aria-hidden="true" /></button>)}</div></div>{selected && <div className="lp-lightbox" role="dialog" aria-modal="true" aria-label={`${selected.title}, ${selected.type}`} onMouseDown={event => event.target === event.currentTarget && setSelected(null)}><button autoFocus type="button" onClick={() => setSelected(null)} aria-label="Fechar imagem ampliada"><X /></button><figure><img src={selected.src} alt={`${selected.title} — ${selected.type}`} /><figcaption>{selected.title} · {selected.type}</figcaption></figure></div>}</section>
}

function Pricing() {
  return <section className="lp-section lp-pricing" id="planos" aria-labelledby="pricing-title"><div className="lp-container"><SectionHeading id="pricing-title" eyebrow="Planos" title="Comece sem cobrança. Evolua quando fizer sentido." text="Valores provisórios da configuração atual. Assinaturas e pagamentos ainda não estão ativos." /><div className="lp-plan-grid">{PLANS.map(plan => <article key={plan.id} className={plan.featured ? 'featured' : ''}>{plan.featured && <span className="lp-plan-tag">Plano em destaque</span>}<h3>{plan.name}</h3><strong className="lp-price">{plan.price}</strong><p>{plan.description}</p><ul>{plan.features.map(feature => <li key={feature.label} className={feature.availability === 'planned' ? 'planned' : ''}><Check aria-hidden="true" /><span>{feature.label}{feature.availability === 'planned' && <small>Planejado</small>}</span></li>)}</ul><a href="#interesse" onClick={() => trackMarketingEvent('pricing_interest_clicked', { plan: plan.id })}>{plan.id === 'free' ? 'Experimentar gratuitamente' : 'Registrar interesse'}<ArrowRight /></a></article>)}</div><p className="lp-pricing-note">* Os limites e recursos planejados podem mudar antes do lançamento comercial.</p></div></section>
}

function Waitlist() {
  const [validated, setValidated] = useState(false)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<WaitlistData>({ resolver: zodResolver(waitlistSchema), defaultValues: { name: '', email: '', role: '', whatsapp: '' } })
  const submit = async (data: WaitlistData) => { setValidated(true); trackMarketingEvent('interest_form_validated', { role: data.role, persisted: false }) }
  return <section className="lp-section lp-interest" id="interesse" aria-labelledby="interest-title"><div className="lp-container lp-interest-grid"><div><span className="lp-kicker">Pré-lançamento</span><h2 id="interest-title">Ajude a orientar os próximos passos.</h2><p>Valide seus dados e sua área de atuação. A integração com o backend ainda não está disponível, portanto nenhuma informação será enviada ou armazenada.</p></div><form onSubmit={handleSubmit(submit)} noValidate><label>Nome<input {...register('name')} autoComplete="name" aria-invalid={Boolean(errors.name)} />{errors.name && <small role="alert">{errors.name.message}</small>}</label><label>E-mail<input {...register('email')} type="email" autoComplete="email" aria-invalid={Boolean(errors.email)} />{errors.email && <small role="alert">{errors.email.message}</small>}</label><label>Área de atuação<select {...register('role')} aria-invalid={Boolean(errors.role)}><option value="">Selecione</option>{audiences.map(([name]) => <option key={name}>{name}</option>)}</select>{errors.role && <small role="alert">{errors.role.message}</small>}</label><label>WhatsApp <span>(opcional)</span><input {...register('whatsapp')} type="tel" autoComplete="tel" inputMode="tel" placeholder="(00) 00000-0000" aria-invalid={Boolean(errors.whatsapp)} />{errors.whatsapp && <small role="alert">{errors.whatsapp.message}</small>}</label><button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Validando…' : 'Validar interesse'}<ChevronRight /></button>{validated && <p className="lp-form-status" role="status">Dados válidos. Nada foi enviado ou armazenado; a integração ainda será implementada.</p>}</form></div></section>
}

export default function LandingPage() {
  const { hash } = useLocation()
  useEffect(() => {
    if (!hash) return
    const target = document.getElementById(hash.slice(1))
    if (!target) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    requestAnimationFrame(() => target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' }))
  }, [hash])
  return <main className="lp-page">
    <section className="lp-hero"><div className="lp-container lp-hero-grid"><div className="lp-hero-copy"><span className="lp-kicker">Arquitetura, interiores e planejamento</span><h1>Da sua ideia ao ambiente dos sonhos.</h1><p>Crie plantas 2D, modele ambientes em 3D e apresente seus projetos com qualidade profissional. Tudo em uma única plataforma.</p><div className="lp-actions"><Link className="lp-button primary" to={paths.register} onClick={() => trackMarketingEvent('try_free_clicked', { placement: 'hero' })}>Começar a projetar<ArrowRight /></Link><Link className="lp-button secondary" to={paths.demo} onClick={() => trackMarketingEvent('demo_opened', { placement: 'hero' })}>Explorar demonstração</Link></div><small>Demonstração disponível · sem cobrança ativa</small></div><div className="lp-hero-visual"><picture><source srcSet="/marketing/editor-3d-realista.avif" type="image/avif" /><source srcSet="/marketing/editor-3d-realista.webp" type="image/webp" /><img src="/marketing/editor-3d-realista.png" alt="Ambiente residencial aberto no editor 3D do ArqPlan Studio" width="1584" height="849" fetchPriority="high" /></picture><div><Box /><span><strong>2D + 3D</strong>no mesmo projeto</span></div></div></div></section>
    <InteractiveDemo /><Features /><ProjectGallery />
    <section className="lp-section lp-audience" id="publico"><div className="lp-container"><SectionHeading eyebrow="Feito para quem decide espaços" title="Uma linguagem visual comum entre ideia e execução." /><div className="lp-audience-grid">{audiences.map(([title, text], index) => <article key={title}><span>{String(index + 1).padStart(2, '0')}</span><h3>{title}</h3><p>{text}</p></article>)}</div></div></section>
    <section className="lp-section lp-steps" id="como-funciona"><div className="lp-container"><SectionHeading eyebrow="Como funciona" title="Quatro passos. Um projeto contínuo." /><ol>{[['Desenhe sua planta', 'Defina ambientes, paredes e aberturas.'], ['Personalize os ambientes', 'Adicione móveis, materiais e pontos técnicos.'], ['Visualize em 3D', 'Navegue pelo espaço e ajuste as escolhas.'], ['Exporte e apresente', 'Gere os formatos disponíveis ou preserve um backup.']].map(([title, text], index) => <li key={title}><span>0{index + 1}</span><h3>{title}</h3><p>{text}</p></li>)}</ol></div></section>
    <Pricing /><Waitlist />
    <section className="lp-section lp-faq" id="faq"><div className="lp-container lp-faq-grid"><SectionHeading eyebrow="Perguntas frequentes" title="Respostas diretas, sem promessas vagas." /><div>{landingFaqs.map(([question, answer], index) => <details key={question} open={index === 0}><summary>{question}<span>+</span></summary><p>{answer}</p></details>)}</div></div></section>
    <section className="lp-final"><div className="lp-container"><span className="lp-kicker">Seu próximo projeto começa aqui</span><h2>Menos distância entre imaginar e apresentar.</h2><Link className="lp-button light" to={paths.demo} onClick={() => trackMarketingEvent('demo_opened', { placement: 'final_cta' })}>Explorar demonstração<ArrowRight /></Link></div></section>
  </main>
}
