# Regras de negócio

## Contrato existente

- Geometria do projeto usa metros; edição/CSV de peças converte para milímetros.
- Projeto importado recebe novo identificador no store; não substitui o original.
- Coleções opcionais ausentes em versões antigas recebem arrays vazios. Campos adicionais de entidades são preservados pelo schema permissivo.
- Campos geométricos cobertos pelo schema precisam ser finitos; dimensões precisam ser positivas.
- IDs devem ser únicos dentro de cada coleção validada.
- Cotas exigem início/fim; trajetos elétricos exigem pelo menos dois pontos e elevação finita; aberturas exigem parede, tipo e dimensões básicas.
- Pavimento ativo deve existir; níveis precisam de elevação/altura válidas. Geometria de pavimentos inativos deve ser validada antes da prévia de importação.
- Áreas do projeto não são coleções independentes por pavimento.
- Histórico de edição e importação deve ser preservado; não mudar unidades internas sem migração explícita.

## Critérios de aceite da correção

Projeto legado sem coleções opcionais é recuperado sem mutação da entrada. Coleção com null/objeto é rejeitada. Geometrias incompletas cobertas são recusadas. Projeto válido de dois pavimentos continua importável. TypeScript, testes e build passam sem novas dependências.

## Limites comerciais

CSV de peças não certifica fabricação; orçamento depende de valores cadastrados e estimativas explícitas. Não há cálculo estrutural certificado. Login é demonstrativo, e não cria uma conta de servidor. Cobrança, colaboração, IA e nuvem não estão implementadas.

## TRIM, ORTHO e OFFSET
- TRIM utiliza interseções e intervalo selecionado; recortes internos dividem paredes. Vínculos removidos ou camadas bloqueadas impedem a ação; vínculos preservados são remapeados. Sem cruzamento, a exclusão exige opção explícita.
- ORTHO preserva a direção cardinal inclusive com OSNAP; Shift inverte temporariamente, Alt libera.
- OFFSET mantém origem por padrão; distância fixa ou passagem por ponto, múltiplas cópias, escolha de camada, rejeição de duplicatas/sobreposição e origem vinculada quando solicitada exclusão.
- Operações de parede sincronizam cômodos e registram histórico. Ver `README_CAD_PRO.md`.

## Retificação durante movimento ORTHO
- ORTHO ON + modo conectado: paredes cardinais originalmente conectadas mantêm seu eixo durante arraste do corpo, extremidades, teclado e edições de comprimento/coordenadas. Os segmentos alinhados e as divisórias em T acompanham as mudanças sem distorcer o esquadro.
- Movimentos incompatíveis com dimensões mínimas, inversão involuntária, junções em T, aberturas ou camadas bloqueadas são recusados atomicamente. Ao mudar ON/OFF no meio de um gesto a prévia é recomputada a partir da geometria de origem.
- OFF, ou desativação temporária por modificador em arraste, conserva o comportamento livre. Não realinha automaticamente paredes já diagonais e respeita a configuração de modo conectado.
