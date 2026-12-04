import { makeCatalog, type CatalogSpec } from './factory'

const items = [
  ['bed-single','Cama de solteiro','bed',.9,1.9,.58,'Camas'],['bed-double','Cama de casal','bed',1.38,1.88,.62,'Camas'],['bed-queen','Cama queen','bed',1.58,1.98,.65,'Camas'],['bed-king','Cama king','bed',1.93,2.03,.68,'Camas'],
  ['bed-box','Cama box','bed',1.38,1.88,.58,'Camas'],['bed-storage','Cama com baú','bed',1.58,1.98,.68,'Camas'],['bed-child','Cama infantil','bed',.8,1.6,.55,'Camas'],['bunk-bed','Beliche','bed',.9,1.9,1.7,'Camas'],['trundle-bed','Bicama','bed',.9,1.9,.68,'Camas'],['crib','Berço','bed',.75,1.35,1.05,'Camas'],
  ['headboard-upholstered','Cabeceira estofada','storage',1.6,.12,1.15,'Cabeceiras','wall'],['headboard-wood','Cabeceira de madeira','storage',1.6,.08,1.1,'Cabeceiras','wall'],['headboard-slatted','Cabeceira ripada','storage',2,.08,1.5,'Cabeceiras','wall'],
  ['wardrobe-2','Guarda-roupa de duas portas','wardrobe',1.1,.58,2.2,'Guarda-roupas'],['wardrobe-3','Guarda-roupa de três portas','wardrobe',1.5,.58,2.2,'Guarda-roupas'],['wardrobe-4','Guarda-roupa de quatro portas','wardrobe',1.8,.6,2.25,'Guarda-roupas'],['wardrobe','Guarda-roupa de seis portas','wardrobe',2.4,.6,2.3,'Guarda-roupas'],
  ['wardrobe-sliding','Guarda-roupa com portas de correr','wardrobe',2.2,.65,2.3,'Guarda-roupas'],['wardrobe-mirror','Guarda-roupa com espelho','wardrobe',2.2,.62,2.3,'Guarda-roupas'],['wardrobe-l','Guarda-roupa em L','wardrobe',2.2,1.5,2.35,'Guarda-roupas'],['wardrobe-planned','Guarda-roupa planejado','wardrobe',2.6,.62,2.4,'Planejados'],
  ['closet-open','Closet aberto','wardrobe',2.2,.55,2.3,'Closets'],['closet-closed','Closet fechado','wardrobe',2.4,.62,2.35,'Closets'],['nightstand','Criado-mudo','storage',.5,.4,.55,'Apoio'],['bedside-table','Mesa de cabeceira','table',.48,.4,.52,'Apoio'],
  ['dresser','Cômoda','storage',1.2,.5,.9,'Armazenamento'],['shoe-rack-bedroom','Sapateira','storage',.8,.35,1.05,'Armazenamento'],['vanity','Penteadeira','desk',1.1,.5,.78,'Apoio'],['full-mirror','Espelho de corpo inteiro','mirror',.65,.06,1.8,'Espelhos','wall'],
  ['bed-bench','Banco para os pés da cama','chair',1.2,.4,.48,'Apoio'],['chest','Baú','storage',1,.5,.55,'Armazenamento'],['desk-bedroom','Escrivaninha','desk',1.2,.55,.76,'Trabalho'],['shelf-bedroom','Prateleira','shelf',1,.25,.08,'Armazenamento','wall'],
  ['tv-bedroom','Televisão','tv',1.12,.08,.7,'TV','wall'],['tv-panel-bedroom','Painel de televisão','storage',1.6,.08,1.3,'TV','wall'],['table-lamp','Abajur','light',.3,.3,.52,'Iluminação','surface'],['ac-bedroom','Ar-condicionado','appliance',.85,.22,.3,'Climatização','wall'],
] as const satisfies readonly CatalogSpec[]

export const bedroomCatalog = makeCatalog('Quarto', items)
