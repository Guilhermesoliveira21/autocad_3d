import { mkdirSync, writeFileSync } from 'node:fs'

const endpoint = process.env.ARQPLAN_CDP_URL ?? 'http://127.0.0.1:9224/json'
const outputPrefix = process.env.ARQPLAN_CAPTURE_PREFIX ?? 'realistic-engine-current'
const tabs = await (await fetch(endpoint)).json()
const page = tabs.find(tab => tab.type === 'page' && tab.url.startsWith('http'))
if (!page) throw new Error('Página local do ArqPlan não encontrada no Chrome remoto.')

const socket = new WebSocket(page.webSocketDebuggerUrl)
let sequence = 0
const pending = new Map()
const consoleErrors = []

socket.onmessage = event => {
  const message = JSON.parse(event.data)
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message)
    pending.delete(message.id)
  }
  if (message.method === 'Runtime.exceptionThrown') {
    consoleErrors.push(message.params.exceptionDetails.text)
  }
  if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
    consoleErrors.push(message.params.entry.text)
  }
}

await new Promise((resolve, reject) => {
  socket.onopen = resolve
  socket.onerror = reject
})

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

mkdirSync('artifacts', { recursive: true })
await call('Runtime.enable')
await call('Log.enable')
await call('Page.enable')
await call('Performance.enable')

await evaluate(`(() => {
  const useButtons = [...document.querySelectorAll('button')].filter(button => button.textContent.trim() === 'Utilizar')
  const target = useButtons.find(button => {
    let node = button.parentElement
    while (node && node !== document.body) {
      if (node.innerText.includes('Apartamento familiar compacto') && node.innerText.length < 1200) return true
      node = node.parentElement
    }
    return false
  })
  if (!target) throw new Error('Template familiar não encontrado.')
  target.click()
})()`)
await delay(500)
await evaluate(`(() => {
  const button = [...document.querySelectorAll('button')].find(item => item.textContent.trim() === 'Criar projeto')
  if (!button) throw new Error('Confirmação de criação não encontrada.')
  button.click()
})()`)
await delay(3500)
await evaluate(`(() => {
  const button = [...document.querySelectorAll('button,a')].find(item => item.textContent.trim() === '3D')
  if (!button) throw new Error('Alternância 3D não encontrada.')
  button.click()
})()`)
await delay(8000)

const screenshot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
writeFileSync(`artifacts/${outputPrefix}.png`, Buffer.from(screenshot.result.data, 'base64'))

const scene = await evaluate(`(() => {
  const canvas = document.querySelector('.editor3d canvas')
  const gl = canvas?.getContext('webgl2')
  const debug = gl?.getExtension('WEBGL_debug_renderer_info')
  return {
    url: location.href,
    title: document.title,
    viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
    canvas: canvas ? { width: canvas.width, height: canvas.height, clientWidth: canvas.clientWidth, clientHeight: canvas.clientHeight } : null,
    webgl2: Boolean(gl),
    renderer: gl && debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
    vendor: gl && debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : null,
    maxTextureSize: gl ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : null,
    metrics: document.querySelector('.scene-performance')?.innerText ?? null,
    quality: document.querySelector('.graphics-quality-container')?.dataset.quality ?? null,
    project: document.querySelector('.project-name, .project-title')?.textContent?.trim() ?? null,
  }
})()`)
const browserMetrics = await call('Performance.getMetrics')
const selectedMetrics = Object.fromEntries((browserMetrics.result.metrics ?? [])
  .filter(metric => ['Timestamp', 'Documents', 'Frames', 'Nodes', 'LayoutCount', 'RecalcStyleCount', 'JSHeapUsedSize', 'JSHeapTotalSize'].includes(metric.name))
  .map(metric => [metric.name, metric.value]))

writeFileSync(`artifacts/${outputPrefix}.json`, JSON.stringify({
  capturedAt: new Date().toISOString(),
  scene,
  browserMetrics: selectedMetrics,
  consoleErrors,
}, null, 2))

console.log(JSON.stringify({ image: `artifacts/${outputPrefix}.png`, report: `artifacts/${outputPrefix}.json`, scene, consoleErrors }, null, 2))
socket.close()
