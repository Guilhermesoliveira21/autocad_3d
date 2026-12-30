import AxeBuilder from '@axe-core/playwright'
import { test, expect, type Page } from '@playwright/test'
import type { Project } from '../src/types'
import { readFile } from 'node:fs/promises'

async function createProject(page: Page) {
  await page.goto('/app/projetos/novo')
  await page.getByLabel('Nome do projeto').fill('Teste UX')
  await page.getByRole('button', { name: 'Criar e abrir editor' }).click()
  await expect(page.locator('.canvas-wrap canvas').first()).toBeVisible()
  await page.getByLabel('Perfil de trabalho').selectOption('architect')
}
async function active(page: Page): Promise<Project> {
  return page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('arqplan-projects')!).state as {projects: Project[]; activeProjectId: string}
    return data.projects.find(p => p.id === data.activeProjectId)!
  })
}
async function menu(page: Page, name: string) {
  await page.getByRole('button', {name, exact:true}).click()
  return page.getByRole('menu', {name, exact:true})
}
async function checkDialogFocus(page: Page, label: string) {
  const dialog = page.getByRole('dialog', {name:label, exact:true})
  await expect(dialog).toBeVisible()
  const items = dialog.locator('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]').filter({visible:true})
  await items.last().focus()
  await page.keyboard.press('Tab')
  await expect.poll(() => dialog.evaluate(el => el.contains(document.activeElement))).toBe(true)
  await items.first().focus()
  await page.keyboard.press('Shift+Tab')
  await expect.poll(() => dialog.evaluate(el => el.contains(document.activeElement))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
}
test('menus, layout, teclado e regressão visual do editor', async ({page}) => {
  await createProject(page)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const area = await page.locator('.editor').boundingBox()
  expect(area!.width).toBeGreaterThan(650)
  expect(area!.height).toBeGreaterThan(450)
  await expect(page).toHaveScreenshot('workspace.png', {mask:[page.locator('.canvas-wrap canvas')]})
  for (const label of ['Projeto','Exportar','Desenhar','Modificar','Transformar','Construção','Instalações','Vista','Favoritos','Interface']) {
    const trigger = page.getByRole('button',{name:label,exact:true})
    await trigger.focus(); await page.keyboard.press('ArrowDown')
    const popup = page.getByRole('menu',{name:label,exact:true})
    await expect(popup).toBeVisible()
    const box=await popup.boundingBox(), viewport=page.viewportSize()!
    expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(viewport.width+1)
    expect(box!.y+box!.height).toBeLessThanOrEqual(viewport.height+1)
    await expect.poll(()=>popup.evaluate(el=>el.contains(document.activeElement))).toBe(true)
    await page.keyboard.press('End');await page.keyboard.press('Home');await page.keyboard.press('Escape')
    await expect(trigger).toBeFocused()
  }
  const project = page.getByRole('button',{name:'Projeto',exact:true})
  await project.focus();await page.keyboard.press('Enter');await page.keyboard.press('Tab')
  await expect(page.getByRole('button',{name:'Exportar',exact:true})).toBeFocused()
  await project.focus();await page.keyboard.press('ArrowDown');await page.keyboard.press('Shift+Tab')
  await expect(project).toBeFocused()
})
test('cinco perfis, favoritos e painéis persistem sem bloquear ferramentas', async ({page}) => {
  await createProject(page)
  for(const [profile,library] of [['architect','Construção'],['engineer','Elétrica'],['joiner','Planejados'],['interior','Móveis'],['beginner','Construção']]) {
    await page.getByLabel('Perfil de trabalho').selectOption(profile)
    await expect(page.locator('.library-nav button.active')).toContainText(library)
    if (profile === 'beginner') {
      await expect(page.getByRole('region',{name:'Passos do projeto'})).toBeVisible()
      await page.getByLabel('Perfil de trabalho').selectOption('architect')
    }
    await expect(page.getByRole('button',{name:'Modificar',exact:true})).toBeVisible()
  }
  await page.getByLabel('Perfil de trabalho').selectOption('architect')
  await (await menu(page,'Favoritos')).getByRole('menuitem',{name:'Fixar: CAD'}).click()
  await page.getByLabel('Perfil de trabalho').selectOption('joiner')
  await page.getByLabel('Perfil de trabalho').selectOption('architect')
  await expect(page.getByRole('region',{name:'Ferramentas prioritárias'}).getByRole('button',{name:'CAD',exact:true})).toBeVisible()
  const separator=page.getByRole('separator',{name:'Largura da biblioteca'})
  await separator.focus();await page.keyboard.press('ArrowRight')
  await expect(separator).toHaveAttribute('aria-valuenow','258')
  await page.getByRole('button',{name:'Alternar biblioteca'}).click()
  await page.getByRole('button',{name:'Alternar propriedades'}).click()
  await page.reload()
  await expect(page.getByLabel('Perfil de trabalho')).toHaveValue('architect')
  await expect(page.locator('.workspace')).toHaveClass(/left-closed.*right-closed/)
  await page.getByRole('button',{name:'Alternar biblioteca'}).click()
  await expect(page.getByRole('separator',{name:'Largura da biblioteca'})).toHaveAttribute('aria-valuenow','258')
})
test('modais contêm foco, fecham com Escape e exclusão pode ser cancelada', async ({page}) => {
  await createProject(page)
  await page.getByRole('button',{name:'Lista de projetos'}).click()
  await checkDialogFocus(page,'Projetos recentes')
  await expect(page.getByRole('button',{name:'Lista de projetos'})).toBeFocused()
  await page.getByRole('button',{name:'Lista de projetos'}).click()
  const original = await active(page)
  page.once('dialog',dialog=>dialog.dismiss())
  await page.getByRole('dialog').locator('.project-list > div.current').getByRole('button',{name:'Excluir',exact:true}).click()
  expect((await active(page)).id).toBe(original.id)
  await page.keyboard.press('Escape')
  await (await menu(page,'Projeto')).getByRole('menuitem',{name:'Salvar como template',exact:true}).click()
  await checkDialogFocus(page,'Salvar como template')
  await page.getByRole('button',{name:'Documentação',exact:true}).click()
  await checkDialogFocus(page,'Documentação técnica')
  await page.getByRole('button',{name:'Gerenciar pavimentos'}).click()
  await checkDialogFocus(page,'Pavimentos e escadas')
  await (await menu(page,'Exportar')).getByRole('menuitem',{name:'Planta humanizada',exact:true}).click()
  await checkDialogFocus(page,'Planta Humanizada')
  await page.getByRole('button',{name:'Lista de projetos'}).click()
  page.once('dialog',dialog=>dialog.accept())
  await page.getByRole('dialog').locator('.project-list > div.current').getByRole('button',{name:'Excluir',exact:true}).click()
  await page.keyboard.press('Escape')
  expect((await active(page)).id).not.toBe(original.id)
  const remaining = await active(page)
  await expect(page).toHaveURL(new RegExp(remaining.id))
  await page.reload()
  await expect(page.locator('.canvas-wrap canvas').first()).toBeVisible()
  await expect(page).toHaveURL(new RegExp(remaining.id))
})
test('criar, desenhar, desfazer/refazer, salvar, reabrir e exportar/importar JSON', async ({page}) => {
  await createProject(page)
  await (await menu(page,'Desenhar')).getByRole('menuitemcheckbox',{name:/Cômodo/}).click()
  const rect=await page.locator('.canvas-wrap canvas').first().boundingBox()
  await page.mouse.move(rect!.x+100,rect!.y+100);await page.mouse.down()
  await page.mouse.move(rect!.x+340,rect!.y+300,{steps:12});await page.mouse.up()
  await expect.poll(async()=>(await active(page)).rooms.length).toBe(1)
  await page.keyboard.press('Escape');await page.keyboard.press('Control+z')
  await expect.poll(async()=>(await active(page)).rooms.length).toBe(0)
  await page.keyboard.press('Control+Shift+z')
  await expect.poll(async()=>(await active(page)).rooms.length).toBe(1)
  await page.getByRole('button',{name:'Salvar',exact:true}).click()
  await expect(page.locator('.toast')).toContainText('conferido')
  const original=await active(page)
  await page.reload()
  expect((await active(page)).rooms).toEqual(original.rooms)
  const downloadPromise=page.waitForEvent('download')
  await (await menu(page,'Exportar')).getByRole('menuitem',{name:'Backup JSON',exact:true}).click()
  const download=await downloadPromise
  const json=await readFile((await download.path())!,'utf8')
  expect(JSON.parse(json).rooms).toEqual(original.rooms)
  await page.locator('input[type=file][accept="application/json"]').setInputFiles({name:'teste.json',mimeType:'application/json',buffer:Buffer.from(json)})
  await expect(page.locator('.toast')).toContainText('importado com sucesso')
  expect((await active(page)).id).not.toBe(original.id)
  expect((await active(page)).rooms).toEqual(original.rooms)
})
test('salvamento não anuncia sucesso quando armazenamento falha', async ({page}) => {
  await createProject(page)
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('Quota','QuotaExceededError')}})
  await page.getByRole('button',{name:'Salvar',exact:true}).click()
  await expect(page.locator('.toast')).toContainText('Falha no armazenamento')
  await expect(page.locator('.toast')).not.toContainText('conferido')
})
test('métricas locais opcionais excluem conteúdo do projeto', async ({page}) => {
  await createProject(page)
  await page.getByLabel('Nome do projeto').fill('SEGREDO-CLIENTE-123')
  let popup=await menu(page,'Interface')
  await expect(popup.getByRole('menuitem',{name:'Exportar métricas desta sessão'})).toBeDisabled()
  await popup.getByRole('menuitemcheckbox',{name:'Ativar métricas locais (sem envio)'}).click()
  await page.getByRole('region',{name:'Ferramentas prioritárias'}).getByRole('button',{name:'Parede',exact:true}).click()
  await page.locator('input[type=file][accept="application/json"]').setInputFiles({name:'SEGREDO.json',mimeType:'application/json',buffer:Buffer.from('{}')})
  await expect(page.locator('.toast')).toContainText('inválido')
  const promise=page.waitForEvent('download')
  popup=await menu(page,'Interface');await popup.getByRole('menuitem',{name:'Exportar métricas desta sessão'}).click()
  const content=await readFile((await (await promise).path())!,'utf8')
  expect(content).not.toContain('SEGREDO');expect(JSON.parse(content).tools.wall).toBe(1);expect(JSON.parse(content).errors).toBe(1)
  await (await menu(page,'Interface')).getByRole('menuitemcheckbox',{name:'Desativar métricas locais'}).click()
  await (await menu(page,'Interface')).getByRole('menuitemcheckbox',{name:'Ativar métricas locais (sem envio)'}).click()
  const second=page.waitForEvent('download');await (await menu(page,'Interface')).getByRole('menuitem',{name:'Exportar métricas desta sessão'}).click()
  expect(JSON.parse(await readFile((await (await second).path())!,'utf8')).tools).toEqual({})
})

