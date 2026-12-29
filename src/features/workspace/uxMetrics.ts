const tools = ['select','area','wall','room','measure','offset','cad','pan'] as const
type Flow = 'import' | 'export'
type Outcome = 'completed' | 'failed' | 'abandoned'
type Summary = { clicks: number; tools: Record<string, number>; flows: { flow: Flow; outcome: Outcome; seconds: number; clicks: number }[]; errors: number }
let enabled = false
let summary: Summary = { clicks: 0, tools: {}, flows: [], errors: 0 }
const pending = new Map<Flow, { start: number; clicks: number }>()
export function resetUxMetrics() { summary = { clicks: 0, tools: {}, flows: [], errors: 0 }; pending.clear() }
export function enableUxMetrics(value: boolean) { enabled = value; if (!value) resetUxMetrics() }
export function recordUxClick() { if (enabled) summary.clicks++ }
export function recordUxTool(tool: string) { if (enabled && tools.some(value => value === tool)) summary.tools[tool] = (summary.tools[tool] ?? 0) + 1 }
export function startUxFlow(flow: Flow) { if (enabled) pending.set(flow, { start: performance.now(), clicks: summary.clicks }) }
export function finishUxFlow(flow: Flow, outcome: Outcome) {
  const task = pending.get(flow)
  if (!enabled || !task) return
  summary.flows.push({ flow, outcome, seconds: Math.round((performance.now() - task.start) / 1000), clicks: summary.clicks - task.clicks })
  summary.flows = summary.flows.slice(-100)
  if (outcome === 'failed') summary.errors++
  pending.delete(flow)
}
export function abandonUxFlows() { for (const flow of pending.keys()) finishUxFlow(flow, 'abandoned') }
export function getUxMetrics() { return structuredClone(summary) }
export function downloadUxMetrics() {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ scope: 'local-session', trackedTools: [...tools], exportCompletion: 'file-prepared', ...getUxMetrics() }, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a'); a.href = url; a.download = 'arqplan-metricas-locais.json'; a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
