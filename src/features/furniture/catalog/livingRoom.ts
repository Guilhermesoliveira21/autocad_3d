import { makeCatalog, type CatalogSpec } from './factory'

const items = [
  ['sofa-2','Sofá de dois lugares','sofa',1.65,.88,.82,'Sofás'],['sofa-3','Sofá de três lugares','sofa',2.2,.9,.85,'Sofás'],['sofa-4','Sofá de quatro lugares','sofa',2.8,.95,.86,'Sofás'],
  ['sofa-retractable','Sofá retrátil','sofa',2.3,1.1,.95,'Sofás'],['sofa-recliner','Sofá reclinável','sofa',2.2,1,.98,'Sofás'],['sofa-l','Sofá em L','sofa',2.7,1.8,.86,'Sofás'],
  ['sofa-u','Sofá em U','sofa',3.2,2.1,.88,'Sofás'],['sofa-chaise','Sofá com chaise','sofa',2.55,1.55,.86,'Sofás'],['sofa-bed','Sofá-cama','sofa',2.05,.95,.84,'Sofás'],
  ['armchair','Poltrona','sofa',.82,.82,.88,'Poltronas'],['armchair-recliner','Poltrona reclinável','sofa',.92,1,.98,'Poltronas'],['pouf-round','Puff redondo','chair',.55,.55,.42,'Poltronas'],['pouf-square','Puff quadrado','chair',.55,.55,.42,'Poltronas'],
  ['rack-floating','Rack suspenso','storage',1.8,.38,.4,'Racks','wall'],['tv-rack','Rack com pés','storage',1.8,.42,.55,'Racks'],['rack-drawers','Rack com gavetas','storage',2,.45,.58,'Racks'],['rack-doors','Rack com portas','storage',2,.45,.62,'Racks'],
  ['tv-panel','Painel de TV','storage',1.8,.08,1.5,'TV','wall'],['tv-panel-slatted','Painel ripado para TV','storage',2.2,.1,1.8,'TV','wall'],['home-theater','Home theater','electronics',1.3,.35,.22,'Áudio'],
  ['bookcase-living','Estante','shelf',1.2,.35,2,'Armazenamento'],['sideboard-living','Aparador','storage',1.5,.4,.82,'Armazenamento'],
  ['coffee-table-round','Mesa de centro redonda','table',.9,.9,.42,'Mesas'],['coffee-table','Mesa de centro retangular','table',1.1,.6,.42,'Mesas'],['side-table','Mesa lateral','table',.5,.5,.55,'Mesas'],
  ['tv-32','Televisão de 32 polegadas','tv',.73,.08,.46,'TV','wall'],['tv-43','Televisão de 43 polegadas','tv',.97,.08,.61,'TV','wall'],['tv-50','Televisão de 50 polegadas','tv',1.12,.08,.7,'TV','wall'],
  ['tv-55','Televisão de 55 polegadas','tv',1.23,.08,.77,'TV','wall'],['tv-65','Televisão de 65 polegadas','tv',1.45,.08,.9,'TV','wall'],['tv-75','Televisão de 75 polegadas','tv',1.67,.09,1.03,'TV','wall'],
  ['soundbar','Soundbar','electronics',.9,.11,.08,'Áudio','surface'],['speaker','Caixa de som','electronics',.24,.24,.45,'Áudio'],['rug','Tapete','rug',1.6,2.3,.02,'Têxteis'],
  ['curtain-living','Cortina','curtain',2.2,.08,2.4,'Têxteis','wall'],['floor-lamp','Luminária de chão','light',.42,.42,1.65,'Iluminação'],['fan-column','Ventilador','appliance',.45,.45,1.25,'Climatização'],['ac-living','Ar-condicionado','appliance',.9,.22,.3,'Climatização','wall'],
] as const satisfies readonly CatalogSpec[]

export const livingRoomCatalog = makeCatalog('Sala', items)
