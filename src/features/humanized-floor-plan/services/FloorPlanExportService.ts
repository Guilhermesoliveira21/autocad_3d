import { preloadVariationImages } from "../../furniture/variationImages";
import { shapePieces, shapeArea, shapeLabel } from "../../geometry/roomShape";
import type { Project } from '../../../types'
import { getDefinition } from '../../furniture/catalog'
import type { HumanizedFormat, HumanizedSettings } from '../types'
import { projectBounds, renderHumanizedFloorPlan } from './FloorPlanRenderService'

const encoder=new TextEncoder()
const clean=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9-_]+/g,'-').replace(/^-|-$/g,'').toLowerCase()||'planta-humanizada'
const escapeXml=(value:string)=>value.replace(/[<>&"']/g,character=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[character]??character))
const blobFromCanvas=(canvas:HTMLCanvasElement,type:string,quality?:number)=>new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Não foi possível gerar a imagem.')),type,quality))

export function downloadBlob(blob:Blob,fileName:string){const anchor=document.createElement('a');anchor.href=URL.createObjectURL(blob);anchor.download=fileName;anchor.click();setTimeout(()=>URL.revokeObjectURL(anchor.href),1000)}

export function buildHumanizedSvg(project:Project,settings:HumanizedSettings){const {width,height,margin}=settings,bounds=projectBounds(project),bw=Math.max(.1,bounds.maxX-bounds.minX),bh=Math.max(.1,bounds.maxY-bounds.minY),scale=Math.min((width-margin*2)/bw,(height-margin*2)/bh),x=(width-bw*scale)/2-bounds.minX*scale,y=(height-bh*scale)/2-bounds.minY*scale,parts=[`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`]
  if(!settings.transparentBackground)parts.push(`<rect width="100%" height="100%" fill="${settings.background}"/>`)
  parts.push(`<g transform="translate(${x} ${y}) scale(${scale})">`)
  for(const room of project.rooms){for(const p of shapePieces(room))parts.push(`<rect x="${p.x}" y="${p.y}" width="${p.width}" height="${p.length}" fill="${room.floorFinish?.color??room.color}" stroke="${room.floorFinish?.groutColor??'#b2aaa0'}" stroke-width="0.012"/>`);if(settings.showRoomNames)parts.push(`<text x="${shapeLabel(room).x}" y="${shapeLabel(room).y}" text-anchor="middle" font-family="Arial" font-size="0.18" fill="#34423d">${escapeXml(room.name)}${settings.showAreas?` · ${shapeArea(room).toFixed(1)} m²`:''}</text>`)}
  if(settings.showFurniture)for(const item of project.furniture){const kind=getDefinition(item.definitionId)?.kind;if(!settings.showDecoration&&(item.category==='Decoração'||kind==='rug'||kind==='curtain'))continue;if(!settings.showVegetation&&kind==='plant')continue;if(!settings.showSuspendedCabinets&&item.elevation>.7)continue;const radius=kind==='plant'?Math.min(item.width,item.depth)/2:.05;parts.push(`<rect x="${-item.width/2}" y="${-item.depth/2}" width="${item.width}" height="${item.depth}" rx="${radius}" fill="${item.color}" stroke="#46524d" stroke-width="0.018" transform="translate(${item.x} ${item.y}) rotate(${item.rotation})"/>`)}
  for(const wall of project.walls)parts.push(`<line x1="${wall.start.x}" y1="${wall.start.y}" x2="${wall.end.x}" y2="${wall.end.y}" stroke="#35413d" stroke-width="${wall.thickness}" stroke-linecap="square"/>`)
  parts.push('</g>')
  for(const annotation of settings.annotations)parts.push(`<text x="${annotation.x*width}" y="${annotation.y*height}" text-anchor="middle" font-family="Arial" font-size="${annotation.fontSize}" font-weight="600" fill="${annotation.color}" opacity="${annotation.opacity}">${escapeXml(annotation.text)}</text>`)
  parts.push('</svg>');return parts.join('')
}

const concat=(parts:Uint8Array[])=>{const length=parts.reduce((sum,part)=>sum+part.length,0),value=new Uint8Array(length);let offset=0;for(const part of parts){value.set(part,offset);offset+=part.length}return value}
export function createPdfFromJpeg(jpeg:Uint8Array,width:number,height:number){const chunks:Uint8Array[]=[encoder.encode('%PDF-1.4\n%âãÏÓ\n')],offsets:number[]=[0];let size=chunks[0].length;const push=(id:number,parts:Uint8Array[])=>{offsets[id]=size;const value=concat([encoder.encode(`${id} 0 obj\n`),...parts,encoder.encode('\nendobj\n')]);chunks.push(value);size+=value.length};push(1,[encoder.encode('<< /Type /Catalog /Pages 2 0 R >>')]);push(2,[encoder.encode('<< /Type /Pages /Kids [3 0 R] /Count 1 >>')]);push(3,[encoder.encode(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`)]);push(4,[encoder.encode(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`),jpeg,encoder.encode('\nendstream')]);const command=encoder.encode(`q ${width} 0 0 ${height} 0 0 cm /Im0 Do Q`);push(5,[encoder.encode(`<< /Length ${command.length} >>\nstream\n`),command,encoder.encode('\nendstream')]);const xref=size,lines=['xref','0 6','0000000000 65535 f '];for(let index=1;index<=5;index++)lines.push(`${String(offsets[index]).padStart(10,'0')} 00000 n `);chunks.push(encoder.encode(`${lines.join('\n')}\ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`));const output=concat(chunks);return new Blob([output.buffer as ArrayBuffer],{type:'application/pdf'})}

export async function exportHumanizedFloorPlan(project:Project,settings:HumanizedSettings,format:HumanizedFormat){const name=`${clean(project.name)}-planta-humanizada`,canvas=document.createElement('canvas');await preloadVariationImages(project);renderHumanizedFloorPlan(canvas,project,settings)
  if(format==='svg'){const blob=new Blob([buildHumanizedSvg(project,settings)],{type:'image/svg+xml;charset=utf-8'});downloadBlob(blob,`${name}.svg`);return blob}
  if(format==='png'){const blob=await blobFromCanvas(canvas,'image/png');downloadBlob(blob,`${name}.png`);return blob}
  const jpeg=await blobFromCanvas(canvas,'image/jpeg',.94)
  if(format==='jpeg'){downloadBlob(jpeg,`${name}.jpg`);return jpeg}
  const bytes=new Uint8Array(await jpeg.arrayBuffer()),pdf=createPdfFromJpeg(bytes,settings.width,settings.height);downloadBlob(pdf,`${name}.pdf`);return pdf
}
