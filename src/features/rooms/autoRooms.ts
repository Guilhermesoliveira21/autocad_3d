import type { Point, Project, Room, Wall } from '../../types';
import { findClosedWallPolygons, projectPointToSegment } from '../walls/wallGeometry';
import { shapeArea, shapePieces, type Footprint } from '../geometry/roomShape';
const EPS = 1e-5;
function inside(p: Point, polygon: Point[]) {
  let hit = false;
  for (let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const a=polygon[i],b=polygon[j];
    if ((a.y>p.y)!==(b.y>p.y) && p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x) hit=!hit;
  }
  return hit;
}
function footprint(poly: Point[], walls: Wall[]): Footprint | null {
  // The existing floor renderer supports rectangular pieces, not diagonal edges.
  if(poly.some((a,i)=>{const b=poly[(i+1)%poly.length];return Math.abs(a.x-b.x)>EPS&&Math.abs(a.y-b.y)>EPS;})) return null;
  const minX=Math.min(...poly.map(p=>p.x)),maxX=Math.max(...poly.map(p=>p.x));
  const minY=Math.min(...poly.map(p=>p.y)),maxY=Math.max(...poly.map(p=>p.y));
  const strips=walls.filter(w=>Math.abs(w.start.x-w.end.x)<EPS||Math.abs(w.start.y-w.end.y)<EPS).map(w=>({x:Math.min(w.start.x,w.end.x)-w.thickness/2,y:Math.min(w.start.y,w.end.y)-w.thickness/2,width:Math.abs(w.start.x-w.end.x)+w.thickness,length:Math.abs(w.start.y-w.end.y)+w.thickness})).filter(r=>r.x<maxX&&r.x+r.width>minX&&r.y<maxY&&r.y+r.length>minY);
  const axis=(values:number[])=>[...new Set(values.map(v=>Math.round(v*1e6)/1e6))].sort((a,b)=>a-b);
  const xs=axis([minX,maxX,...poly.map(p=>p.x),...strips.flatMap(r=>[r.x,r.x+r.width]).filter(x=>x>minX&&x<maxX)]);
  const ys=axis([minY,maxY,...poly.map(p=>p.y),...strips.flatMap(r=>[r.y,r.y+r.length]).filter(y=>y>minY&&y<maxY)]);
  if(xs.length*ys.length>12000)return null;
  const cells: Footprint[]=[];
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){
    const x=xs[i],y=ys[j],width=xs[i+1]-x,length=ys[j+1]-y,p={x:x+width/2,y:y+length/2};
    if(inside(p,poly)&&!strips.some(r=>p.x>r.x&&p.x<r.x+r.width&&p.y>r.y&&p.y<r.y+r.length))cells.push({x,y,width,length});
  }
  if(!cells.length)return null;
  const x=Math.min(...cells.map(r=>r.x)),y=Math.min(...cells.map(r=>r.y)),width=Math.max(...cells.map(r=>r.x+r.width))-x,length=Math.max(...cells.map(r=>r.y+r.length))-y;
  const cutouts: NonNullable<Footprint['cutouts']>=[];
  for(let j=0;j<ys.length-1;j++){
    let start:number|null=null;
    for(let i=0;i<xs.length;i++){
      const missing=i<xs.length-1&&xs[i]>=x-EPS&&xs[i+1]<=x+width+EPS&&ys[j]>=y-EPS&&ys[j+1]<=y+length+EPS&&!cells.some(c=>c.x===xs[i]&&c.y===ys[j]);
      if(missing&&start===null)start=xs[i];
      if(!missing&&start!==null){cutouts.push({x:(start-x)/width,y:(ys[j]-y)/length,width:(xs[i]-start)/width,length:(ys[j+1]-ys[j])/length});start=null;}
    }
  }
  return {x,y,width,length,cutouts};
}
function overlap(a:Footprint,b:Footprint){return shapePieces(a).reduce((sum,r)=>sum+shapePieces(b).reduce((s,t)=>s+Math.max(0,Math.min(r.x+r.width,t.x+t.width)-Math.max(r.x,t.x))*Math.max(0,Math.min(r.y+r.length,t.y+t.length)-Math.max(r.y,t.y)),0),0);}
export function syncAutoRooms(project: Project, uid:()=>string): Project {
  const manual=project.rooms.filter(r=>r.source!=='walls'),old=project.rooms.filter(r=>r.source==='walls'),used=new Set<string>();
  const detected:Room[]=[];
  for(const poly of findClosedWallPolygons(project.walls)){
    const geometry=footprint(poly,project.walls);if(!geometry||shapeArea(geometry)<.05)continue;
    const area=shapeArea(geometry);
    if(manual.some(r=>overlap(r,geometry)/area>.85))continue;
    const wallIds=project.walls.filter(w=>poly.some((p,i)=>{const q=poly[(i+1)%poly.length],mid={x:(p.x+q.x)/2,y:(p.y+q.y)/2};return projectPointToSegment(mid,w.start,w.end).distance<.015;})).map(w=>w.id).sort();
    const ranked=old.map(r=>({r,score:overlap(r,geometry)/Math.min(area,shapeArea(r))||0,shared:(r.boundaryWallIds??[]).filter(id=>wallIds.includes(id)).length})).filter(v=>v.score>.15||v.shared>=2).sort((a,b)=>b.score-a.score||b.shared-a.shared);
    const match=ranked.find(v=>!used.has(v.r.id))?.r;
    if(match)used.add(match.id);
    const inherited=match??ranked[0]?.r;
    detected.push({...inherited,...geometry,id:match?.id??uid(),name:match?.name??`Ambiente ${manual.length+detected.length+1}`,color:inherited?.color??'#dce8e5',floor:inherited?.floor??'Padrão',floorFinish:inherited?.floorFinish??null,layerId:'floors',source:'walls',boundaryWallIds:wallIds,locked:true});
  }
  return {...project,rooms:[...manual,...detected]};
}
