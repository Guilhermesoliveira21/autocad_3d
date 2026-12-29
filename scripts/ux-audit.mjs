import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
const phase=process.argv[2]??'before', dir=`artifacts/ux/${phase}`;
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1366,height:768},locale:'pt-BR'});
const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
const base=process.env.UX_BASE_URL??'http://localhost:5173';
const paths=['/','/recursos','/planos','/sobre','/contato','/termos','/privacidade','/login','/cadastro','/esqueci-minha-senha','/redefinir-senha','/app','/app/projetos','/app/projetos/novo','/app/templates','/app/materiais','/app/favoritos','/app/galeria','/app/assinatura','/app/configuracoes','/app/ajuda','/nao-existe'];
const report=[];
for(const path of paths){await page.goto(base+path);await page.locator('h1,h2').first().waitFor();await page.screenshot({path:`${dir}/${path.replaceAll('/','_')||'home'}.png`});report.push({path,...await page.evaluate(()=>({title:document.title,overflow:document.documentElement.scrollWidth>innerWidth,controls:[...document.querySelectorAll('button,a,input,select,textarea')].map(e=>({tag:e.tagName,label:e.getAttribute('aria-label')||e.getAttribute('title')||e.textContent?.trim().slice(0,100)||e.getAttribute('placeholder'),disabled:e.hasAttribute('disabled')}))}))});}
await page.goto(base+'/app/projetos/novo');await page.getByLabel('Nome do projeto').fill('Teste UX');await page.getByRole('button',{name:'Criar e abrir editor'}).click();await page.locator('.canvas-wrap canvas').first().waitFor();
for(const [width,height] of [[1366,768],[1920,1080],[2560,1440],[3840,2160]]){await page.setViewportSize({width,height});await page.screenshot({path:`${dir}/editor-${width}.png`});report.push({path:'/editor',width,height,...await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,editor:document.querySelector('.editor')?.getBoundingClientRect().toJSON(),toolbar:document.querySelector('.pro-toolbar')?.getBoundingClientRect().toJSON()}))});}
await writeFile(`${dir}/inventory.json`,JSON.stringify({report,errors},null,2));
console.log(JSON.stringify({phase,routes:paths.length,viewports:4,errors}));await browser.close();
