import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Check, Eye, EyeOff, Moon, Sun } from 'lucide-react'
import { z } from 'zod'
import { paths } from '@/app/router/paths'
import { brandConfig } from '@/app/config/brand.config'
import { ProductPreview } from '@/features/marketing/components/ProductPreview'
import { useMarketingTheme } from '@/features/marketing/hooks/useMarketingTheme'
import { Logo } from '@/shared/components/brand/Logo'

const schema = z.object({ name: z.string().optional(), email: z.email('Informe um e-mail válido'), password: z.string().min(8, 'Use pelo menos 8 caracteres').optional() })
type Values = z.infer<typeof schema>
type Mode = 'login' | 'register' | 'forgot' | 'reset'
const copy = { login: ['Bem-vindo de volta', 'Acesse sua área de projetos no modo demonstração.'], register: ['Comece a criar', 'Prepare seu acesso e explore todos os recursos disponíveis.'], forgot: ['Recupere seu acesso', 'Informe seu e-mail. O envio será habilitado com o back-end.'], reset: ['Defina uma nova senha', 'Escolha uma senha segura para sua futura conta.'] } as const

export default function AuthPage({ mode }: { mode: Mode }) {
  const navigate = useNavigate(), location = useLocation(), [showPassword, setShowPassword] = useState(false)
  const { theme, toggleTheme } = useMarketingTheme()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema) })
  const needsPassword = mode !== 'forgot', [title, description] = copy[mode]
  const submit = async () => { if (mode === 'login' || mode === 'register') { const from = (location.state as { from?: string } | null)?.from; navigate(from || paths.dashboard) } }
  return <main className="auth-shell" data-theme={theme}>
    <section className="auth-form-side">
      <div className="auth-topbar"><Link className="marketing-logo" to={paths.home}><Logo tone={theme} /></Link><button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}>{theme === 'dark' ? <Sun/> : <Moon/>}</button></div>
      <div className="auth-form-wrap"><div className="auth-demo-badge">Modo demonstração · credenciais não armazenadas</div><h1>{title}</h1><p>{description}</p><form onSubmit={handleSubmit(submit)}>{mode === 'register' && <label>Nome<input autoComplete="name" placeholder="Seu nome" {...register('name')} /></label>}<label>E-mail<input type="email" autoComplete="email" placeholder="voce@exemplo.com" {...register('email')} />{errors.email && <small>{errors.email.message}</small>}</label>{needsPassword && <label>Senha<div className="password-field"><input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Mínimo de 8 caracteres" {...register('password')} /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}>{showPassword ? <EyeOff /> : <Eye />}</button></div>{errors.password && <small>{errors.password.message}</small>}</label>}<button className="marketing-button primary auth-submit" disabled={isSubmitting || mode === 'forgot' || mode === 'reset'}>{mode === 'login' ? 'Entrar na demonstração' : mode === 'register' ? 'Criar acesso demonstrativo' : 'Recuperação indisponível'}</button>{mode === 'login' && <Link className="auth-text-link" to={paths.forgotPassword}>Esqueci minha senha</Link>}</form><div className="auth-switch">{mode === 'login' ? <>Ainda não tem acesso? <Link to={paths.register}>Começar gratuitamente</Link></> : <>Já possui acesso? <Link to={paths.login}>Voltar para o login</Link></>}</div>{mode !== 'login' && mode !== 'register' && <p className="auth-backend-note">A recuperação por e-mail ainda não está conectada. Nenhuma mensagem será enviada.</p>}</div>
    </section>
    <section className="auth-visual-side"><div className="auth-visual-copy"><span className="marketing-kicker">{brandConfig.slogan}</span><h2>Projete ambientes com liberdade e precisão.</h2><ul><li><Check/>Plantas 2D com medidas</li><li><Check/>Visualização integrada em 3D</li><li><Check/>Móveis, pisos e materiais</li></ul></div><ProductPreview compact /></section>
  </main>
}
