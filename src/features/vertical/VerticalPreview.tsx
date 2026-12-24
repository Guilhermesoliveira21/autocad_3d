import { ImportedFurnitureModel } from "../furniture/components/ImportedFurnitureModel";
import { SceneModel } from "../furniture/components/SceneModel";
import { AreaGround3D } from "../areas/AreaGround3D";
import { shapePieces } from "../geometry/roomShape";
import { VerticalGeometry } from './VerticalGeometry';
import { isEntityVisible, defaultFurnitureLayer } from '../layers/layerModel';
import { Canvas } from '@react-three/fiber';
import { ACESFilmicToneMapping, PCFShadowMap } from 'three';
import { usePlanStore } from '../../store';
import { SceneLighting, StudioGround } from '../editor3d/components/SceneLighting';
import { SceneEffects } from '../editor3d/components/SceneEffects';
import { GraphicsQualitySelector, getGraphicsQualityProfile } from '../editor3d/components/GraphicsQualitySelector';
import { useState } from 'react';
import type { VisualLightingPreset } from '../editor3d/lightingPresets';
import { FurnitureProcedural3D } from '../furniture/components/FurnitureProcedural3D';
import { getDefinition } from '../furniture/catalog';
import { wallMaterialProfile } from '../editor3d/materialProfiles';
import { OrbitControls } from '@react-three/drei';
import type { Project } from '../../types';
import { solidWallParts } from '../documentation/drawing';
import { vertical, floorContent, stairSteps, stepOutline, openingsFor } from './model';
export default function VerticalPreview({project}:{project:Project}) {
 const quality=usePlanStore(s=>s.graphicsQuality);
 const [lighting,setLighting]=useState<VisualLightingPreset>("studio");
 const v=vertical(project);const all=v.levels.map(l=>({l,c:floorContent(project,l.id)}));const points=all.flatMap(({c})=>[...c.walls.flatMap(w=>[w.start,w.end]),...c.rooms.flatMap(r=>[{x:r.x,y:r.y},{x:r.x+r.width,y:r.y+r.length}])]);for(const a of project.areas??[])points.push({x:a.x,y:a.y},{x:a.x+a.width,y:a.y+a.length});for(const s of v.slabs)points.push({x:s.x,y:s.y},{x:s.x+s.width,y:s.y+s.length});for(const s of v.stairs)points.push(...stairSteps(v,s).flatMap(t=>stepOutline(s,t)));const x=points.length?(Math.min(...points.map(p=>p.x))+Math.max(...points.map(p=>p.x)))/2:0,z=points.length?(Math.min(...points.map(p=>p.y))+Math.max(...points.map(p=>p.y)))/2:0;const y=(Math.min(...v.levels.map(l=>l.elevation))+Math.max(...v.levels.map(l=>l.elevation+l.height)))/2;const span=Math.max(5,...points.map(p=>Math.max(Math.abs(p.x-x),Math.abs(p.y-z))*2),...v.levels.map(l=>Math.abs(l.elevation-y)*2+l.height));
 const bounds={minX:x-span/2,maxX:x+span/2,minY:z-span/2,maxY:z+span/2,centerX:x,centerY:z,width:span,height:span};
 return <div className="vertical-preview"><Canvas shadows={{type:PCFShadowMap}} dpr={getGraphicsQualityProfile(quality).dpr} gl={{antialias:true,toneMapping:ACESFilmicToneMapping,powerPreference:"high-performance"}} camera={{position:[x+span,y+span*.7,z+span],near:.05,far:span*20}}><color attach="background" args={['#edf2ee']}/><SceneLighting bounds={bounds} quality={quality} preset={lighting} centerY={y} sceneHeight={span}/><StudioGround bounds={bounds} elevation={Math.min(...v.levels.map(l=>l.elevation))}/>{all.map(({l,c})=><group key={l.id} position={[0,l.elevation,0]}><AreaGround3D project={project} floorId={l.id}/>{c.walls.filter(w=>isEntityVisible(c,w,"walls","3d")).flatMap(w=>{const dx=w.end.x-w.start.x,dz=w.end.y-w.start.y,len=Math.hypot(dx,dz);if(len<.001)return [];return solidWallParts(w,c.openings.filter(o=>isEntityVisible(c,o,o.kind==="door"?"doors":"windows","3d"))).map((part,i)=><mesh castShadow receiveShadow key={`${w.id}-${i}`} position={[w.start.x+dx*(part.a+part.b)/2,(part.bottom+part.top)/2,w.start.y+dz*(part.a+part.b)/2]} rotation={[0,-Math.atan2(dz,dx),0]}><boxGeometry args={[len*(part.b-part.a),part.top-part.bottom,w.thickness]}/><meshPhysicalMaterial {...wallMaterialProfile(w)}/></mesh>);})}{c.rooms.filter(r=>isEntityVisible(c,r,"floors","3d")).flatMap(r=>shapePieces(r,openingsFor(v,l.id)).map((a,i)=><mesh receiveShadow key={`${r.id}-${i}`} position={[a.x+a.width/2,.005,a.y+a.length/2]}><boxGeometry args={[a.width,.01,a.length]}/><meshPhysicalMaterial color={r.floorFinish?.color??r.color} roughness={r.floorFinish?.roughness??.88} clearcoat={/polido/i.test(r.floorFinish?.finish??"") ? .55 : .04}/></mesh>))}<VerticalGeometry model={v} floorId={l.id}/>{c.furniture.filter(f=>isEntityVisible(c,f,defaultFurnitureLayer(f),"3d")).map(f=>{const definition=getDefinition(f.definitionId);return <group key={f.id} position={[f.x,f.elevation,f.y]} rotation={[0,-f.rotation*Math.PI/180,0]} scale={[f.flipX?-1:1,1,f.flipY?-1:1]}>{f.definitionId==="local-model-imported"?<ImportedFurnitureModel item={f}/>:f.category==="Cenários"?<SceneModel item={f}/>:definition?<FurnitureProcedural3D item={f} definition={definition}/>:<mesh castShadow receiveShadow position={[0,f.height/2,0]}><boxGeometry args={[f.width,f.height,f.depth]}/><meshStandardMaterial color={f.color}/></mesh>}</group>;})}</group>)}<OrbitControls target={[x,y,z]} makeDefault/><SceneEffects quality={quality}/></Canvas><GraphicsQualitySelector lighting={lighting} onLightingChange={setLighting}/><div className="vertical-preview-note">Vista geral 3D · edição pelo pavimento individual · mobiliário procedural e modelos locais.</div></div>;
}
