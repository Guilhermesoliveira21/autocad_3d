import type { Area, Point, Project } from "../../types";
import { shapePieces, shapeArea } from "../geometry/roomShape";
import { floorContent, vertical, type Rectangle } from "../vertical/model";
export const areaKinds: Record<Area["kind"], string> = {terrain:"Terreno",construction:"Área de construção",external:"Área externa",garden:"Jardim",reference:"Área de referência"};
export function validArea(a: Area): boolean {
 return !!a && typeof a === "object" && typeof a.id === "string" && typeof a.name === "string" && typeof a.kind === "string" && Object.hasOwn(areaKinds,a.kind) && [a.locked,a.showDimensions,a.showBoundary,a.warnOutside].every(v=>typeof v==="boolean") && [a.x,a.y,a.width,a.length].every(Number.isFinite) && a.width>=.02 && a.length>=.02 && (a.cutouts===undefined || Array.isArray(a.cutouts) && a.cutouts.length<=32 && a.cutouts.every(c=>!!c && [c.x,c.y,c.width,c.length].every(Number.isFinite)&&c.x>=0&&c.y>=0&&c.width>0&&c.length>0&&c.x+c.width<=1.00000001&&c.y+c.length<=1.00000001)) && shapeArea(a)>.0001;
}
export function areaFromDrag(id:string,a:Point,b:Point): Area {
 const round=(n:number)=>Math.round(n*1000)/1000;
 return {id,name:"Terreno",kind:"terrain",x:round(Math.min(a.x,b.x)),y:round(Math.min(a.y,b.y)),width:round(Math.abs(a.x-b.x)),length:round(Math.abs(a.y-b.y)),locked:false,showDimensions:true,showBoundary:true,warnOutside:true};
}
export function intersection(a:Rectangle,b:Rectangle):Rectangle[] {const x=Math.max(a.x,b.x),y=Math.max(a.y,b.y),width=Math.min(a.x+a.width,b.x+b.width)-x,length=Math.min(a.y+a.length,b.y+b.length)-y;return width>0&&length>0?[{x,y,width,length}]:[];}
// Union of axis-aligned pieces, including overlaps, using an x sweep and merged y intervals.
export function unionArea(rects:Rectangle[]):number {
 const rs=rects.filter(r=>[r.x,r.y,r.width,r.length].every(Number.isFinite)&&r.width>0&&r.length>0);
 const xs=[...new Set(rs.flatMap(r=>[r.x,r.x+r.width]))].sort((a,b)=>a-b);let result=0;
 for(let i=1;i<xs.length;i++){const l=xs[i-1],h=xs[i],mid=(l+h)/2;const ys=rs.filter(r=>r.x<=mid&&r.x+r.width>mid).map(r=>[r.y,r.y+r.length]).sort((a,b)=>a[0]-b[0]);let start=0,end=0,covered=0,first=true;for(const [a,b] of ys){if(first){start=a;end=b;first=false;}else if(a>end){covered+=end-start;start=a;end=b;}else end=Math.max(end,b);}if(!first)covered+=end-start;result+=(h-l)*covered;}return result;
}
export function groundFloorId(p:Project):string {const v=vertical(p);return v.levels.find(l=>l.id==="ground")?.id??[...v.levels].sort((a,b)=>Math.abs(a.elevation)-Math.abs(b.elevation))[0]?.id??v.activeId;}
export function areaMetrics(p:Project,a:Area){const pieces=shapePieces(a),rooms=floorContent(p,groundFloorId(p)).rooms;const occupied=unionArea(rooms.flatMap(r=>shapePieces(r).flatMap(rp=>pieces.flatMap(ap=>intersection(rp,ap)))));const total=shapeArea(a);return {total,occupied,free:Math.max(0,total-occupied),rate:total?100*occupied/total:0};}
export function outsideRooms(p:Project,a:Area):string[]{const pieces=shapePieces(a);return p.rooms.filter(r=>{const rp=shapePieces(r);const inside=unionArea(rp.flatMap(x=>pieces.flatMap(y=>intersection(x,y))));return shapeArea(r)-inside>1e-6;}).map(r=>r.name);}
