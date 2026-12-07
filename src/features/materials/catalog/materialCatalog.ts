import type { CustomMaterial, MaterialCategory, PBRSettings, TextureTransform } from '../../../types'

export const MATERIAL_CATEGORIES: Array<'Todos'|MaterialCategory> = ['Todos','Porcelanatos','Cerâmicas','Pisos vinílicos','Pisos laminados','Madeiras','MDF','Mármore','Granito','Quartzo','Pedras naturais','Tintas','Papel de parede','Revestimentos','Concreto','Cimento queimado','Vidros','Metais','Tecidos','Couro','Materiais personalizados']

export const DEFAULT_PBR: PBRSettings={roughness:.62,metalness:0,normalScale:1,bumpScale:0,opacity:1,transmission:0,clearcoat:0,clearcoatRoughness:.2,ior:1.5,emissiveColor:'#000000',emissiveIntensity:0,aoIntensity:1}
export const DEFAULT_TRANSFORM: TextureTransform={repeatX:1,repeatY:1,rotation:0,flipX:false,flipY:false,brightness:1,contrast:1,saturation:1,cropX:0,cropY:0,cropWidth:1,cropHeight:1}

const builtIn=(id:string,name:string,category:MaterialCategory,color:string,finish:string,width:number,length:number,pbr:Partial<PBRSettings>={}):CustomMaterial=>({id,name,category,brand:'',manufacturer:'',model:'',color,finish,width,length,thickness:.009,pricePerSquareMeter:0,pricePerUnit:0,areaPerBox:0,storeName:'',productUrl:'',description:'Material base editável da biblioteca local.',notes:'',groutWidth:.002,groutColor:'#d7d2c8',textureAssetId:null,thumbnailAssetId:null,pbr:{...DEFAULT_PBR,...pbr},transform:{...DEFAULT_TRANSFORM,repeatX:1/width,repeatY:1/length},favorite:false,builtIn:true,createdAt:'',updatedAt:''})

export const BUILT_IN_MATERIALS:CustomMaterial[]=[
  builtIn('mat-porcelain-white','Porcelanato branco acetinado','Porcelanatos','#eeeae1','Acetinado',.9,.9,{roughness:.48,clearcoat:.12}),
  builtIn('mat-porcelain-gray','Porcelanato cinza fosco','Porcelanatos','#aaa9a4','Fosco',.8,.8,{roughness:.82}),
  builtIn('mat-ceramic-beige','Cerâmica bege','Cerâmicas','#c9b89c','Acetinado',.45,.45),
  builtIn('mat-vinyl-oak','Piso vinílico carvalho','Pisos vinílicos','#a77a4e','Madeirado',.18,1.22,{roughness:.74}),
  builtIn('mat-laminate-light','Laminado amadeirado claro','Pisos laminados','#bd9569','Madeirado',.2,1.35,{roughness:.68}),
  builtIn('mat-wood-freijo','Freijó natural','Madeiras','#a8784d','Natural',.2,1.2,{roughness:.7}),
  builtIn('mat-mdf-white','MDF branco','MDF','#f2f0e9','Fosco',1.85,2.75,{roughness:.72}),
  builtIn('mat-mdf-graphite','MDF grafite','MDF','#3f4443','Fosco',1.85,2.75,{roughness:.76}),
  builtIn('mat-mdf-olive','MDF verde oliva','MDF','#687057','Acetinado',1.85,2.75,{roughness:.6}),
  builtIn('mat-marble-carrara','Mármore Carrara','Mármore','#e8e6df','Polido',1.8,2.8,{roughness:.25,clearcoat:.55}),
  builtIn('mat-granite-black','Granito preto','Granito','#292b2a','Polido',1.8,2.8,{roughness:.3,clearcoat:.42}),
  builtIn('mat-quartz-white','Quartzo branco','Quartzo','#f0efea','Polido',1.4,3.0,{roughness:.22,clearcoat:.5}),
  builtIn('mat-paint-white','Tinta branca fosca','Tintas','#f4f3ed','Fosco',1,1,{roughness:.92}),
  builtIn('mat-paint-sage','Tinta verde sálvia','Tintas','#9da797','Acetinado',1,1,{roughness:.7}),
  builtIn('mat-concrete','Concreto aparente','Concreto','#858783','Natural',1,1,{roughness:.95}),
  builtIn('mat-burnt-cement','Cimento queimado','Cimento queimado','#777a78','Fosco',1,1,{roughness:.88}),
  builtIn('mat-glass-clear','Vidro transparente','Vidros','#c4e4e7','Transparente',1,1,{roughness:.08,opacity:.35,transmission:.9,ior:1.52}),
  builtIn('mat-metal-steel','Aço inoxidável','Metais','#aeb5b4','Escovado',1,1,{roughness:.3,metalness:.92}),
  builtIn('mat-fabric-linen','Linho bege','Tecidos','#b9aa94','Têxtil',1.4,1,{roughness:.96}),
  builtIn('mat-leather-brown','Couro marrom','Couro','#6e4630','Natural',1,1,{roughness:.58,clearcoat:.08}),
]

export const createMaterialDraft=():CustomMaterial=>{const timestamp=new Date().toISOString();return{id:crypto.randomUUID(),name:'Novo material',category:'Materiais personalizados',brand:'',manufacturer:'',model:'',color:'#c9c5bb',finish:'Fosco',width:.6,length:.6,thickness:.009,pricePerSquareMeter:0,pricePerUnit:0,areaPerBox:0,storeName:'',productUrl:'',description:'',notes:'',groutWidth:.002,groutColor:'#d8d2c7',textureAssetId:null,thumbnailAssetId:null,pbr:{...DEFAULT_PBR},transform:{...DEFAULT_TRANSFORM},favorite:false,builtIn:false,createdAt:timestamp,updatedAt:timestamp}}
