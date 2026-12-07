import { Component, type ErrorInfo, type ReactNode } from 'react'

type State = { failed: boolean }

export class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State { return { failed: true } }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) console.error('Application boundary', error, info)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return <main className="not-found"><span>!</span><h1>Não foi possível exibir esta área</h1><p>Seus projetos continuam salvos no navegador.</p><button className="button primary" onClick={() => window.location.reload()}>Recarregar aplicação</button></main>
  }
}
