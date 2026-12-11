# ArqPlan Studio — Documentação Técnica (beta)

Módulo integrado ao editor 2D/3D, sem novas dependências npm. Baseado no ZIP enviado pelo usuário, preservando os recursos CAD e a estrutura existente. Abra um projeto e clique em **Documentação** na barra superior. A prévia é gerada a partir das medidas em metros do projeto, não de uma captura de tela.

## Instalação

1. Faça backup da pasta `src` e exporte os projetos existentes em JSON.
2. Extraia o ZIP. Copie a pasta `src` sobre a pasta atual; não é necessário apagar arquivos existentes nem alterar `.env` ou `public/`. Os arquivos de configuração fornecidos pelo usuário também estão no pacote, sem mudanças.
3. Caso as dependências atuais estejam instaladas, execute `npm run build` e `npm run test`. Em uma instalação limpa, execute `npm ci` antes desses comandos.
4. Execute `npm run dev`, abra um projeto, clique em **Documentação** e teste a exportação. Caso o build falhe, registre a mensagem completa. O ZIP original não incluía os modelos 3D públicos; preserve os assets da sua instalação.

## Escopo desta versão

| Recurso | Entrega |
|---|---|
| Planta baixa técnica | Paredes com espessura, vãos reais, símbolos esquemáticos de aberturas, nomes, áreas e cotas |
| Planta humanizada | Vista vetorial simplificada em cores; acesso ao exportador humanizado já existente |
| Cortes longitudinal/transversal | Interseções geométricas das paredes com planos X/Y, vãos, alturas e níveis de referência |
| Fachadas | Projeções ortográficas nas quatro direções do editor, com ordenação aproximada por profundidade |
| Elevações internas | Face frontal da parede selecionada, aberturas e cotas |
| Planta de layout | Mobiliário representado por dimensões externas e rotação |
| Elétrica | Símbolos esquemáticos e identificação dos pontos, circuitos e percursos existentes |
| Hidráulica | Marcação manual de pontos e percursos de água fria, quente e esgoto, com identificação e diâmetro informado; dados próprios da documentação |
| Paginação | Linhas recortadas pelos limites dos cômodos cadastrados para padrões alinhado, diagonal, amarração e alternado simplificado; aviso para outros padrões |
| Demolição e construção | Classificação manual das paredes existentes, a demolir e a construir, sem alterar o modelo |
| Pranchas | Uma vista por prancha; A0–A4, retrato/paisagem, escalas 1:10 até 1:500, zoom e prévia |
| Carimbo | Cliente, obra, escritório, responsável, registro, ART/RRT informado, revisão, data, número |
| PDF vetorial | Dimensões físicas em mm, paths e texto vetoriais, escala fixa, sem screenshot; bloqueio de exportação se a vista não couber; imprima em 100% |
| DXF | ASCII AC1015/R2000, entidades LINE/TEXT, camadas, coordenadas em metros e Y invertido; sem preenchimentos, cotas associativas ou blocos CAD |
| Memorial | Dados do projeto, materiais, áreas e observações; texto preliminar |
| Quantitativos | Áreas, vãos descontados, tinta, piso com perda, rodapés, elementos cadastrados e extensão dos traçados hidráulicos |
| Orçamento | Preços cadastrados e premissas editáveis, itens pendentes, total parcial, PDF/CSV/XLSX; Excel com valores numéricos e fórmulas editáveis |
| Esquadrias | Código P/J correspondente à planta, dimensões, modelos, materiais, peitoril |
| Acabamentos | Pisos e duas faces de parede, especificações e áreas estimadas |
| Marcenaria | Vistas frontal, lateral, superior e interna esquemáticas, medidas e dados do móvel planejado |

## Uso

- Selecione a vista na lista à esquerda. Em Prancha, configure papel, escala e orientação. Se o desenho não couber, escolha escala menor (por exemplo 1:100) ou papel maior. O DXF é exportado em espaço de modelo, não como prancha.
- Preencha o carimbo e ajuste os parâmetros de custos nas abas à direita. Selecione o relatório e exporte em PDF, CSV ou Excel; SVG exporta a página atual. Os dados de custos são estimativos e os preços ausentes aparecem pendentes.
- Hidráulica: selecione a rede, informe nome e diâmetro, clique em **Marcar pontos na prancha**, clique na prévia e finalize com **Adicionar traçado**. É possível excluir traçados individualmente. A marcação usa coordenadas do projeto, não se vincula a paredes.
- Demolição: selecione a parede e a classificação; clique em **Aplicar classificação**. As paredes não são removidas do editor. A classificação segue os IDs atuais, não versões históricas.
- Cortes: informe a coordenada Y ou X do plano. Fachadas: escolha a direção. Elevações: escolha a parede. Marcenaria: escolha o móvel.
- **Salvar** mantém as configurações, marcações e fases no campo opcional `project.documentation`, incluído na persistência e no backup JSON do projeto. O desenho sempre usa a geometria atual. Projetos antigos sem esse campo recebem configurações padrão. As alterações de documentação não integram a pilha de undo/redo geométrico; use os controles do módulo antes de salvar.
- A opção de incluir camadas ocultas afeta também os relatórios. Os resultados refletem os objetos incluídos na vista.

## Limitações importantes

Esta entrega é um **beta de documentação**, não um CAD/BIM executivo certificado. A representação técnica precisa de revisão humana. Não realiza cálculo estrutural, elétrico ou hidráulico, nem emite ART/RRT. Não há modelo de lajes, telhados, terreno ou pavimentos novos neste pacote. Cortes são interseções de sólidos de parede, não seções completas com tudo ao fundo; fachadas não têm remoção exata de linhas ocultas; elevações não detalham todos os objetos sobre a parede. A junção de paredes e os símbolos de portas e janelas são simplificados. A paginação não faz plano de corte/otimização real nem representa todos os padrões. A marcenaria é conceitual (sem plano de corte, ferragens, folgas ou geometrias especiais). O editor de pranchas não é um editor livre multivistas. Quantitativos não descontam sobreposições de ambientes nem encontros de paredes, e preços de zero são pendências. Arquivos DXF precisam de revisão no software de destino.

## Validação realizada

- TypeScript disponível no ambiente: 5.8.3. Motor puro compilado em modo estrito, inclusive `noUnusedLocals` e `noUnusedParameters`.
- Sintaxe TS/TSX dos arquivos modificados verificada por transpilação isolada.
- 11 cenários do arquivo de testes novo executados em um runner Node/assert compatível com os matchers usados; não foi o executável Vitest. Todos passaram. Verificações adicionais sobre as 12 vistas, exportação e medidas físicas também passaram.
- PDF de exemplo aberto com PyMuPDF: página A3 em tamanho físico, texto e caminhos vetoriais, nenhuma imagem raster. Render inspecionado.
- DXF de exemplo aberto com ezdxf: AC1015, metros, auditoria sem erros.
- XLSX de exemplo aberto com openpyxl: fórmulas de subtotais e total, valores em cache conferidos com o PDF.
- **Build completo, testes Vitest do projeto e teste interativo no navegador NÃO executados.** As dependências não estavam disponíveis no cache e a instalação online não terminou no ambiente. Execute os comandos acima no seu projeto.

## Arquivos novos/modificados

- `src/features/documentation/` — modelo, geometria, cálculos, pranchas, exportadores, modal, CSS e testes.
- `src/types.ts` — campo opcional para documentação.
- `src/store.ts` — salvamento integrado.
- `src/AppRoot.tsx` — botão e modal lazy, proteção de atalhos.

Não foram adicionadas dependências nem modificados outros arquivos de `src`.
