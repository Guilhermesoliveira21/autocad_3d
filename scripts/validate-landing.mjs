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

await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false })
await call('Page.navigate', { url: 'http://127.0.0.1:4175/' })
await new Promise(resolve => setTimeout(resolve, 2000))
const result = await call('Runtime.evaluate', {
  expression: `(async () => {
    const wait = delay => new Promise(resolve => setTimeout(resolve, delay))
    const links = [...document.querySelectorAll('a[href]')].map(link => link.getAttribute('href'))
    const emptyLinks = links.filter(href => !href || href === '#')
    const form = document.querySelector('#interesse form')
    form.requestSubmit()
    await wait(150)
    const emptyFormErrors = form.querySelectorAll('[role="alert"]').length
    const setValue = (selector, value) => {
      const element = form.querySelector(selector)
      const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value').set
      setter.call(element, value)
      element.dispatchEvent(new Event('input', { bubbles: true }))
      element.dispatchEvent(new Event('change', { bubbles: true }))
    }
    setValue('input[name="name"]', 'Pessoa Teste')
    setValue('input[name="email"]', 'teste@example.com')
    setValue('select[name="role"]', 'Arquitetos')
    setValue('input[name="whatsapp"]', '(11) 99999-9999')
    form.requestSubmit()
    await wait(200)
    const validStatus = form.querySelector('[role="status"]')?.textContent ?? null
    document.querySelector('a[href="/#recursos"]').click()
    await wait(700)
    return JSON.stringify({
      linkCount: links.length,
      emptyLinks,
      emptyFormErrors,
      validStatus,
      hash: location.hash,
      scrolledToResources: Math.abs(document.querySelector('#recursos').getBoundingClientRect().top - 76) < 20
    })
  })()`,
  awaitPromise: true,
  returnByValue: true,
})
console.log(result.result.result.value ?? result.result.result.description)
socket.close()