test('rotas públicas e dashboard sem overflow ou erros de execução', async ({page}, testInfo) => {
  const routes=['/','/recursos','/planos','/sobre','/contato','/termos','/privacidade','/login','/cadastro','/esqueci-minha-senha','/redefinir-senha','/app','/app/projetos','/app/projetos/novo','/app/templates','/app/materiais','/app/favoritos','/app/galeria','/app/assinatura','/app/configuracoes','/app/ajuda','/nao-existe']
  const errors:string[]=[], inventory:unknown[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  for(const route of routes) {
    await page.goto(route)
    await expect(page.locator('h1,h2').first()).toBeVisible()
    const controls=await page.evaluate(()=>Array.from(document.querySelectorAll('button,a,input,select,textarea,summary')).map(node=>{
      const input=node as HTMLInputElement
      return {tag:node.tagName,label:node.getAttribute('aria-label')||node.getAttribute('title')||input.labels?.[0]?.textContent?.trim()||node.textContent?.trim().slice(0,100)||node.getAttribute('placeholder')||'',disabled:node.hasAttribute('disabled')}
    }))
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),route).toBe(true)
    inventory.push({route,controls})
    if(route==='/esqueci-minha-senha'||route==='/redefinir-senha') await expect(page.getByRole('button',{name:'Recuperação indisponível'})).toBeDisabled()
    if(route==='/app/projetos/novo') { await expect(page.getByLabel('Unidade de medida')).toHaveCount(0); await expect(page.getByRole('link',{name:/Usar um template/})).toHaveAttribute('href','/app/templates') }
  }
  expect(errors).toEqual([])
  await testInfo.attach('inventory',{body:JSON.stringify({viewport:page.viewportSize(),inventory,errors},null,2),contentType:'application/json'})
})
test('catálogos, menu contextual e modais especializados por teclado', async ({page}) => {
  await createProject(page)
  await page.locator('#editor-work-area').focus();await page.keyboard.press('Shift+F10')
  await expect(page.getByRole('menu',{name:'Ações do editor'})).toBeVisible()
  await page.keyboard.press('ArrowDown');await page.keyboard.press('Escape')
  await expect(page.locator('#editor-work-area')).toBeFocused()
  for(const label of ['Camadas','Construção','Portas','Janelas','Móveis','Planejados','Cenários','Decoração','Pisos e pintura','Elétrica','Materiais','Iluminação']) {
    await page.locator('.library-nav').getByRole('button',{name:new RegExp('^'+label)}).click()
    await expect(page.locator('.library-nav button.active')).toContainText(label==='Decoração'?'Móveis':label)
  }
  await page.locator('.library-nav').getByRole('button',{name:/^Materiais/}).click()
  await page.getByRole('button',{name:'Criar material',exact:true}).click()
  await checkDialogFocus(page,'Editor de material')
  await page.getByLabel('Perfil de trabalho').selectOption('joiner')
  await page.locator('.planned-list button').first().click()
  await checkDialogFocus(page,'Configurador de móveis')
  await expect(page.locator('#root')).not.toHaveAttribute('inert','')
  await page.goto('/app/templates')
  await page.locator('a[href^="/app/templates/"]').first().click()
  await expect(page.locator('h1')).toBeVisible()
  await page.getByRole('button',{name:'Utilizar template',exact:true}).click()
  const dialog=page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button',{name:'Criar projeto',exact:true}).focus()
  await page.keyboard.press('Tab')
  await expect.poll(()=>dialog.evaluate(el=>el.contains(document.activeElement))).toBe(true)
  await page.keyboard.press('Escape');await expect(dialog).toBeHidden()
})
test('tema, apresentação e retorno entre vistas', async ({page}) => {
  await createProject(page)
  await page.getByRole('button',{name:'Tema escuro',exact:true}).click()
  await expect(page.locator('.workspace-pro')).toHaveClass(/workspace-dark/)
  await page.reload();await expect(page.locator('.workspace-pro')).toHaveClass(/workspace-dark/)
  await (await menu(page,'Interface')).getByRole('menuitem',{name:'Modo apresentação',exact:true}).click()
  await expect(page.locator('.topbar')).toBeHidden()
  await page.keyboard.press('Escape');await expect(page.locator('.topbar')).toBeVisible()
  await page.locator('.view-switch').getByRole('button',{name:'3D',exact:true}).click()
  await expect(page.locator('.editor canvas').first()).toBeVisible({timeout:30_000})
  await page.locator('.view-switch').getByRole('button',{name:'2D',exact:true}).click()
  await expect(page.locator('.canvas-wrap canvas').first()).toBeVisible()
})


