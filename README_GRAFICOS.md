# ArqPlan Studio — atualização gráfica

Base: d.zip. Não altera o backend, formato de projeto, catálogo de IDs ou dependências.

## Como usar
- Abra um projeto em 3D. Selecione Equilibrado, Alta qualidade ou Ultra.
- Escolha Estúdio, Luz natural, Dia nublado, Fim de tarde ou Noturno no seletor de iluminação. O cenário é uma configuração temporária da vista, não é salvo no projeto.
- Alta e Ultra usam N8AO + ACES + SMAA; Equilibrado usa sombras de contato. Ultra demanda mais GPU; diminua o nível em projetos grandes.
- Modo apresentação oculta a grade, cotas e controles de edição e acrescenta um fundo de estúdio com recepção de sombras.
- A vista de edifício completo também recebe iluminação, efeitos e modelos procedurais em vez de blocos genéricos (quando a definição existe). Continua uma vista simplificada, não uma renderização técnica integral das esquadrias ou planejados.
- Noturno e Fim de tarde ativam luzes decorativas de prévia nos móveis luminárias (limite por qualidade, sem alterar os circuitos elétricos). As luzes elétricas existentes continuam sendo controladas pelos interruptores.

## Materiais e ativos
Texturas de pisos e paredes geradas localmente, relevos sutis, detalhes de madeira e mármore, reflexos procedurais, acabamentos de tecido e pintura automotiva. Não são texturas fotográficas, HDRI baixados ou path tracing.
O ZIP original não inclui a pasta public. Foram recuperadas as 32 imagens WebP do pacote anterior, correspondentes ao catálogo existente. Preserve outros ativos locais do seu projeto ao mesclar os arquivos. Modelos GLTF/GLB externos indisponíveis recorrem à geometria procedural.

## Validação
Análise sintática de todos os arquivos TS/TSX com TypeScript disponível no ambiente; integridade do ZIP. O build completo, desempenho GPU e aparência real ainda devem ser validados localmente: as dependências do projeto não estavam instaladas e a instalação offline falhou por falta de cache. A tentativa de instalação online excedeu o limite. Execute npm ci (se necessário), npm run build e npm run dev.
