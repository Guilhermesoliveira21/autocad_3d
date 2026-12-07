import { Link } from 'react-router-dom'
import { paths } from '@/app/router/paths'
export default function NotFoundPage() { return <main className="not-found"><span>404</span><h1>Página não encontrada</h1><p>O endereço pode ter mudado ou não existe.</p><Link className="button primary" to={paths.home}>Voltar ao início</Link></main> }
