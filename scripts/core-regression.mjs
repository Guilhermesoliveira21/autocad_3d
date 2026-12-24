import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
// Source modules use Vite-style extensionless local imports.
registerHooks({resolve(specifier,context,next){
  try{return next(specifier,context)}
  catch(error){if(error.code==='ERR_MODULE_NOT_FOUND'&&specifier.startsWith('.')&&!specifier.endsWith('.ts'))return next(specifier+'.ts',context);throw error}
}})
const {layoutModules,layoutIssues,layoutBounds}=await import('../src/features/custom-furniture/utils/layoutEngine.ts')
const {cabinetParts}=await import('../src/features/custom-furniture/utils/cabinetParts.ts')
const {readParts,partIssues,newPart,overlappingParts}=await import('../src/features/custom-furniture/utils/freeParts.ts')
const {cabinetInterior,defaultShelves,shelfIssues}=await import('../src/features/custom-furniture/utils/interiorLayout.ts')
const {partsCsv}=await import('../src/features/custom-furniture/utils/partExport.ts')
const {abortIfRequested,ImportExchangeError}=await import('../src/features/import-export/domain/errors.ts')
const base={definitionId:'planned-base-cabinet',name:'Armário',width:1.2,height:.9,depth:.6,elevation:0,doors:2,drawers:2,shelves:2,dividers:1,modules:2,panelThickness:.018,material:'MDF branco',color:'#eeeeee',doorColor:'#eeeeee',handleType:'Barra',doorOpen:0,drawerOpen:0}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`)
test('móvel individual preserva posição e configuração',()=>{const [m]=layoutModules(base);assert.equal(m.x,0);assert.equal(m.y,0);assert.equal(m.config.width,base.width)})
test('cozinha linear com três módulos não se sobrepõe',()=>{const c={...base,placementLayout:{shape:'I',main:3,left:2,right:2}};assert.equal(layoutModules(c).length,3);assert.deepEqual(layoutIssues(c),[])})
test('L e U com orientação interna e sem sobreposição',()=>{for(const shape of ['L','U']){const c={...base,placementLayout:{shape,main:3,left:2,right:2}};const m=layoutModules(c);assert.equal(m.length,shape==='L'?5:7);assert.equal(m.find(p=>p.key==='left-0').rotation,270);if(shape==='U')assert.equal(m.find(p=>p.key==='right-0').rotation,90);assert.deepEqual(layoutIssues(c),[])}})
test('módulos de larguras e alturas distintas compartilham as bordas',()=>{const c={...base,placementLayout:{shape:'U',main:3,left:2,right:1,overrides:{'main-0':{width:.5},'main-1':{width:.8,height:2.1,doors:0,drawers:3},'left-0':{width:.7}}}};const m=layoutModules(c);near(layoutBounds(m[0]).right,layoutBounds(m[1]).left);assert.equal(m[1].config.height,2.1);assert.equal(m[1].config.drawers,3);assert.deepEqual(layoutIssues(c),[])})
test('detecta U impossível com lados sobrepostos',()=>{assert.ok(layoutIssues({...base,width:.4,placementLayout:{shape:'U',main:1,left:2,right:2}}).length)})
test('customização livre mantém dimensões próprias',()=>{const c={...base,freeParts:[],placementLayout:{shape:'I',main:2,left:0,right:0,overrides:{'main-0':{width:.2}}}};assert.equal(layoutModules(c)[0].config.width,base.width)})
test('estrutura convertida tem peças válidas e sem interseções volumétricas',()=>{const p=cabinetParts(base);assert.ok(p.length>=10);assert.deepEqual(partIssues({...base,freeParts:p}),[]);assert.deepEqual(overlappingParts(p),[]);assert.equal(p.filter(q=>q.kind==='door').length,2);assert.equal(p.filter(q=>q.kind==='drawer').length,2)})
test('armário aéreo convertido não tem rodapé',()=>{const p=cabinetParts({...base,definitionId:'planned-wall-cabinet',height:.72,drawers:0});assert.ok(!p.some(q=>q.id==='plinth'))})
test('gaveteiro comporta todas as frentes',()=>{const c={...base,doors:0,drawers:3};const p=cabinetParts(c);assert.equal(p.filter(q=>q.kind==='drawer').length,3);assert.deepEqual(partIssues({...c,freeParts:p}),[])})
test('prateleiras personalizadas mantêm a altura na conversão',()=>{const c={...base,drawers:0,interiorShelves:[{id:'custom',bay:0,height:.2}]};const p=cabinetParts(c).find(p=>p.id==='shelf-custom');const g=cabinetInterior(c);near(p.y,g.plinth+g.bottom+.2)})
test('serialização de peças e deduplicação',()=>{const parts=cabinetParts(base);assert.deepEqual(readParts(JSON.stringify(parts)),parts);assert.equal(readParts(JSON.stringify([parts[0],parts[0]])).length,1);assert.equal(readParts('bad'),undefined)})
test('validação do envelope e sobreposição de peças',()=>{const p=newPart(base,'shelf');assert.equal(partIssues({...base,freeParts:[p]}).length,0);assert.equal(partIssues({...base,freeParts:[{...p,x:2}]}).length,1);assert.equal(overlappingParts([p,{...p,id:'2'}]).length,1)})
test('modo automático antigo mantém distribuição',()=>{const p=defaultShelves(base);assert.equal(p.length,4);assert.deepEqual(shelfIssues({...base,interiorShelves:p}),[])})
test('CSV usa dimensões em milímetros e protege fórmulas',()=>{const p={...newPart(base,'shelf'),name:'=1+1',width:.5};const csv=partsCsv({...base,freeParts:[p]});assert.ok(csv.includes('"\'=1+1"'));assert.ok(csv.includes('"500"'));assert.ok(csv.includes('Largura (mm)'))})
test('cancelamento de importação usa erro de domínio',()=>{const controller=new AbortController();abortIfRequested(controller.signal);controller.abort();assert.throws(()=>abortIfRequested(controller.signal),err=>err instanceof ImportExchangeError&&err.code==='IMPORT_CANCELLED')})
