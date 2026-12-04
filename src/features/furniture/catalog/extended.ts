import type { FurnitureCategory, FurnitureKind, PlacementType } from '../../../types'
import { makeCatalog, type CatalogSpec } from './factory'

const slug = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'')
const group = (prefix: string, names: readonly string[], kind: FurnitureKind, size: [number,number,number], subcategory: string, placement: PlacementType = 'floor'): CatalogSpec[] =>
  names.map(name => [`${prefix}-${slug(name)}`,name,kind,...size,subcategory,placement])
const catalog = (category: FurnitureCategory, specs: CatalogSpec[]) => makeCatalog(category, specs)

export const extendedCatalog = [
  ...catalog('Jantar', [
    ...group('dining',['Mesa de dois lugares','Mesa de seis lugares','Mesa de oito lugares','Mesa de dez lugares','Mesa oval','Mesa quadrada','Mesa retangular','Mesa extensível'],'table',[1.6,.9,.76],'Mesas'),
    ...group('dining',['Cadeira de madeira','Banco estofado','Canto alemão'],'chair',[.52,.55,.88],'Assentos'),
    ...group('dining',['Aparador','Buffet','Cristaleira','Adega','Carrinho de bebidas'],'storage',[1.35,.45,1.05],'Armazenamento'),
    ...group('dining',['Lustre','Pendente'],'light',[.55,.55,.6],'Iluminação','ceiling'),
    ...group('dining',['Centro de mesa'],'decor',[.35,.35,.28],'Decoração','surface'),
  ]),
  ...catalog('Banheiro', [
    ...group('bath',['Vaso sanitário convencional','Vaso sanitário com caixa acoplada','Vaso sanitário suspenso'],'sanitary',[.42,.68,.78],'Louças'),
    ...group('bath',['Gabinete de banheiro','Gabinete suspenso','Armário'],'cabinet',[.8,.48,.75],'Gabinetes'),
    ...group('bath',['Lavatório','Cuba redonda','Cuba quadrada','Cuba de apoio','Cuba de embutir','Bancada','Torneira'],'sink',[.62,.5,.22],'Cubas','surface'),
    ...group('bath',['Espelho redondo','Espelho retangular','Espelho com LED'],'mirror',[.7,.05,.9],'Espelhos','wall'),
    ...group('bath',['Box de vidro','Box de canto','Box de correr'],'mirror',[1.2,.08,1.9],'Box','floor'),
    ...group('bath',['Chuveiro','Ducha','Nicho embutido','Porta-toalhas','Porta-papel'],'decor',[.35,.18,.35],'Acessórios','wall'),
    ...group('bath',['Prateleiras'],'shelf',[.75,.22,.08],'Organização','wall'),
    ...group('bath',['Cesto de roupas'],'storage',[.45,.45,.65],'Organização'),
    ...group('bath',['Tapete de banheiro'],'rug',[.75,.5,.02],'Têxteis'),
  ]),
  ...catalog('Lavanderia', [
    ...group('laundry',['Máquina de lavar com abertura superior','Máquina de lavar com abertura frontal','Lava e seca','Secadora'],'washer',[.62,.65,.9],'Lavagem'),
    ...group('laundry',['Tanque simples','Tanque duplo','Bancada'],'sink',[1,.58,.9],'Tanques'),
    ...group('laundry',['Armário aéreo','Armário inferior','Armário multiuso'],'cabinet',[1,.5,1.1],'Armários'),
    ...group('laundry',['Cesto de roupas'],'storage',[.45,.45,.65],'Organização'),
    ...group('laundry',['Tábua de passar','Varal de chão'],'table',[1.25,.4,.85],'Serviço'),
    ...group('laundry',['Ferro de passar','Aspirador de pó','Robô aspirador','Aquecedor a gás'],'appliance',[.38,.38,.55],'Equipamentos'),
    ...group('laundry',['Varal de parede','Varal de teto','Prateleiras'],'shelf',[1.2,.35,.12],'Organização','wall'),
  ]),
  ...catalog('Varanda', [
    ...group('balcony',['Churrasqueira elétrica','Churrasqueira a carvão','Churrasqueira a gás'],'stove',[.8,.65,1.05],'Churrasqueiras'),
    ...group('balcony',['Bancada gourmet','Pia'],'sink',[1.5,.65,.92],'Gourmet'),
    ...group('balcony',['Frigobar','Adega','Cervejeira'],'refrigerator',[.58,.62,.9],'Bebidas'),
    ...group('balcony',['Mesa externa','Mesa bistrô'],'table',[1,.8,.76],'Mesas'),
    ...group('balcony',['Cadeiras externas','Poltrona externa','Banco de madeira','Espreguiçadeira','Banquetas'],'chair',[.72,.72,.86],'Assentos'),
    ...group('balcony',['Sofá externo'],'sofa',[1.8,.85,.8],'Assentos'),
    ...group('balcony',['Rede de descanso','Balanço suspenso','Ombrelone'],'decor',[1.6,.8,1.8],'Lazer'),
    ...group('balcony',['Jardim vertical'],'plant',[1.2,.2,1.8],'Jardim','wall'),
    ...group('balcony',['Vasos de plantas','Jardineira'],'plant',[.65,.65,.85],'Jardim'),
  ]),
  ...catalog('Escritório', [
    ...group('office',['Mesa em L','Mesa ajustável','Mesa gamer','Escrivaninha'],'desk',[1.5,.7,.76],'Mesas'),
    ...group('office',['Cadeira de escritório','Cadeira gamer'],'chair',[.65,.65,1.15],'Cadeiras'),
    ...group('office',['Monitor','Monitor ultrawide','Suporte de monitor','Computador desktop','Gabinete gamer','Notebook','Teclado','Mouse','Impressora'],'electronics',[.55,.24,.42],'Informática','surface'),
    ...group('office',['Gaveteiro'],'storage',[.45,.5,.65],'Armazenamento'),
    ...group('office',['Estante de livros','Prateleira'],'shelf',[1,.35,1.9],'Armazenamento'),
    ...group('office',['Painel de LED','Painel acústico'],'decor',[.8,.08,.6],'Painéis','wall'),
    ...group('office',['Luminária de mesa'],'light',[.28,.28,.5],'Iluminação','surface'),
  ]),
  ...catalog('Hall', [
    ...group('hall',['Sapateira','Aparador','Banco','Estante estreita'],'storage',[1,.38,.9],'Mobiliário'),
    ...group('hall',['Cabideiro','Porta-chaves','Painel ripado','Quadros'],'decor',[.7,.12,1.3],'Parede','wall'),
    ...group('hall',['Espelho'],'mirror',[.7,.05,1.6],'Espelhos','wall'),
    ...group('hall',['Tapete passadeira'],'rug',[.8,2.2,.02],'Tapetes'),
  ]),
  ...catalog('Decoração', [
    ...group('decor',['Quadros pequenos','Quadros médios','Quadros grandes','Conjunto de quadros','Relógios de parede','Porta-retratos','Molduras'],'decor',[.65,.06,.7],'Parede','wall'),
    ...group('decor',['Espelhos'],'mirror',[.8,.05,1.1],'Espelhos','wall'),
    ...group('decor',['Vasos decorativos','Esculturas','Livros','Objetos decorativos','Bandejas','Velas'],'decor',[.35,.35,.38],'Objetos','surface'),
    ...group('decor',['Plantas pequenas','Plantas médias','Plantas grandes'],'plant',[.55,.55,1.1],'Plantas'),
    ...group('decor',['Plantas suspensas'],'plant',[.45,.45,.75],'Plantas','ceiling'),
    ...group('decor',['Almofadas','Mantas'],'decor',[.55,.2,.18],'Têxteis','surface'),
    ...group('decor',['Tapetes redondos','Tapetes retangulares'],'rug',[1.6,2.1,.02],'Tapetes'),
    ...group('decor',['Cortinas','Persianas'],'curtain',[1.8,.08,2.3],'Têxteis','wall'),
    ...group('decor',['Nichos','Painéis ripados'],'shelf',[.8,.2,.8],'Parede','wall'),
    ...group('decor',['Biombos','Divisórias decorativas'],'decor',[1.5,.12,1.8],'Divisórias'),
  ]),
  ...catalog('Iluminação', [
    ...group('light',['Lustre moderno','Lustre clássico','Pendente individual','Pendente triplo','Plafon quadrado','Plafon redondo','Spot embutido','Spot direcionável','Trilho eletrificado'],'light',[.55,.55,.35],'Teto','ceiling'),
    ...group('light',['Luminária de chão'],'light',[.42,.42,1.65],'Piso'),
    ...group('light',['Luminária de mesa','Abajur'],'light',[.3,.3,.52],'Mesa','surface'),
    ...group('light',['Arandela','Fita de LED','Perfil de LED'],'light',[.8,.08,.12],'Parede','wall'),
  ]),
  ...catalog('Equipamentos', [
    ...group('equipment',['Ar-condicionado split','Interfone','Fechadura digital','Roteador'],'electronics',[.55,.2,.3],'Parede','wall'),
    ...group('equipment',['Ar-condicionado portátil','Ventilador de coluna','Aquecedor','Bebedouro','Purificador de ar','Umidificador'],'appliance',[.45,.45,.8],'Piso'),
    ...group('equipment',['Ventilador de teto'],'appliance',[1.1,1.1,.35],'Teto','ceiling'),
  ]),
]
