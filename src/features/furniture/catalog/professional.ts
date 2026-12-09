import type { FurnitureCategory, FurnitureKind, PlacementType } from '../../../types'
import { makeCatalog, type CatalogSpec } from './factory'

const slug = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
const variants = (prefix: string, names: readonly string[], kind: FurnitureKind, sizes: readonly [number, number, number][], subcategory: string, placement: PlacementType = 'floor'): CatalogSpec[] =>
  names.map((name, index) => [`pro-${prefix}-${slug(name)}`, name, kind, ...(sizes[index % sizes.length] ?? sizes[0]), subcategory, placement])
const catalog = (category: FurnitureCategory, specs: CatalogSpec[]) => makeCatalog(category, specs)

export const professionalCatalog = [
  ...catalog('Sala', [
    ...variants('sofa', ['Sofá Chesterfield', 'Sofá escandinavo', 'Sofá minimalista', 'Sofá curvo', 'Sofá modular', 'Sofá de couro', 'Sofá chaise esquerda', 'Sofá chaise direita'], 'sofa', [[2.25,.95,.82],[2.1,.88,.8],[2.35,.92,.78],[2.45,1.05,.83],[2.8,1,.82],[2.2,.96,.86],[2.65,1.55,.84]], 'Sofás'),
    ...variants('armchair', ['Poltrona clássica', 'Poltrona moderna', 'Poltrona giratória', 'Poltrona de leitura', 'Poltrona de madeira', 'Banco estofado'], 'chair', [[.82,.86,.96],[.76,.8,.84],[.85,.85,.88],[.8,.9,1.02],[.72,.78,.9],[1.2,.45,.48]], 'Poltronas'),
    ...variants('rack', ['Rack ripado', 'Rack com nichos', 'Painel com iluminação LED', 'Painel com armários integrados', 'Estante de TV'], 'storage', [[1.8,.42,.58],[2,.4,.62],[2.2,.1,1.65],[2.6,.42,2.1],[2.2,.38,1.8]], 'Racks'),
    ...variants('living-table', ['Mesa de centro oval', 'Mesa de centro quadrada', 'Mesa lateral orgânica', 'Lareira decorativa'], 'table', [[1.1,.62,.4],[.85,.85,.4],[.55,.45,.55],[1.2,.35,.72]], 'Mesas'),
  ]),
  ...catalog('Jantar', [
    ...variants('dining-table', ['Mesa redonda de quatro lugares', 'Mesa redonda de seis lugares', 'Mesa retangular de quatro lugares', 'Mesa retangular de seis lugares', 'Mesa retangular de oito lugares', 'Mesa retangular de dez lugares', 'Mesa de madeira maciça', 'Mesa de vidro', 'Mesa de mármore', 'Mesa industrial', 'Mesa com base central'], 'table', [[1.1,1.1,.76],[1.4,1.4,.76],[1.25,.8,.76],[1.65,.9,.76],[2.1,1,.76],[2.6,1.05,.76]], 'Mesas'),
    ...variants('dining-chair', ['Cadeira estofada premium', 'Cadeira de metal', 'Cadeira moderna', 'Cadeira clássica', 'Cadeira industrial', 'Cadeira escandinava', 'Cadeira com braços', 'Cadeira de palhinha', 'Cadeira giratória'], 'chair', [[.5,.56,.9],[.47,.52,.84],[.52,.55,.88]], 'Cadeiras'),
    ...variants('dining-extra', ['Buffet ripado', 'Cristaleira de vidro', 'Banco de jantar', 'Banco de canto alemão'], 'storage', [[1.6,.45,.82],[1,.42,1.9],[1.5,.48,.5],[1.8,1.2,.88]], 'Complementos'),
  ]),
  ...catalog('Cozinha', [
    ...variants('microwave', ['Micro-ondas compacto branco', 'Micro-ondas compacto preto', 'Micro-ondas de inox', 'Micro-ondas espelhado', 'Micro-ondas retrô', 'Micro-ondas de embutir', 'Micro-ondas com grill', 'Micro-ondas com painel digital', 'Micro-ondas com controles giratórios', 'Micro-ondas combinado com forno'], 'appliance', [[.45,.36,.28],[.5,.4,.3],[.54,.43,.32],[.6,.55,.46]], 'Micro-ondas', 'surface'),
    ...variants('fridge', ['Geladeira compacta', 'Geladeira de uma porta', 'Geladeira de quatro portas', 'Geladeira retrô', 'Geladeira com dispenser', 'Geladeira de embutir', 'Adega climatizada'], 'refrigerator', [[.55,.6,1.45],[.68,.68,1.75],[.98,.78,1.9],[.62,.68,1.55],[.92,.75,1.85],[.7,.7,1.78],[.6,.62,1.25]], 'Refrigeração'),
    ...variants('oven', ['Forno elétrico compacto', 'Forno duplo', 'Forno acabamento inox', 'Forno acabamento preto', 'Forno combinado'], 'appliance', [[.48,.45,.35],[.6,.58,1.05],[.6,.58,.6]], 'Fornos', 'surface'),
    ...variants('small-appliance', ['Cafeteira espresso', 'Torradeira', 'Sanduicheira', 'Chaleira elétrica', 'Panela elétrica', 'Máquina de gelo'], 'appliance', [[.28,.35,.38],[.3,.2,.22],[.3,.3,.16],[.22,.22,.3]], 'Eletroportáteis', 'surface'),
  ]),
  ...catalog('Banheiro', [
    ...variants('toilet', ['Vaso sanitário monobloco', 'Vaso sanitário compacto', 'Vaso sanitário quadrado', 'Vaso sanitário oval', 'Vaso sanitário alongado', 'Vaso com bidê integrado', 'Vaso sanitário inteligente', 'Vaso sanitário infantil', 'Bidê independente'], 'sanitary', [[.39,.65,.72],[.36,.58,.68],[.42,.64,.74],[.4,.67,.73],[.4,.75,.76],[.43,.7,.78],[.44,.72,.82],[.32,.52,.58]], 'Louças'),
    ...variants('basin', ['Cuba oval', 'Cuba retangular', 'Cuba de sobrepor', 'Cuba semiencaixe', 'Cuba esculpida em pedra', 'Cuba dupla', 'Lavatório suspenso', 'Lavatório com coluna'], 'sink', [[.52,.4,.18],[.6,.4,.16],[.55,.42,.18],[.65,.48,.2],[.9,.5,.16],[1.2,.5,.18]], 'Cubas', 'surface'),
    ...variants('bath-metal', ['Torneira baixa', 'Torneira alta', 'Torneira de parede', 'Misturador monocomando', 'Torneira em cascata', 'Ducha higiênica', 'Chuveiro de parede', 'Chuveiro de teto'], 'sink', [[.12,.22,.2],[.14,.28,.38],[.2,.25,.18]], 'Metais', 'surface'),
    ...variants('bath-extra', ['Banheira de imersão', 'Banheira de canto', 'Espelho orgânico', 'Nicho embutido', 'Toalheiro duplo'], 'decor', [[.8,1.65,.62],[1.35,1.35,.62],[.8,.06,1.1],[.6,.18,.35],[.65,.12,.18]], 'Acessórios'),
  ]),
  ...catalog('Lavanderia', [
    ...variants('washer', ['Máquina de lavar frontal premium', 'Lava e seca compacta', 'Secadora frontal', 'Máquinas empilhadas'], 'washer', [[.6,.64,.85],[.6,.62,.85],[.62,.65,.9],[.65,.68,1.75]], 'Lavagem'),
    ...variants('laundry', ['Tanque de louça', 'Tanque de inox', 'Tanque embutido', 'Armário para produtos de limpeza', 'Organizador de lavanderia'], 'cabinet', [[.6,.55,.9],[.6,.55,.88],[.8,.58,.9],[.7,.55,2.1],[.55,.4,1.4]], 'Serviço'),
  ]),
  ...catalog('Escritório', [
    ...variants('office-desk', ['Mesa em U', 'Mesa executiva', 'Mesa de reunião', 'Estação de trabalho', 'Mesa compartilhada', 'Balcão de recepção'], 'desk', [[2,1.6,.76],[1.8,.85,.76],[2.4,1.1,.76],[1.4,.7,.76],[2.8,1.2,.76],[2.2,.7,1.1]], 'Mesas'),
    ...variants('office-seat', ['Cadeira executiva', 'Cadeira de visitante'], 'chair', [[.68,.68,1.18],[.55,.58,.9]], 'Cadeiras'),
    ...variants('office-equipment', ['Computador all-in-one', 'Impressora multifuncional', 'Telefone corporativo', 'Quadro branco', 'Divisória corporativa'], 'electronics', [[.58,.2,.46],[.5,.45,.32],[.22,.24,.15],[1.5,.06,.9],[1.2,.08,1.6]], 'Equipamentos', 'surface'),
  ]),
  ...catalog('Decoração', [
    ...variants('plant', ['Costela-de-adão', 'Espada-de-são-jorge', 'Palmeira areca', 'Ficus lyrata', 'Samambaia', 'Cacto coluna', 'Conjunto de suculentas'], 'plant', [[.65,.65,1.25],[.42,.42,.9],[.8,.8,1.8],[.65,.65,1.65],[.7,.7,.65],[.4,.4,1.1],[.38,.28,.25]], 'Plantas'),
    ...variants('textile', ['Tapete felpudo', 'Tapete orgânico', 'Cortina blackout', 'Persiana horizontal', 'Persiana vertical', 'Persiana rolô'], 'curtain', [[1.8,.08,2.4],[2,.08,2.4],[1.6,.07,2.2]], 'Têxteis', 'wall'),
    ...variants('wall-art', ['Quadro abstrato', 'Quadro botânico', 'Quadro geométrico', 'Composição de dois quadros', 'Composição de três quadros'], 'decor', [[.8,.05,1],[.6,.05,.8],[.7,.05,.7],[1.2,.05,.7],[1.5,.05,.8]], 'Quadros', 'wall'),
  ]),
  ...catalog('Varanda', [
    ...variants('outdoor', ['Mesa de jardim redonda', 'Sofá externo modular', 'Espreguiçadeira reclinável', 'Pergolado', 'Bancada gourmet premium', 'Rede de descanso dupla', 'Jacuzzi compacta', 'Deck modular', 'Cerca decorativa'], 'decor', [[1.1,1.1,.75],[2.2,.9,.8],[.72,1.85,.55],[3,2.5,2.5],[2,.7,.92],[2.4,1.1,1.2],[2,2,.85],[1,1,.08],[1.8,.08,1.1]], 'Lazer'),
  ]),
]
