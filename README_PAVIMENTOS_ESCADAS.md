# ArqPlan Studio — Construção vertical (beta)

Atualização baseada no arquivo `Nova pasta(1).zip`. O código original e as dependências declaradas foram preservados, com alterações pontuais para integrar pavimentos, escadas e lajes. Nenhuma dependência nova.

## Instalação

1. Faça uma cópia do seu projeto e exporte os projetos importantes pelo botão **Backup JSON**.
2. Extraia este ZIP sobre a raiz do projeto atual. Preserve `public/`, modelos 3D e configurações locais que não vieram no arquivo original. Não substitua o seu `.env`.
3. Caso necessário, instale as dependências do projeto usando `npm ci`.
4. Rode `npm run build`, `npm run test` e `npm run dev`.

## Primeiro projeto de dois andares

1. Abra um projeto existente no 2D. Clique em **Pavimentos** na barra superior. Projetos anteriores aparecem automaticamente como Térreo, nível 0,00 m.
2. Crie o 1º andar, por exemplo, elevação 2,80 m. Escolha começar vazio ou copiar a geometria do andar atual. A duplicação remapeia os identificadores e referências de paredes, móveis, vãos, circuitos e documentação. Lajes e escadas não são copiadas, pois conectam níveis específicos.
3. Use o seletor de pavimento na barra para alternar. O botão **Inferior** mostra as paredes do nível abaixo como referência visual, sem permitir edição dessas paredes.
4. No painel, aba/coluna Escadas, escolha origem Térreo e destino 1º andar, tipo, largura, profundidade do piso e quantidade de espelhos. O botão Calcular degraus fornece uma estimativa de geometria (relação 2e+p = 0,63 m). Escolha rotação e cor. Salve pelas coordenadas ou clique em **Posicionar na planta** para indicar a origem no 2D. Esc cancela o posicionamento.
5. Na coluna Lajes, escolha o pavimento de destino, dimensões, espessura e cor. Ajustar ao contorno usa o retângulo envolvente dos ambientes/paredes, não um contorno poligonal exato. Posicione no 2D ou salve por coordenadas. O vão automático desconta uma abertura retangular aproximada que envolve a escada no pavimento de destino. O recorte também aparece nos pisos retangulares em 3D.
6. Abra o 3D. A vista tradicional edita o andar ativo e mostra escadas e lajes desse andar. Clique em **Edifício 3D** para ver a composição de todos os níveis, em uma visualização simplificada e somente de leitura. Clique novamente para voltar à edição do pavimento.
7. Abra Documentação: plantas e relatórios usam o pavimento ativo. Cortes e fachadas mostram todos os pavimentos cadastrados; lajes e escadas aparecem nos cortes quando interceptadas pelo plano. A paginação vetorial de pisos e os quantitativos descontam os vãos. A exportação humanizada original continua disponível como exportação do pavimento ativo, sem integração completa dos novos elementos.

## Dados e compatibilidade

- O novo campo opcional `Project.vertical` guarda os níveis, escadas e lajes. Os arrays geométricos originais de `Project` continuam representando o pavimento ativo, permitindo reaproveitar o CAD e a seleção existentes. O conteúdo dos outros níveis é armazenado no próprio projeto.
- A alternância de nível salva o conteúdo atual e carrega o conteúdo do destino. O histórico é reiniciado ao alternar; operações de criação, edição, exclusão e posicionamento usam o histórico existente. Excluir um pavimento exclui suas escadas vinculadas e lajes após confirmação.
- Backup JSON e persistência local incluem o edifício inteiro. Faça backups antes de testar. O importador verifica a estrutura vertical básica. O template continua limitado ao pavimento ativo (sem escadas/lajes), com aviso ao usuário; não é substituto do Backup JSON.
- Altura do nível é referência para o próximo pavimento, não altera automaticamente a altura das paredes. Ajuste o pé-direito das paredes conforme a espessura da laje e o projeto.

## Escopo e limitações

- Modelos de escada reta, com patamar, L, U, caracol esquemática e flutuante. São representações geométricas preliminares, não modelos estruturais nem garantia de conformidade normativa. Caracol utiliza degraus retangulares rotacionados, não setores curvos reais. Não há corrimãos/guarda-corpos paramétricos, cálculo de folgas, verificação de pé-direito livre, dimensionamento estrutural ou acessibilidade automatizada.
- Lajes retangulares; o vão é o retângulo envolvente da escada com folga visual, não o recorte executivo otimizado. Não há laje poligonal livre, aberturas manuais independentes, rampas, telhados ou mezanino com semântica própria. Pavimentos com nomes e níveis customizados permitem representar subsolo, mezanino e cobertura de forma básica.
- Sem validação completa de colisões entre escadas, paredes, vigas e móveis. A visualização geral usa mobiliário em volumes simples e vãos esquemáticos, não todos os modelos e materiais detalhados do 3D original.
- Se um pavimento for formado apenas por paredes, sem ambientes retangulares, e possuir um vão de escada, o piso inferido é omitido no 3D detalhado; crie uma laje ou ambiente para representar o piso com recorte.
- O motor de documentação não garante desenho executivo: fachadas aproximadas, sem remoção exata de linhas ocultas; cortes sem fundações, cobertura ou elementos não modelados; relatórios limitados ao pavimento ativo e sem custos estruturais de escadas/lajes. O desenho 2D mostra o vazio como anotação gráfica, não modifica a geometria das paredes.

## Validação realizada

- Compilação isolada em TypeScript 5.8.3, modo estrito, dos módulos de construção vertical, desenho técnico e relatórios.
- 20/20 cenários isolados aprovados, executando o código `src/features/vertical/verticalChecks.ts` compilado com TypeScript e Node. Esses cenários também foram registrados no arquivo Vitest `vertical.test.ts` para execução local.
- Foram testados migração legada, alternância, duplicação e referências, persistência JSON, validação, exclusão em cascata, seis tipos de escadas em quatro rotações, recortes sobrepostos, plantas, cortes, fachadas e quantitativos.
- O `npm run build` completo retornou TS2688 (`vite/client` e `node` ausentes), pois o ZIP não inclui as dependências instaladas. Não foram executados o build integral, Vitest completo, testes no navegador nem testes WebGL. Execute os comandos de instalação e validação no seu ambiente.

## Roteiro de validação no navegador

- Criar um andar acima do térreo, alternar e confirmar que paredes, ambientes e móveis continuam separados.
- Duplicar um andar com portas, janelas e pontos elétricos; alterar a cópia e verificar o original.
- Inserir uma escada reta, definir 16 espelhos e observar a diferença entre os pisos e o desnível total.
- Inserir laje no destino, conferir o vão em 2D, 3D detalhado e Edifício 3D.
- Alterar o nível do andar, confirmar recálculo da escada, usar Ctrl+Z e refazer antes de trocar de pavimento.
- Testar exportação PDF/DXF, corte longitudinal, fachada e quantitativo.
- Fazer Backup JSON, importar em uma cópia separada e conferir todos os pavimentos após atualizar a página.
