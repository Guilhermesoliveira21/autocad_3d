import { makeCatalog, type CatalogSpec } from './factory';

const specs: CatalogSpec[] = [
 ['scene-hatch','Carro hatch','decor',1.75,3.9,1.48,'Veículos'],
 ['scene-sedan','Carro sedan','decor',1.8,4.65,1.45,'Veículos'],
 ['scene-suv','SUV','decor',1.9,4.7,1.78,'Veículos'],
 ['scene-pickup','Picape','decor',2,5.3,1.85,'Veículos'],
 ['scene-compact','Carro compacto','decor',1.65,3.4,1.5,'Veículos'],
 ['scene-sport','Carro esportivo','decor',1.95,4.4,1.2,'Veículos'],
 ['scene-van','Van','decor',2,5.2,2.3,'Veículos'],
 ['scene-wagon','Perua','decor',1.82,4.8,1.55,'Veículos'],
 ['scene-moto','Motocicleta','decor',.8,2.1,1.2,'Veículos'],
 ['scene-bike','Bicicleta','decor',.6,1.8,1.1,'Veículos'],
 ['scene-grass','Grama natural','rug',3,3,.035,'Paisagismo'],
 ['scene-grass-dark','Grama esmeralda','rug',3,3,.035,'Paisagismo'],
 ['scene-tree-small','Árvore pequena','plant',1.5,1.5,2.5,'Paisagismo'],
 ['scene-tree-medium','Árvore média','plant',3,3,4.5,'Paisagismo'],
 ['scene-tree-large','Árvore grande','plant',5,5,7,'Paisagismo'],
 ['scene-palm','Palmeira','plant',2.2,2.2,4.5,'Paisagismo'],
 ['scene-palm-small','Palmeira baixa','plant',1.6,1.6,2,'Paisagismo'],
 ['scene-shrub','Arbusto','plant',.8,.8,.65,'Paisagismo'],
 ['scene-shrub-round','Buxinho','plant',.65,.65,.7,'Paisagismo'],
 ['scene-hedge','Cerca viva','plant',2,.55,1,'Paisagismo'],
 ['scene-hedge-tall','Cerca viva alta','plant',2,.7,1.8,'Paisagismo'],
 ['scene-flower','Canteiro de flores','plant',1.5,.6,.35,'Paisagismo'],
 ['scene-flower-pink','Flores rosas','plant',.7,.7,.45,'Paisagismo'],
 ['scene-agave','Agave','plant',.9,.9,.8,'Paisagismo'],
 ['scene-rock','Pedra decorativa','decor',.8,.65,.45,'Paisagismo'],
 ['scene-table-round','Mesa externa redonda','table',1.2,1.2,.75,'Móveis externos'],
 ['scene-table-rect','Mesa externa retangular','table',1.8,.9,.75,'Móveis externos'],
 ['scene-table-square','Mesa externa quadrada','table',.9,.9,.75,'Móveis externos'],
 ['scene-chair','Cadeira de jardim','chair',.55,.6,.85,'Móveis externos'],
 ['scene-chair-arm','Poltrona externa','chair',.75,.8,.85,'Móveis externos'],
 ['scene-bench','Banco de jardim','chair',1.5,.55,.85,'Móveis externos'],
 ['scene-bench-low','Banco sem encosto','chair',1.4,.45,.45,'Móveis externos'],
 ['scene-lounger','Espreguiçadeira','chair',.7,1.95,.55,'Móveis externos'],
 ['scene-umbrella','Ombrelone','decor',2.5,2.5,2.45,'Móveis externos'],
 ['scene-pergola','Pergolado','decor',3,3,2.6,'Móveis externos'],
 ['scene-pool','Piscina retangular','decor',3,6,.25,'Lazer'],
 ['scene-pool-round','Piscina circular','decor',3.5,3.5,.25,'Lazer'],
 ['scene-pool-small','Piscina compacta','decor',2.4,3.6,.25,'Lazer'],
 ['scene-spa','Spa quadrado','decor',2,2,.85,'Lazer'],
 ['scene-spa-round','Spa circular','decor',2,2,.85,'Lazer'],
 ['scene-grill','Churrasqueira','decor',.85,.65,2,'Lazer'],
 ['scene-grill-mobile','Churrasqueira móvel','decor',.65,.55,1.05,'Lazer'],
 ['scene-deck','Deck de madeira','rug',3,3,.12,'Lazer'],
 ['scene-shower','Chuveiro externo','decor',.8,.8,2.2,'Lazer'],
 ['scene-swing','Balanço de jardim','decor',1.8,1.2,2.1,'Lazer'],
 ['scene-gate','Portão de garagem','decor',3,.15,2,'Infraestrutura'],
 ['scene-gate-small','Portão de pedestres','decor',1,.15,2,'Infraestrutura'],
 ['scene-sidewalk','Calçada','rug',3,1.2,.08,'Infraestrutura'],
 ['scene-paver','Piso intertravado','rug',2,2,.08,'Infraestrutura'],
 ['scene-path','Pisante de jardim','rug',.6,.6,.06,'Infraestrutura'],
 ['scene-driveway','Faixas de garagem','rug',2.6,5,.06,'Infraestrutura'],
 ['scene-ramp','Rampa de acesso','decor',1.2,2,.2,'Infraestrutura'],
 ['scene-wall','Muro externo','decor',3,.18,2,'Infraestrutura'],
 ['scene-planter','Jardineira','plant',1.5,.5,.55,'Infraestrutura'],
 ['scene-parking','Demarcação de vaga','rug',2.5,5,.015,'Infraestrutura'],
];
export const scenariosCatalog = makeCatalog('Cenários',specs).map(item=>{
 const id=item.id;
 const green=item.kind==='plant'||id.includes('grass');
 const vehicle=item.subcategory==='Veículos';
 const vehicleColors:Record<string,string>={'scene-hatch':'#f3f4f2','scene-sedan':'#a7adb4','scene-suv':'#526475','scene-pickup':'#b7c1c5','scene-compact':'#cedbce','scene-sport':'#a62734','scene-van':'#e7e4d9','scene-wagon':'#859ba7'};
 const color=vehicle?(vehicleColors[id]??'#d5d9dc'):green?(id.includes('dark')?'#436f36':'#72994c'):id.includes('pool')||id.includes('spa')?'#61b5cc':id.includes('deck')||item.subcategory==='Móveis externos'?'#a88a64':'#b6b9b3';
 const material=vehicle?'Metal':green?'Natural':id.includes('pool')||id.includes('spa')?'Cerâmica':item.subcategory==='Móveis externos'||id.includes('deck')?'Madeira natural':'Concreto';
 return {...item,description:`${item.name} — elemento visual de cenário com dimensões editáveis.`,color,defaultColor:color,secondaryColor:vehicle?'#27343d':green?'#496d35':'#726b60',material,materials:[...new Set([material,...item.materials])],image2D:undefined,thumbnail:`procedural:scene:${id}`,model3D:`procedural:scene:${id}`,modelFormat:'procedural' as const};
});
