const endpoint = process.env.ARQPLAN_CDP_URL ?? 'http://127.0.0.1:9224/json'
const tabs = await (await fetch(endpoint)).json()
const page = tabs.find(tab => tab.type === 'page' && tab.url.startsWith('http'))
if (!page) throw new Error('Página local do ArqPlan não encontrada no Chrome remoto.')

const socket = new WebSocket(page.webSocketDebuggerUrl)
let sequence = 0
const pending = new Map()
socket.onmessage = event => {
  const message = JSON.parse(event.data)
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message)
    pending.delete(message.id)
  }
}
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
const call = (method, params = {}) => new Promise(resolve => {
  const id = ++sequence
  pending.set(id, resolve)
  socket.send(JSON.stringify({ id, method, params }))
})
const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))
const evaluate = async expression => {
  const response = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (response.result?.exceptionDetails) throw new Error(response.result.exceptionDetails.text)
  return response.result?.result?.value
}

const before = await evaluate(`JSON.parse(localStorage.getItem('arqplan-projects')).state.projects.length`)
const supported = await evaluate(`(() => {
  const gl = document.querySelector('.editor3d canvas')?.getContext('webgl2')
  const extension = gl?.getExtension('WEBGL_lose_context')
  if (!extension) return false
  extension.loseContext()
  return true
})()`)
if (!supported) throw new Error('WEBGL_lose_context não está disponível neste navegador.')

await delay(500)
const recoveryVisible = await evaluate(`document.body.innerText.includes('O ambiente 3D foi interrompido')`)
if (!recoveryVisible) throw new Error('A interface de recuperação não foi exibida.')

await evaluate(`(() => {
  const button = [...document.querySelectorAll('.graphics-recovery button')]
    .find(item => item.textContent.includes('Desempenho'))
  if (!button) throw new Error('Ação de redução de qualidade não encontrada.')
  button.click()
})()`)
await delay(1200)

const result = await evaluate(`(() => ({
  canvasRecovered: Boolean(document.querySelector('.editor3d canvas')),
  quality: document.querySelector('.graphics-quality-container')?.dataset.quality ?? null,
  projectCount: JSON.parse(localStorage.getItem('arqplan-projects')).state.projects.length,
}))()`)
if (!result.canvasRecovered || result.quality !== 'performance' || result.projectCount !== before) {
  throw new Error(`Recuperação inválida: ${JSON.stringify(result)}`)
}

console.log(JSON.stringify({ supported, recoveryVisible, ...result }, null, 2))
socket.close()
