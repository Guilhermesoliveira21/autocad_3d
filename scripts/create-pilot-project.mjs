import { mkdirSync, writeFileSync } from 'node:fs'

const tabs = await (await fetch('http://127.0.0.1:9224/json')).json()
const page = tabs.find(tab => tab.type === 'page')
if (!page) throw new Error('Chrome não encontrado na porta 9224.')
const socket = new WebSocket(page.webSocketDebuggerUrl)
let sequence = 0
const pending = new Map()
const errors = []
socket.onmessage = event => {
  const message = JSON.parse(event.data)
  if (message.id && pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id) }
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text)
  if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') errors.push(message.params.entry.text)
}
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
const call = (method, params = {}) => new Promise(resolve => {
  const id = ++sequence
  pending.set(id, resolve)
  socket.send(JSON.stringify({ id, method, params }))
})
const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))
const evaluate = expression => call('Runtime.evaluate', { expression, returnByValue: true })
const screenshot = async name => {
  const result = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
  writeFileSync(`artifacts/${name}`, Buffer.from(result.result.data, 'base64'))
}

mkdirSync('artifacts', { recursive: true })
await call('Runtime.enable')
await call('Log.enable')
await call('Page.enable')
await evaluate(`[...document.querySelectorAll('button')].find(button => button.textContent.trim() === 'Criar projeto')?.click()`)
await delay(3500)
await screenshot('piloto-apartamento-45-editor-2d.png')
const twoD = await evaluate(`({ href: location.href, text: document.body.innerText.slice(0, 1800) })`)
await evaluate(`[...document.querySelectorAll('a,button')].find(element => element.textContent.trim() === '3D')?.click()`)
await delay(6000)
await screenshot('piloto-apartamento-45-editor-3d.png')
const threeD = await evaluate(`({ href: location.href, canvas: document.querySelectorAll('canvas').length, models: new Set(performance.getEntriesByType('resource').map(item => item.name).filter(name => name.includes('/assets/models/polyhaven/') && name.endsWith('.gltf'))).size })`)
console.log(JSON.stringify({ twoD: twoD.result.result.value, threeD: threeD.result.result.value, errors }, null, 2))
socket.close()
