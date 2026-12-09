import { mkdirSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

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
await new Promise((resolveSocket, reject) => { socket.onopen = resolveSocket; socket.onerror = reject })
const call = (method, params = {}) => new Promise(resolveCall => {
  const id = ++sequence
  pending.set(id, resolveCall)
  socket.send(JSON.stringify({ id, method, params }))
})
const delay = milliseconds => new Promise(resolveDelay => setTimeout(resolveDelay, milliseconds))
const evaluate = expression => call('Runtime.evaluate', { expression, returnByValue: true })
const downloadPath = resolve('artifacts')
const technical = process.argv.includes('--technical')
mkdirSync(downloadPath, { recursive: true })

await call('Runtime.enable')
await call('Log.enable')
await call('Page.enable')
await call('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath, eventsEnabled: true })
const current = await evaluate('location.href')
const editor2d = current.result.result.value.replace(/\/3d$/, '/2d')
await call('Page.navigate', { url: editor2d })
await delay(2500)
await evaluate(`[...document.querySelectorAll('button')].find(button => button.textContent.trim() === 'Salvar')?.click()`)
await delay(250)
await evaluate(`[...document.querySelectorAll('button')].find(button => button.textContent.includes('Planta humanizada'))?.click()`)
await delay(2500)
if (technical) {
  await evaluate(`(() => { const select = [...document.querySelectorAll('.humanized-modal select')].find(element => [...element.options].some(option => option.value === 'technical')); if (!select) return false; select.value = 'technical'; select.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
  await delay(1500)
}
const modal = await evaluate(`({ open: Boolean(document.querySelector('.humanized-modal')), canvas: document.querySelector('.humanized-preview canvas')?.toDataURL('image/png').length ?? 0 })`)
await evaluate(`[...document.querySelectorAll('.humanized-modal button')].find(button => button.textContent.trim() === 'Exportar')?.click()`)
await delay(8000)
const result = await evaluate(`({ status: document.querySelector('.humanized-status')?.textContent, modalOpen: Boolean(document.querySelector('.humanized-modal')) })`)
console.log(JSON.stringify({ editor2d, modal: modal.result.result.value, result: result.result.result.value, files: readdirSync(downloadPath).filter(name => name.includes('apartamento-brasileiro')), errors }, null, 2))
socket.close()
