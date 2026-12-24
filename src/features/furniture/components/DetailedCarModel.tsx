import { useEffect, useMemo } from 'react';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { FurnitureInstance } from '../../../types';
import { carProfile } from '../catalog/vehicleArt';

// Closed longitudinal loft. Each ring is [z, half-width, bottom, top].
type Ring=[number,number,number,number];
function loft(rings:Ring[]):BufferGeometry {
 const n=24, positions:number[]=[],indices:number[]=[];
 for(const [z,w,b,t] of rings)for(let i=0;i<n;i++){
  const angle=2*Math.PI*i/n,c=Math.cos(angle),s=Math.sin(angle);
  positions.push(w*Math.sign(c)*Math.pow(Math.abs(c),.55),(b+t)/2+(t-b)/2*Math.sign(s)*Math.pow(Math.abs(s),.72),z);
 }
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
  const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;indices.push(a,b,c,b,d,c);
 }
 // End caps with opposite winding.
 const first=positions.length/3,last=first+1;
 positions.push(0,(rings[0][2]+rings[0][3])/2,rings[0][0],0,(rings.at(-1)![2]+rings.at(-1)![3])/2,rings.at(-1)![0]);
 for(let i=0;i<n;i++){indices.push(first,(i+1)%n,i,last,(rings.length-1)*n+i,(rings.length-1)*n+(i+1)%n);}
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
export function DetailedCarModel({item}:{item:FurnitureInstance}){
 const profile=carProfile(item.definitionId);
 const {pickup,van,sport}=profile;
 const top=van?.63:sport?.48:.53;
 const front=profile.front/250-.5,rear=profile.rear/250-.5,roofStart=profile.roofStart/250-.5,roofEnd=profile.roofEnd/250-.5;
 const models=useMemo(()=>{
  const body=loft([[-.49,.31,.27,top-.13],[-.46,.42,.2,top-.06],[-.38,.48,.19,top],[-.23,.47,.19,top+.01],[.1,.47,.19,top],[.33,.48,.19,top],[.44,.43,.2,top-.04],[.49,.32,.27,top-.11]]);
  const glass=loft([[front,.34,top-.01,top+.025],[roofStart,.355,top-.01,.93],[roofEnd,.345,top-.01,.93],[rear,.34,top-.01,top+.025]]);
  const roof=loft([[roofStart,.29,.91,.94],[roofStart+.025,.32,.93,.985],[roofEnd-.02,.31,.93,.985],[roofEnd,.285,.91,.94]]);
  return {body,glass,roof};
 },[top,front,rear,roofStart,roofEnd]);
 useEffect(()=>()=>{Object.values(models).forEach(g=>g.dispose());},[models]);
 return <group scale={[item.width,item.height,item.depth]}>
  <mesh geometry={models.body} castShadow receiveShadow><meshPhysicalMaterial color={item.color} metalness={.42} roughness={.23} clearcoat={1} clearcoatRoughness={.09}/></mesh>
  <mesh geometry={models.glass} castShadow><meshStandardMaterial color="#152b39" metalness={.48} roughness={.15}/></mesh>
  <mesh geometry={models.roof} castShadow><meshPhysicalMaterial color={item.color} metalness={.42} roughness={.22} clearcoat={1} clearcoatRoughness={.09}/></mesh>
  {!pickup&&!van&&<mesh position={[0,.986,(roofStart+roofEnd)/2]}><boxGeometry args={[.42,.008,Math.max(.025,roofEnd-roofStart-.035)]}/><meshStandardMaterial color="#172c38" metalness={.55} roughness={.12}/></mesh>}
  {[-1,1].flatMap(side=>[-.32,.32].map(z=><group key={`${side}-${z}`} position={[side*.425,.19,z]} rotation={[0,0,Math.PI/2]} scale={[1,1,item.height/item.depth]}>
   <mesh castShadow><cylinderGeometry args={[.18,.18,.15,24]}/><meshStandardMaterial color="#181b1d" roughness={.88}/></mesh>
   <mesh position={[0,-side*.079,0]}><cylinderGeometry args={[.115,.115,.012,24]}/><meshStandardMaterial color="#b3b9bc" metalness={.75} roughness={.25}/></mesh>
   <mesh position={[0,-side*.088,0]}><cylinderGeometry args={[.045,.045,.014,16]}/><meshStandardMaterial color="#4f585e" metalness={.55}/></mesh>
  </group>))}
  {[-1,1].map(side=><group key={side}>
   <mesh position={[side*.48,top+.11,front+.055]} scale={[.065,.065,.035]} castShadow><sphereGeometry args={[1,16,10]}/><meshStandardMaterial color={item.color} metalness={.4} roughness={.25}/></mesh>
   <mesh position={[side*.28,top-.09,-.465]} rotation={[0,side*-.20,0]}><boxGeometry args={[.19,.055,.025]}/><meshStandardMaterial color="#e9f4fa" metalness={.25} roughness={.2}/></mesh>
   <mesh position={[side*.28,top-.08,.465]} rotation={[0,side*.20,0]}><boxGeometry args={[.19,.045,.025]}/><meshStandardMaterial color="#b51e35" metalness={.2} roughness={.23}/></mesh>
   <mesh position={[side*.36,(top+.91)/2,roofStart+.01]} rotation={[0,0,side*.10]}><boxGeometry args={[.026,.91-top,.021]}/><meshStandardMaterial color={item.color} metalness={.3} roughness={.3}/></mesh>
   <mesh position={[side*.36,(top+.91)/2,roofEnd-.01]} rotation={[0,0,side*.10]}><boxGeometry args={[.026,.91-top,.021]}/><meshStandardMaterial color={item.color} metalness={.3} roughness={.3}/></mesh>
  </group>)}
  <mesh position={[0,top-.18,-.49]}><boxGeometry args={[.34,.07,.012]}/><meshStandardMaterial color="#242b30" metalness={.25} roughness={.4}/></mesh>
  {pickup&&<mesh position={[0,top+.009,.31]}><boxGeometry args={[.65,.018,.29]}/><meshStandardMaterial color="#333a3d" roughness={.85}/></mesh>}
 </group>;
}
