import { writeFile } from 'node:fs/promises'

const targets = await (await fetch('http://127.0.0.1:9225/json')).json()
const page = targets.find(target => target.type === 'page')
if (!page) throw new Error('Nenhuma página encontrada no Chrome')

const socket = new WebSocket(page.webSocketDebuggerUrl)
const pending = new Map()
let id = 0
socket.onmessage = event => {
  const message = JSON.parse(event.data)
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message)
    pending.delete(message.id)
  }
}
await new Promise((resolve, reject) => {
  socket.onopen = resolve
  socket.onerror = reject
})
const call = (method, params = {}) => new Promise(resolve => {
  const callId = ++id
  pending.set(callId, resolve)
  socket.send(JSON.stringify({ id: callId, method, params }))
})

await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
await call('Page.navigate', { url: 'http://127.0.0.1:4175/' })
await new Promise(resolve => setTimeout(resolve, 2500))
const result = await call('Runtime.evaluate', {
  expression: `JSON.stringify({
    innerWidth: window.innerWidth,
    bodyScrollWidth: document.body.scrollWidth,
    documentScrollWidth: document.documentElement.scrollWidth,
    title: document.title,
    canonical: document.querySelector('link[rel="canonical"]')?.href,
    h1: document.querySelector('h1')?.textContent,
    imagesMissingAlt: [...document.images].filter(image => !image.hasAttribute('alt')).length,
    headings: [...document.querySelectorAll('h1')].length
  })`,
  returnByValue: true,
})
console.log(result.result.result.value ?? result.result.result.description)
const screenshot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
await writeFile(new URL('../artifacts/landing-after-mobile.png', import.meta.url), Buffer.from(screenshot.result.data, 'base64'))
socket.close()
