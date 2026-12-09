import { mkdirSync, writeFileSync } from 'node:fs'

const tabs = await (await fetch('http://127.0.0.1:9224/json')).json()
const page = tabs.find(tab => tab.type === 'page')
if (!page) throw new Error('Nenhuma página do Chrome encontrada na porta 9224.')
const socket = new WebSocket(page.webSocketDebuggerUrl)
let sequence = 0
const pending = new Map()
const browserErrors = []
socket.onmessage = event => {
  const message = JSON.parse(event.data)
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message)
    pending.delete(message.id)
  }
  if (message.method === 'Runtime.exceptionThrown') browserErrors.push(message.params.exceptionDetails.text)
  if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') browserErrors.push(message.params.entry.text)
}
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
const call = (method, params = {}) => new Promise(resolve => {
  const id = ++sequence
  pending.set(id, resolve)
  socket.send(JSON.stringify({ id, method, params }))
})
const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))

await call('Runtime.enable')
await call('Log.enable')
await call('Page.enable')
await call('Page.navigate', { url: 'http://localhost:5173/app/templates/apartment-45' })
await delay(2500)
await call('Runtime.evaluate', {
  expression: `[...document.querySelectorAll('button')].find(button => button.textContent.includes('Visualização 3D'))?.click()`,
})
await delay(6000)
await call('Runtime.evaluate', { expression: `document.querySelector('.template-preview-3d')?.scrollIntoView({ block: 'center' })` })
await delay(500)
const state = await call('Runtime.evaluate', {
  expression: `({
    title: document.querySelector('h1')?.textContent,
    canvas: document.querySelectorAll('canvas').length,
    models: [...new Set(performance.getEntriesByType('resource').map(resource => resource.name).filter(name => name.includes('/assets/models/polyhaven/')))],
    visibleText: document.body.innerText.slice(0, 1200)
  })`,
  returnByValue: true,
})
const screenshot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
mkdirSync('artifacts', { recursive: true })
writeFileSync('artifacts/piloto-apartamento-45-preview-3d.png', Buffer.from(screenshot.result.data, 'base64'))
await call('Runtime.evaluate', { expression: `[...document.querySelectorAll('button')].find(button => button.textContent.includes('Utilizar template'))?.click()` })
await delay(500)
const dialog = await call('Runtime.evaluate', { expression: `document.body.innerText.slice(-1400)`, returnByValue: true })
console.log(JSON.stringify({ ...state.result.result.value, browserErrors, dialog: dialog.result.result.value }, null, 2))
socket.close()
