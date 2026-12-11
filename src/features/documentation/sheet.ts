import type { Point, Project } from '../../types'
import { bounds, type Drawing, type Shape } from './drawing'
import { PAPERS, documentInfo, type DocumentationSettings, type DocumentKind } from './model'
import type { Report } from './reports'
export type Page={width:number;height:number;shapes:Shape[]}
export type Sheet={pages:Page[];fits:boolean;warnings:string[];transform?:{scale:number;x:number;y:number}}
const P=(x:number,y:number):Point=>({x,y}), ink='#26352f', green='#17664f', gray='#76847d'
const line=(a:Point,b:Point,color=ink,weight=.18):Shape=>({type:'path',points:[a,b],color,weight,layer:'PRANCHA'})
const rect=(x:number,y:number,w:number,h:number,color=ink,fill?:string,weight=.2):Shape=>({type:'path',points:[P(x,y),P(x+w,y),P(x+w,y+h),P(x,y+h)],closed:true,color,fill,weight,layer:'PRANCHA'})
const text=(x:number,y:number,value:string,size=2.5,color=ink,align:'start'|'middle'='start'):Shape=>({type:'text',at:P(x,y),text:value.replace(/[\r\n]/g,' '),size,color,align,weight:.1,layer:'PRANCHA'})
const truncate=(value:string,width:number,size:number)=>value.length*size*.62>width?value.slice(0,Math.max(0,Math.floor(width/(size*.62))-1))+'…':value
export function pageSize(s:DocumentationSettings){const [a,b]=PAPERS[s.paper];return s.landscape?{width:b,height:a}:{width:a,height:b}}
function basePage(p:Project,s:DocumentationSettings,kind:DocumentKind,num=1,total=1,report=false):Page {
  const {width:w,height:h}=pageSize(s),code=s.sheetNumber||documentInfo(kind)[2],title=documentInfo(kind)[1],bottom=h-35,split=w*.67,shapes:Shape[]=[rect(8,8,w-16,h-16),line(P(8,bottom),P(w-8,bottom)),line(P(split,bottom),P(split,h-8)),line(P(8,h-20),P(w-8,h-20)),text(12,14,'ARQPLAN STUDIO  /  DOCUMENTAÇÃO',3,green),text(12,21,truncate(title,w-26,4),4),text(12,bottom+5,truncate(`${p.name} · ${s.client||'Cliente não informado'}`,split-18,2.8),2.8),text(12,bottom+10,truncate(s.address||'Endereço não informado',split-18,2.4),2.4,gray),text(split+3,bottom+5,`${code}${total>1?` · ${num}/${total}`:''}  |  ${report?'Sem escala':`1:${s.scale}`}  |  ${s.paper}`,2.8,green),text(split+3,bottom+10,truncate(`Rev. ${s.revision||'00'} · ${s.date||'Data não informada'}`,w-split-14,2.4),2.4),text(12,h-15,truncate(`${s.office||'Escritório não informado'} · ${s.responsible||'Responsável não informado'}`,split-18,2.4),2.4),text(12,h-10,truncate(`${s.registration||'Registro não informado'}${s.responsibility?' · '+s.responsibility:''}`,split-18,2.2),2.2,gray),text(split+3,h-15,truncate('ESTUDO — REVISÃO PROFISSIONAL',w-split-14,2),2,green),text(split+3,h-10,truncate(report?'Dados cadastrados / estimativas':'Imprimir a 100% (tamanho real)',w-split-14,2),2,gray)]
  return {width:w,height:h,shapes}
}
export function buildSheet(p:Project,s:DocumentationSettings,kind:DocumentKind,drawing:Drawing):Sheet {
  const page=basePage(p,s,kind),{width:w,height:h}=page,b=bounds(drawing.shapes,s.scale),scale=1000/s.scale,availableW=w-32,availableH=h-86,usedW=(b.maxX-b.minX)*scale,usedH=(b.maxY-b.minY)*scale,fits=usedW<=availableW&&usedH<=availableH,x=(w-usedW)/2-b.minX*scale,y=28+(availableH-usedH)/2-b.minY*scale,transform={scale,x,y}
  const T=(v:Point)=>P(v.x*scale+x,v.y*scale+y)
  for(const v of drawing.shapes)page.shapes.push(v.type==='path'?{...v,points:v.points.map(T)}:{...v,at:T(v.at)})
  // Scale bar in model units, physically sized; only added inside reserved footer strip.
  const metres=s.scale>=200?5:s.scale>=50?1:.5,bar=metres*scale,ybar=h-42
  page.shapes.push(line(P(14,ybar),P(14+bar,ybar),ink,.5),line(P(14,ybar-1.5),P(14,ybar+1.5)),line(P(14+bar,ybar-1.5),P(14+bar,ybar+1.5)),text(14,ybar+4,`${metres.toLocaleString('pt-BR')} m`,2.2))
  const warnings=[...drawing.warnings];if(!fits)warnings.unshift('A vista não cabe na escala escolhida. Aumente o papel ou reduza a escala (ex.: 1:100). PDF/SVG de prancha bloqueados para não cortar o desenho.')
  if(drawing.warnings.length)page.shapes.push(text(14+bar+6,ybar,truncate('Vista esquemática / estimativa — revisar antes de utilizar.',w-34-bar,2.1),2.1,gray))
  return {pages:[page],fits,warnings,transform}
}
const wrap=(str:string,max:number)=>{const chunks:string[]=[];let line='';for(const word of str.replace(/[\r\n]+/g,' ').split(/\s+/)){if(word.length>max){if(line){chunks.push(line);line=''}for(let i=0;i<word.length;i+=max)chunks.push(word.slice(i,i+max));continue}if((line+' '+word).trim().length>max){chunks.push(line);line=word}else line=(line+' '+word).trim()}if(line||!chunks.length)chunks.push(line);return chunks}
export function buildReportSheet(p:Project,s:DocumentationSettings,kind:DocumentKind,report:Report):Sheet {
  const {width:w,height:h}=pageSize(s),widths=[.28,.39,.15,.18].map(v=>v*(w-28)),font=2.6,max=widths.map(x=>Math.max(6,Math.floor((x-5)/(font*.63)))),pages:Page[]=[]
  const rows=report.rows.map(r=>[r.label,r.detail,r.quantity,r.value]);if(!rows.length)rows.push(['Nenhum registro','','',''])
  for(const warning of report.warnings)rows.push(['Observação',warning,'',''])
  // Split long cells into continuation rows rather than silently truncating data.
  const wrapped=rows.flatMap(r=>{const cells=r.map((v,i)=>wrap(v,max[i]));const n=Math.max(...cells.map(c=>c.length));return Array.from({length:n},(_,i)=>cells.map(c=>c[i]??''))})
  const rowH=5.5,capacity=Math.max(1,Math.floor((h-35-36)/rowH)),total=Math.max(1,Math.ceil(wrapped.length/capacity))
  for(let page=0;page<total;page++){const pg=basePage(p,s,kind,page+1,total,true);pg.shapes.push(rect(14,26,w-28,6,'#d9e2dc','#e9f0eb'));let x=14;report.columns.forEach((c,i)=>{pg.shapes.push(text(x+2,30,truncate(c,widths[i]-4,font),font,green));x+=widths[i]});wrapped.slice(page*capacity,(page+1)*capacity).forEach((r,i)=>{const y=32+i*rowH;if(i%2===0)pg.shapes.push(rect(14,y,w-28,rowH,'#ffffff','#f5f7f5',.05));let x=14;r.forEach((c,j)=>{pg.shapes.push(text(x+2,y+3.7,c,font));x+=widths[j]})});pages.push(pg)}
  return {pages,fits:true,warnings:report.warnings}
}
