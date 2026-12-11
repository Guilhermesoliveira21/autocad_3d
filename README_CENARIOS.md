# ArqPlan — Cenários e paisagismo

- Biblioteca > Cenários: 55 definições (10 veículos, 15 paisagismo, 10 móveis externos, 10 lazer, 10 infraestrutura).
- Filtre pela subcategoria. Arraste o objeto até a planta (inclusive fora de cômodos) ou clique Adicionar. Se um terreno estiver selecionado, o botão usa seu ponto de referência.
- Altere largura, profundidade, altura, cor e rotação pelas propriedades. A grama é uma superfície retangular redimensionável, desenhada atrás dos demais objetos; não é um pincel poligonal. Piscinas, rampas e elementos externos são representações visuais, sem escavação ou cálculos técnicos.
- Miniaturas, 2D, 3D individual, vista geral e exportação humanizada usam geometria procedural local. Não são modelos fotorrealistas; alguns itens compartilham geometria-base com dimensões e cores diferentes. Documentação de layout mantém as representações esquemáticas existentes.
- Preserva os arquivos e configurações do ZIP de origem (inclusive checkbox de cotas). Nenhuma dependência adicionada. A pasta public existente deve permanecer no projeto.

## Validação
Transpilação sintática de 169 arquivos TS/TSX com TypeScript 5.8.3 e verificação isolada de registro e geometria de todos os 55 itens via Node/assert. Inclui teste Vitest para execução local. Build completo tentou executar, mas falhou por ausência de tipos vite/client e node no ambiente; navegador e fluxo de arrastar/soltar não foram testados. No projeto com dependências instaladas execute `npm run build`, `npm run test`, `npm run dev`.
