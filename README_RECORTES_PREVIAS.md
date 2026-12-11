# ArqPlan — Recortes ortogonais e construção vertical visual

## Instalação
Faça backup do projeto e exporte o JSON dos projetos existentes. Substitua a pasta src pelos arquivos deste pacote mantendo sua pasta public e suas configurações locais. Não há dependências novas. Execute `npm ci` se necessário, `npm run build`, `npm run test` e `npm run dev`.

## Recortar um cômodo
1. No 2D, selecione um cômodo em camada desbloqueada.
2. No menu Modificar escolha Recortar cômodo (ou em Propriedades, Contorno do cômodo > Recortar área).
3. Arraste um retângulo sobre a área que será removida. Para cortar um canto, arraste até além das duas bordas. Ative a grade se desejar alinhamento.
4. Solte o mouse para confirmar. Escape cancela. Ctrl+Z desfaz; nas propriedades há também Remover último recorte e Restaurar retângulo.
5. A área, o perímetro, o piso, as vistas de documentação e os quantitativos respeitam recortes. Os recortes são armazenados em coordenadas relativas ao retângulo base (escalam com largura/comprimento). Os projetos antigos sem recortes continuam retangulares.

## Pavimentos, escadas e lajes
Abra Construção > Pavimentos, escadas e lajes. Há três abas, com diagramas de pavimentos, catálogo visual, prévia isométrica/2D/lateral de escadas e prévia de lajes. Os desenhos da escada usam o mesmo motor de degraus do editor. Crie um nível de destino acima da origem antes de salvar. Ao criar um novo nível a aba Escadas abre automaticamente. Use Posicionar na planta para posicionar com o mouse. A laje pode herdar a geometria de um cômodo (inclusive recortes); a opção Ajustar ao contorno (retângulo) restaura a caixa envolvente. Os vãos automáticos de escada são retangulares e descontados no 3D e nos relatórios.

## Escopo e limitações
- Primeira versão ortogonal: não há polígono diagonal livre, união/divisão de cômodos nem edição individual de vértices.
- Recortar o piso/ambiente não corta ou cria paredes automaticamente. Cômodos recortados não possuem o arraste pelas bordas original; altere suas dimensões e posição no painel. Movimentação e colisões existentes ainda usam caixas envolventes em alguns fluxos; revise os móveis e paredes vinculados após um recorte.
- Lajes herdam recortes de um ambiente; não há editor livre de lajes. A prévia é SVG geométrico, não um visualizador 3D navegável. A escada caracol permanece esquemática, sem corrimãos e guarda-corpos ou validação estrutural.
- A documentação técnica é conceitual; não certifica segurança ou conformidade de obra.
- 11 testes isolados de geometria executados com Node/assert. Testes de Vitest incluídos. Transpilação sintática de todos os TS/TSX e tipagem estrita isolada dos módulos geométricos verificadas. O build completo e os testes de navegador não foram executados com sucesso: faltam dependências locais de Vite, React e Node no ambiente.
