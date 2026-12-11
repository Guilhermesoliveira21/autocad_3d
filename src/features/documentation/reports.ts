import { areaMetrics } from "../areas/model";
import { shapePieces, shapeArea } from "../geometry/roomShape";
import { vertical, openingsFor } from '../vertical/model';
import type { Project } from '../../types'
import { length, solidWallParts } from './drawing'
import { type DocumentationSettings, type DocumentKind, format, money, finite, openingCode } from './model'
export type ReportRow = { label:string; detail:string; quantity:string; value:string; budget?:{unit:string;quantity:number;price:number|null} }
export type Report = { columns:[string,string,string,string]; rows:ReportRow[]; warnings:string[] }
export const roomArea=(r:Project['rooms'][number])=>shapeArea(r)
const netRoomArea=(p:Project,r:Project['rooms'][number])=>shapeArea(r,openingsFor(vertical(p),vertical(p).activeId));
export function calculateQuantities(p:Project,s:DocumentationSettings){
  const walls=p.walls.filter(w=>length(w)>0&&Number.isFinite(length(w))&&w.height>0&&Number.isFinite(w.height))
  const gross=walls.reduce((a,w)=>a+length(w)*w.height,0)
  const net=walls.reduce((a,w)=>a+solidWallParts(w,p.openings).reduce((v,t)=>v+(t.b-t.a)*length(w)*(t.top-t.bottom),0),0)
  const area=p.rooms.reduce((a,r)=>a+netRoomArea(p,r),0),paint=2*net*s.paintCoats/s.paintCoverage,loss=1+s.loss/100
  const floors=p.rooms.filter(r=>r.floorFinish).map(r=>{const f=r.floorFinish!,a=netRoomArea(p,r),tile=f.tileWidth*f.tileLength;return {name:r.name,material:f.name,area:a,withLoss:a*loss,tiles:tile>0&&Number.isFinite(tile)?Math.ceil(a*loss/tile):null,price:Math.max(0,finite(f.pricePerSquareMeter))}})
  const wallLength=walls.reduce((a,w)=>a+length(w),0)
  const baseboard=walls.reduce((a,w)=>{const available=length(w)-p.openings.filter(o=>o.wallId===w.id&&o.kind==='door').reduce((v,o)=>v+Math.max(0,finite(o.width)),0);return a+Math.max(0,available)*Number(!!w.baseboards?.front?.enabled)+Math.max(0,available)*Number(!!w.baseboards?.back?.enabled)},0)
  return {area,gross,net,wallLength,paint,paintWithLoss:paint*loss,floors,baseboard}
}
const row=(label:string,detail:string,quantity='',value=''):ReportRow=>({label,detail,quantity,value})
export function buildReport(p:Project,s:DocumentationSettings,kind:DocumentKind):Report {
  const q=calculateQuantities(p,s),rows:ReportRow[]=[],warnings:string[]=[]
  let columns:Report['columns']=['Item','Descrição / especificação','Quantidade','Unidade / valor']
  if(kind==='memorial'){
    rows.push(row('Projeto',p.name),row('Cliente',s.client||'Não informado'),row('Endereço',s.address||'Não informado'),row('Responsável',s.responsible||'Não informado'),row('Registro',s.registration||'Não informado'),row('Objeto','Estudo de arquitetura/interiores gerado a partir do modelo cadastrado.'),row('Áreas','Soma das áreas líquidas cadastradas',format(q.area),'m²'),row('Paredes','Comprimento dos eixos',format(q.wallLength),'m'),row('Esquadrias','Portas / janelas',`${p.openings.filter(o=>o.kind==='door').length} / ${p.openings.filter(o=>o.kind==='window').length}`,'un.'),row('Instalações','Pontos elétricos / traçados hidráulicos',`${p.electricalPoints.length} / ${s.hydraulic.length}`,'un.'))
    for(const r of p.rooms)rows.push(row(r.name,`Piso: ${r.floorFinish?.name??r.floor??'Não especificado'}`,format(netRoomArea(p,r)),'m²'))
    for(const material of new Set(p.walls.map(w=>w.material)))rows.push(row('Paredes',material))
    if(s.notes)for(const line of s.notes.split(/\r?\n/))for(let i=0;i<line.length;i+=100)rows.push(row('Observação',line.slice(i,i+100)))
    warnings.push('Memorial preliminar; completar especificações, métodos executivos, normas aplicáveis e responsabilidade técnica antes de emitir.')
  }else if(kind==='quantities'){
    rows.push(row('Área de ambientes','Soma das áreas retangulares',format(q.area),'m²'),row('Comprimento de paredes','Eixos cadastrados',format(q.wallLength),'m'),row('Alvenaria bruta','Uma face',format(q.gross),'m²'),row('Alvenaria líquida','Uma face, descontados vãos',format(q.net),'m²'),row('Área de pintura potencial','Duas faces, sem união de encontros',format(2*q.net),'m²'),row('Tinta estimada',`${s.paintCoats} demão(s), ${format(s.paintCoverage)} m²/L por demão`,format(q.paintWithLoss),'L'),row('Rodapé','Faces habilitadas, desconto de portas',format(q.baseboard),'m'))
    for(const f of q.floors)rows.push(row(`Piso · ${f.name}`,`${f.material}; ${s.loss}% de perda`,format(f.withLoss),'m²'),row(`Peças · ${f.name}`,'Estimativa por área, não por plano de corte',f.tiles===null?'N/D':String(f.tiles),'un.'))
    rows.push(row('Portas','Unidades cadastradas',String(p.openings.filter(o=>o.kind==='door').length),'un.'),row('Janelas','Unidades cadastradas',String(p.openings.filter(o=>o.kind==='window').length),'un.'),row('Mobiliário','Unidades cadastradas',String(p.furniture.length),'un.'),row('Pontos elétricos','Unidades cadastradas',String(p.electricalPoints.length),'un.'))
    for(const k of ['cold','hot','sewage'] as const){const marks=s.hydraulic.filter(m=>m.kind===k),metres=marks.reduce((sum,m)=>sum+m.points.slice(1).reduce((a,v,i)=>a+Math.hypot(v.x-m.points[i].x,v.y-m.points[i].y),0),0);rows.push(row('Hidráulica',`${{cold:'Água fria',hot:'Água quente',sewage:'Esgoto'}[k]} — extensão em planta`,format(metres),'m'))}
    warnings.push('Estimativas: sem perdas de encontros de paredes, descontos de sobreposição de ambientes, recortes reais de revestimento ou análise de materiais por camada.')
  }else if(kind==='budget'){
    columns=['Item','Unidade / preço unitário','Quantidade','Subtotal (R$)'];let total=0,missing=0
    const add=(name:string,unit:string,qty:number,price:number)=>{if(qty<=0)return;const validPrice=Number.isFinite(price)&&price>0;const subtotal=validPrice?Math.round((qty*price+Number.EPSILON)*100)/100:0;if(!validPrice)missing++;else total+=subtotal;rows.push({...row(name,`${unit} · ${validPrice?money(price):'sem preço'}`,format(qty),validPrice?money(subtotal):'Pendente'),budget:{unit,quantity:qty,price:validPrice?price:null}})}
    add('Alvenaria','m²',q.net,s.wallPrice);add('Tinta','L',q.paintWithLoss,s.paintPrice);add('Mão de obra estimada','m² de ambiente',q.area,s.laborPrice)
    for(const f of q.floors)add(`Piso · ${f.name}`,'m²',f.withLoss,f.price)
    for(const r of p.rooms.filter(r=>!r.floorFinish))add(`Piso não especificado · ${r.name}`,'m²',netRoomArea(p,r)*(1+s.loss/100),0)
    for(const o of p.openings)add(o.name,'un.',1,finite(o.price));for(const f of p.furniture)add(f.name,'un.',1,finite(f.price));for(const e of p.electricalPoints)add(e.name,'un.',1,finite(e.price))
    rows.push(row('TOTAL PARCIAL','Somente itens com preço informado',`${missing} pendente(s)`,money(total)));warnings.push('Orçamento parcial, não inclui todos os insumos, fretes, tributos ou serviços. Preços zero são tratados como não informados. Subtotais usam quantidades antes do arredondamento de exibição.')
  }else if(kind==='openings'){
    columns=['Código / nome','Modelo / material','L × A (m)','Peitoril (m)'];for(const o of p.openings)rows.push(row(`${openingCode(p,o)} · ${o.name}`,`${o.model} · ${o.material} · ${p.walls.find(w=>w.id===o.wallId)?.name??'Parede não encontrada'}`,`${format(o.width)} × ${format(o.height)}`,format(o.sillHeight)))
  }else if(kind==='finishes'){
    columns=['Elemento','Material','Acabamento / cor','Área (m²)'];for(const r of p.rooms)rows.push(row(r.name,r.floorFinish?.name??r.floor??'Não especificado',r.floorFinish?.finish??r.color,format(netRoomArea(p,r))))
    for(const w of p.walls){const net=solidWallParts(w,p.openings).reduce((a,t)=>a+(t.b-t.a)*length(w)*(t.top-t.bottom),0);for(const face of ['front','back'] as const){const f=w.faceMaterials?.[face];rows.push(row(`${w.name} · ${face==='front'?'frente':'verso'}`,f?.material??w.material,`${f?.finish??'Não especificado'} · ${f?.color??w.color}`,format(net)))}}
  }
  if(kind==='memorial'||kind==='quantities'){for(const a of p.areas??[]){const m=areaMetrics(p,a);rows.push(row(a.name+' · área cadastrada','Referência independente dos cômodos',format(m.total),'m²'),row(a.name+' · livre','Estimativa por pisos no térreo',format(m.free),'m²'));}}
  if(p.vertical){const v=vertical(p),level=v.levels.find(l=>l.id===v.activeId)!;if(kind==='quantities'||kind==='memorial'){rows.unshift(row('Pavimento',`${level.name} · elevação ${format(level.elevation)} m`));for(const slab of v.slabs.filter(t=>t.floorId===v.activeId)){const area=shapePieces(slab,openingsFor(v,v.activeId)).reduce((a,r)=>a+r.width*r.length,0);rows.push(row('Laje · área líquida',`${format(slab.width)} × ${format(slab.length)} m · descontados vãos`,format(area),'m²'),row('Laje · volume geométrico',`Espessura ${format(slab.thickness)} m`,format(area*slab.thickness),'m³'));}for(const stair of v.stairs.filter(t=>t.from===v.activeId))rows.push(row('Escada',`${stair.kind} · ${stair.risers} espelhos · largura ${format(stair.width)} m`,'1','un.'));}warnings.push('Relatório do pavimento ativo. Áreas de piso descontam vãos automáticos; não descontam sobreposições de ambientes. Escadas e lajes não têm dimensionamento estrutural. Custos de escadas e lajes não estão incluídos no orçamento.');}
  if(!rows.length)warnings.push('Nenhum elemento correspondente cadastrado.')
  return {columns,rows,warnings}
}
