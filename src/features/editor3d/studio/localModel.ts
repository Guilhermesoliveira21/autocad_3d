import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Mesh, Texture } from 'three';
import { putMaterialAsset } from '../../materials/services/materialAssets';
import { getModelDimensions } from '../../furniture/utils/normalizeModel';

export const LOCAL_MODEL_DEFINITION = 'local-model-imported';
export type ImportedModel = { name:string; assetId:string; width:number; height:number; depth:number };

/** Only self-contained assets: no remote fetches or external sidecar dependencies. */
export function validateEmbeddedModel(data: ArrayBuffer, isGlb: boolean) {
  let json: unknown;
  if(isGlb){
    if(data.byteLength<20) throw new Error('GLB inválido.');
    const view=new DataView(data);
    if(view.getUint32(0,true)!==0x46546c67 || view.getUint32(4,true)!==2 || view.getUint32(8,true)!==data.byteLength || view.getUint32(16,true)!==0x4e4f534a) throw new Error('Use um GLB versão 2 válido.');
    const size=view.getUint32(12,true);
    if(size>data.byteLength-20) throw new Error('GLB incompleto.');
    json=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,size)));
  } else json=JSON.parse(new TextDecoder().decode(data));
  if(!json || typeof json!=='object') throw new Error('Modelo glTF inválido.');
  const doc=json as {asset?:{version?:string}; buffers?:{uri?:string}[]; images?:{uri?:string}[]; extensionsRequired?:string[]};
  if(doc.extensionsRequired?.some(name=>['KHR_draco_mesh_compression','EXT_meshopt_compression','KHR_texture_basisu'].includes(name))) throw new Error('Exporte uma versão sem Draco, Meshopt ou KTX2 para importar localmente.');
  if(doc.asset?.version!=='2.0') throw new Error('Use glTF 2.0.');
  for(const resource of [...(doc.buffers??[]),...(doc.images??[])]) {
    if(resource.uri && !resource.uri.startsWith('data:')) throw new Error('O modelo contém arquivos externos. Exporte como GLB autocontido ou glTF com recursos incorporados.');
  }
}
export async function importLocalModel(file:File):Promise<ImportedModel>{
  const isGlb=/\.glb$/i.test(file.name);
  if(!isGlb&&!/\.gltf$/i.test(file.name)) throw new Error('Selecione GLB ou glTF.');
  if(file.size>50*1024*1024) throw new Error('O arquivo deve ter até 50 MB.');
  const buffer=await file.arrayBuffer();
  validateEmbeddedModel(buffer,isGlb);
  const gltf=await new GLTFLoader().parseAsync(buffer,'');
  try {
    const size=getModelDimensions(gltf.scene);
    if(!size || Math.max(size.width,size.height,size.depth)<=0 || Math.max(size.width,size.height,size.depth)>1000) throw new Error('Dimensões inválidas. Exporte o modelo em metros.');
    const asset=await putMaterialAsset(new Blob([buffer],{type:isGlb?'model/gltf-binary':'model/gltf+json'}),file.name);
    return {name:file.name.replace(/\.(glb|gltf)$/i,'').slice(0,100),assetId:asset.id,width:Math.max(.01,size.width),height:Math.max(.01,size.height),depth:Math.max(.01,size.depth)};
  } finally {
    const geometries=new Set<import('three').BufferGeometry>();
    const materials=new Set<import('three').Material>();
    const textures=new Set<Texture>();
    gltf.scene.traverse(node=>{if(node instanceof Mesh){geometries.add(node.geometry);for(const material of Array.isArray(node.material)?node.material:[node.material]){materials.add(material);for(const value of Object.values(material)){if(value instanceof Texture)textures.add(value);}}}});
    geometries.forEach(g=>g.dispose()); materials.forEach(m=>m.dispose()); textures.forEach(t=>t.dispose());
  }
}
