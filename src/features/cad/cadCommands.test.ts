import { describe,it,expect } from "vitest";
import type { OffsetSettings, Project, Wall, WallOpening } from "../../types";
import { calculateWallOffset, offsetWallError, planWallTrim, trimWallEdits, trimSelectionPoints, constrainOrtho, orthoSnap, orthoAngle, isOrthoActive, cadEdit } from "../walls/wallGeometry";
import { createDefaultLayers } from "../layers/layerModel";
const wall=(id:string,x:number,y:number,X:number,Y:number):Wall=>({id,name:id,start:{x,y},end:{x:X,y:Y},thickness:.2,height:2.7,color:"#ddd",material:"Alvenaria"});
const base=(walls:Wall[]):Project=>({id:"p",name:"CAD",createdAt:"",updatedAt:"",walls,rooms:[],furniture:[],openings:[],measurements:[],electricalPoints:[],electricalCircuits:[],electricalPaths:[],layers:createDefaultLayers(),activeLayerId:"walls"});
const main=wall("a",0,0,10,0),left=wall("b",3,-2,3,2),right=wall("c",7,-2,7,2);
const request=(x:number)=>({wallId:"a",point:{x,y:0},boundaryIds:["b","c"]});
const door=(offset:number):WallOpening=>({id:"door",definitionId:"door",wallId:"a",name:"Porta",kind:"door",openingType:"swing",openingSide:"left",openingDirection:"inside",openAngle:90,offset,width:1,height:2.1,depth:.2,sillHeight:0,material:"Madeira",model:"Giro",price:0,color:"#ddd",leaves:1,notes:""});
const settings:OffsetSettings={distance:1,mode:"wall",reference:"center",repeat:false,copyOpenings:false};
let n=0;const uid=()=>`new-${++n}`;
describe("TRIM: intervalos, limites e vínculos",()=>{
 it("remove início ou fim escolhidos, preservando a outra extremidade",()=>{
  const project=base([main,left,right]);
  expect(planWallTrim(project,request(1)).keep).toEqual([{start:{x:3,y:0},end:{x:10,y:0}}]);
  expect(planWallTrim(project,request(9)).keep).toEqual([{start:{x:0,y:0},end:{x:7,y:0}}]);
 });
 it("remove somente intervalo interno e cria dois segmentos",()=>{
  const project=base([main,left,right]);const result=trimWallEdits(project,[request(5)],uid);
  expect(result.project.walls.filter(w=>result.ids.includes(w.id)).map(w=>[w.start.x,w.end.x])).toEqual([[0,3],[7,10]]);
  expect(project.walls).toHaveLength(3);expect(result.project.walls).toHaveLength(4);
 });
 it("respeita apenas limites escolhidos e permite limites prolongados",()=>{
  const project=base([main,wall("b",3,-3,3,-1),right]);
  expect(planWallTrim(project,request(1)).keep[0].start.x).toBe(7);
  expect(planWallTrim(project,{...request(1),extendEdges:true}).keep[0].start.x).toBe(3);
  expect(planWallTrim(project,{...request(1),boundaryIds:["c"]}).keep[0].start.x).toBe(7);
 });
 it("Shift estende à interseção mais próxima na extremidade indicada",()=>{
  const project=base([main,wall("b",-2,-1,-2,1),wall("c",-4,-1,-4,1)]);
  const plan=planWallTrim(project,{...request(0),extendTarget:true});
  expect(plan.keep[0].start).toEqual({x:-2,y:0});expect(plan.removed).toBeNull();
 });
 it("não apaga sem interseção a menos que a opção seja explícita",()=>{
  const project=base([main]);
  expect(()=>planWallTrim(project,request(5))).toThrow(/preservada/);
  expect(planWallTrim(project,{...request(5),eraseUncut:true}).keep).toEqual([]);
 });
 it("mantém porta em coordenada absoluta depois de dividir parede",()=>{
  const project=base([main,left,right]);project.openings=[door(.85)];
  const result=trimWallEdits(project,[request(5)],uid);
  const opening=result.project.openings[0],segment=result.project.walls.find(w=>w.id===opening.wallId)!;
  expect(segment.start.x).toBe(7);expect(segment.start.x+(segment.end.x-segment.start.x)*opening.offset).toBeCloseTo(8.5);
  expect(project.openings[0].wallId).toBe("a");expect(project.openings[0].offset).toBe(.85);
 });
 it("bloqueia recortes em portas e preserva projeto original",()=>{
  const project=base([main,left,right]);project.openings=[door(.5)];
  const before=structuredClone(project);
  expect(()=>trimWallEdits(project,[request(5)],uid)).toThrow(/porta/);expect(project).toEqual(before);
 });
 it("bloqueia camadas e trechos residuais menores que o mínimo",()=>{
  const project=base([main,wall("b",.05,-2,.05,2)]);
  expect(()=>planWallTrim(project,{...request(5),boundaryIds:["b"]})).toThrow(/10 cm/);
  project.layers!.find(l=>l.id==="walls")!.locked=true;
  expect(()=>planWallTrim(project,request(5))).toThrow(/bloqueada/);
 });
 it("seleciona com Fence e Crossing, incluindo parede contida",()=>{
  const project=base([main,left,right]);
  expect(trimSelectionPoints(project.walls,{x:5,y:-1},{x:5,y:1},"fence")).toEqual([{wallId:"a",point:{x:5,y:0}}]);
  expect(trimSelectionPoints(project.walls,{x:4,y:-1},{x:6,y:1},"crossing")[0]).toMatchObject({wallId:"a",point:{x:5,y:0}});
 });
 it("mantém compatibilidade do comando CAD TRIM legado",()=>{
  const result=cadEdit(base([main,left,right]),{operation:"trim",ids:["a","b","c"],points:[{x:5,y:0}],count:2,rows:1,distance:1,angle:0},uid);
  expect(result.ids).toHaveLength(2);
 });
 it("batch é atômico quando um dos alvos é inválido",()=>{
  const project=base([main,left,right,wall("d",20,0,25,0)]);
  const before=structuredClone(project);
  expect(()=>trimWallEdits(project,[request(5),{wallId:"d",point:{x:22,y:0},boundaryIds:["b"]}],uid)).toThrow();
  expect(project).toEqual(before);
 });
});
describe("OFFSET: geometria e proteção",()=>{
 it("cria paralela à distância entre eixos nos dois lados",()=>{
  expect(calculateWallOffset(main,{x:2,y:2},settings)?.start).toEqual({x:0,y:1});
  expect(calculateWallOffset(main,{x:2,y:-2},settings)?.start).toEqual({x:0,y:-1});
 });
 it("calcula vão livre entre faces",()=>expect(calculateWallOffset(main,{x:2,y:3},{...settings,reference:"face"})?.start.y).toBeCloseTo(1.2));
 it("modo por ponto usa distância perpendicular ao eixo, inclusive diagonal",()=>{
  const source=wall("d",0,0,4,4),point={x:3,y:1};
  const preview=calculateWallOffset(source,point,{...settings,distanceMode:"through",reference:"face"})!;
  expect(preview.distance).toBeCloseTo(Math.SQRT2);expect(preview.start.x).toBeCloseTo(1);expect(preview.start.y).toBeCloseTo(-1);
  expect(preview.end.x-preview.start.x).toBeCloseTo(4);expect(preview.end.y-preview.start.y).toBeCloseTo(4);
 });
 it("recusa eixo duplicado/parcial, origem com abertura e camada bloqueada",()=>{
  const preview=calculateWallOffset(main,{x:1,y:2},settings)!;
  expect(offsetWallError(base([main,wall("duplicate",2,1,9,1)]),main,preview,settings)).toMatch(/eixo/);
  const project=base([main]);project.openings=[door(.5)];
  expect(offsetWallError(project,main,preview,{...settings,eraseSource:true})).toMatch(/vinculados/);
  project.activeLayerId="floors";project.layers!.find(l=>l.id==="floors")!.locked=true;
  expect(offsetWallError(project,main,preview,{...settings,layerMode:"current"})).toMatch(/bloqueada/);
 });
});
describe("ORTHO: eixo e snap",()=>{
 it("restringe ao eixo dominante, inclusive negativo",()=>{
  expect(constrainOrtho({x:1,y:1},{x:-3,y:2})).toEqual({x:-3,y:1});
  expect(constrainOrtho({x:1,y:1},{x:2,y:-4})).toEqual({x:1,y:-4});
  expect(orthoAngle(44)).toBe(0);expect(orthoAngle(136)).toBe(180);expect(orthoAngle(-90)).toBe(270);
 });
 it("Shift inverte, Alt libera temporariamente",()=>{
  expect(isOrthoActive(true,false)).toBe(true);expect(isOrthoActive(true,true)).toBe(false);
  expect(isOrthoActive(false,true)).toBe(true);expect(isOrthoActive(true,false,true)).toBe(false);
 });
 it("snap respeita eixo e interseção real",()=>{
  expect(orthoSnap({x:0,y:0},{x:4.02,y:.03},[wall("b",4,-3,4,3)],.12,true)).toEqual({point:{x:4,y:0},snapped:true});
  expect(orthoSnap({x:0,y:0},{x:4.02,y:.03},[wall("b",4,.03,4,3)],.12,true)).toEqual({point:{x:4.02,y:0},snapped:false});
 });
});
