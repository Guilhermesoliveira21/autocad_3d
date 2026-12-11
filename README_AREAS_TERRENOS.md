# ArqPlan Studio — Áreas e Terrenos

## Uso

1. No editor 2D, selecione **Desenhar → Área / Terreno**, ou pressione `T`.
2. Arraste sobre a planta para criar o terreno. A área será selecionada ao terminar.
3. No painel Propriedades, ajuste a largura e o comprimento, por exemplo 20,00 m e 9,00 m (180 m²). Os campos numéricos são confirmados ao sair do campo ou pressionar Enter.
4. Escolha **Cômodo (R)** e desenhe os ambientes dentro do terreno. A área não cria paredes nem é registrada como cômodo.
5. Utilize a lista Áreas do projeto no navegador lateral para selecionar o terreno, mesmo quando está coberto por ambientes. As setas ou os campos de posição permitem movê-lo. Ative Bloquear edição para protegê-lo. Ctrl+D duplica e Delete exclui áreas desbloqueadas. Ctrl+Z desfaz alterações no histórico atual.
6. Selecione **Modificar → Recortar terreno** ou o botão Recortar área nas propriedades, arraste um retângulo sobre a parte a retirar. O modelo suporta cantos, nichos e vazios internos ortogonais. O recorte não modifica automaticamente paredes ou cômodos.
7. Em Documentação → Planta de implantação, selecione papel e escala adequados. Para um terreno de 20 × 9 m, experimente A3 em 1:100. Exporte PDF vetorial ou DXF.

## Dados e cálculos

- `Project.areas` é opcional para compatibilidade com projetos antigos. Áreas são globais ao projeto e compartilhadas entre pavimentos. A troca de andar não duplica o terreno.
- A ocupação é a união das áreas de piso dos cômodos cadastrados no térreo, limitada ao contorno de cada área. Sobreposições não são contadas duas vezes dentro da mesma área. Área livre = área líquida do terreno menos ocupação. Não corresponde a área construída legal, nem inclui automaticamente paredes, coberturas, projeções superiores, lajes externas ou ambientes detectados sem registro.
- O painel avisa quando um cômodo do pavimento ativo está fora da área selecionada. O aviso é informativo; não impede a criação de geometria.
- Cada área tem nome, tipo, dimensões, posição, bloqueio e controles de exibição. O 3D apresenta superfícies esquemáticas para terreno, jardim e área externa no térreo. As áreas de referência e de construção são limites, não superfícies adicionais.
- As áreas são incluídas no backup JSON, no histórico de edição e no ajuste de enquadramento. A troca de pavimento continua reiniciando o histórico, conforme comportamento anterior.
- A planta de implantação é esquemática, sem levantamento topográfico, orientação geográfica, verificação de recuos legais ou aprovação urbanística.

## Validação

- Oito cenários de `src/features/areas/areas.test.ts` executados isoladamente com Node/assert e transpilação TypeScript (sem Vitest instalado).
- Tipagem estrita isolada dos módulos de área, geometria e documentação validada.
- Build completo tentado: falhou por ausência dos tipos `vite/client` e `node`. Instale as dependências locais com `npm ci`, se necessário, e execute `npm run build`, `npm run test` e `npm run dev`.
- Não foram adicionadas dependências. O navegador e o WebGL não foram testados neste ambiente.

## Limitações atuais

A geometria utiliza retângulos com recortes ortogonais. Polígonos livres com diagonais, recuos parametrizados e validação automática de todas as paredes/elementos fora dos limites não estão implementados. Projetos que usavam um cômodo como terreno não são convertidos automaticamente: crie uma Área/Terreno e exclua o antigo cômodo apenas se ele não representar um piso real. A soma de cômodos existente continua distinta do cálculo de ocupação sem duplicidade.

Preserve a pasta `public`, os modelos 3D e os arquivos de ambiente locais ao copiar os arquivos deste pacote.