test('inspeção automática de acessibilidade: contraste, nomes e semântica', async ({page},testInfo) => {
  const scans=[]
  for(const route of ['/login','/app/projetos/novo','/app/templates']) {
    await page.goto(route);await expect(page.locator('h1,h2').first()).toBeVisible()
    const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
    scans.push({screen:route,violations:result.violations})
  }
  await createProject(page)
  for(const theme of ['light','dark']) {
    if(theme==='dark')await page.getByRole('button',{name:'Tema escuro',exact:true}).click()
    const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
    scans.push({screen:'editor-'+theme,violations:result.violations})
  }
  await testInfo.attach('accessibility',{body:JSON.stringify(scans,null,2),contentType:'application/json'})
  expect(scans.flatMap(scan=>scan.violations.filter(v=>v.impact==='critical'||v.impact==='serious')).map(v=>v.id)).toEqual([])
})


test('menu móvel do dashboard abre, navega e restaura o foco', async ({page}) => {
  await page.setViewportSize({width:390,height:844})
  await page.goto('/app')
  const trigger=page.getByRole('button',{name:'Abrir menu',exact:true})
  await trigger.click()
  const dialog=page.getByRole('dialog',{name:'Menu principal'})
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape');await expect(trigger).toBeFocused()
  await trigger.click();await dialog.getByRole('link',{name:'Meus projetos',exact:true}).click()
  await expect(page).toHaveURL(/app\/projetos$/)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
