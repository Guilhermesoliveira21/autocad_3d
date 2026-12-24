import { Component, useEffect, type ErrorInfo, type ReactNode } from 'react'
import { useThree } from '@react-three/fiber'

type RecoveryActions = {
  onRetry: () => void
  onReduceQuality: () => void
  onReturn2D?: () => void
}

export function GraphicsRecoveryPanel({ reason, onRetry, onReduceQuality, onReturn2D }: RecoveryActions & { reason: string }) {
  return <div className="graphics-recovery" role="alert">
    <strong>O ambiente 3D foi interrompido</strong>
    <p>{reason} O projeto permanece salvo e pode continuar sendo editado em 2D.</p>
    <div>
      <button type="button" onClick={onRetry}>Tentar novamente</button>
      <button type="button" onClick={onReduceQuality}>Usar modo Desempenho</button>
      {onReturn2D && <button type="button" onClick={onReturn2D}>Voltar ao 2D</button>}
    </div>
  </div>
}

type BoundaryProps = RecoveryActions & { children: ReactNode }
type BoundaryState = { error: Error | null }

export class GraphicsErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): BoundaryState { return { error } }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) console.error('ArqPlan 3D boundary', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children
    return <GraphicsRecoveryPanel reason={this.state.error.message || 'Não foi possível inicializar o renderer.'}
      onRetry={this.props.onRetry} onReduceQuality={this.props.onReduceQuality} onReturn2D={this.props.onReturn2D} />
  }
}

export function WebGLContextGuard({ onLost, onRestored }: { onLost: (reason: string) => void; onRestored: () => void }) {
  const canvas = useThree((state) => state.gl.domElement)

  useEffect(() => {
    const lost = (event: Event) => {
      event.preventDefault()
      onLost('O navegador perdeu o contexto gráfico.')
    }
    canvas.addEventListener('webglcontextlost', lost, false)
    canvas.addEventListener('webglcontextrestored', onRestored, false)
    return () => {
      canvas.removeEventListener('webglcontextlost', lost, false)
      canvas.removeEventListener('webglcontextrestored', onRestored, false)
    }
  }, [canvas, onLost, onRestored])

  return null
}
